import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed. Gunakan POST." });
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return jsonResponse(401, { error: "Bearer token autentikasi wajib disertakan." });
  }

  const jwt = authorization.slice("Bearer ".length).trim();
  if (!jwt) {
    return jsonResponse(401, { error: "Token autentikasi kosong." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Environment SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum tersedia.");
    return jsonResponse(500, { error: "Konfigurasi server belum lengkap." });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Verifikasi JWT ke Supabase Auth. Identitas pengguna tidak pernah diambil dari body.
  const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(jwt);
  if (authError || !authData.user) {
    return jsonResponse(401, { error: "Sesi tidak valid atau sudah kedaluwarsa." });
  }

  let payload: {
    title?: unknown;
    body?: unknown;
    data?: unknown;
  };

  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: "Body harus berupa JSON yang valid." });
  }

  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const body = typeof payload.body === "string" ? payload.body.trim() : "";

  if (!title || title.length > 100) {
    return jsonResponse(400, { error: "title wajib diisi dan maksimal 100 karakter." });
  }

  if (!body || body.length > 500) {
    return jsonResponse(400, { error: "body wajib diisi dan maksimal 500 karakter." });
  }

  let notificationData: Record<string, unknown> = {};
  if (payload.data !== undefined) {
    if (
      typeof payload.data !== "object" ||
      payload.data === null ||
      Array.isArray(payload.data)
    ) {
      return jsonResponse(400, { error: "data harus berupa object JSON." });
    }

    notificationData = payload.data as Record<string, unknown>;
    if (JSON.stringify(notificationData).length > 4096) {
      return jsonResponse(400, { error: "Ukuran data notifikasi maksimal 4 KB." });
    }
  }

  // Selalu ambil token milik pengguna dari JWT yang sudah diverifikasi.
  // Client tidak dapat menentukan user_id atau mengirim ke akun lain.
  const { data: tokenRows, error: tokenError } = await supabaseAdmin
    .from("device_push_tokens")
    .select("expo_push_token")
    .eq("user_id", authData.user.id)
    .eq("is_active", true);

  if (tokenError) {
    console.error("Gagal mengambil token push:", tokenError.message);
    return jsonResponse(500, { error: "Gagal mengambil token perangkat." });
  }

  const tokens = (tokenRows ?? [])
    .map((row) => row.expo_push_token)
    .filter((token): token is string => typeof token === "string" && token.length > 0);

  if (tokens.length === 0) {
    return jsonResponse(200, {
      ok: true,
      message: "Belum ada perangkat aktif yang terdaftar untuk akun ini.",
      sent: 0,
      failed: 0,
      tickets: [],
    });
  }

  const allTickets: Array<Record<string, unknown>> = [];
  let sent = 0;
  let failed = 0;
  const invalidTokens: string[] = [];

  // Expo menerima maksimal 100 pesan dalam satu request.
  for (let start = 0; start < tokens.length; start += 100) {
    const batch = tokens.slice(start, start + 100);
    const messages = batch.map((to) => ({
      to,
      sound: "default",
      title,
      body,
      data: notificationData,
      channelId: "servis",
      priority: "high",
    }));

    let expoResponse: Response;
    try {
      expoResponse = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-encoding": "gzip, deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messages),
      });
    } catch (error) {
      console.error("Tidak dapat menghubungi Expo Push Service:", error);
      return jsonResponse(502, { error: "Tidak dapat menghubungi Expo Push Service." });
    }

    const expoResult = await expoResponse.json().catch(() => null);
    if (!expoResponse.ok || !expoResult || !Array.isArray(expoResult.data)) {
      console.error("Respons Expo tidak berhasil:", expoResponse.status, expoResult);
      return jsonResponse(502, {
        error: "Expo Push Service menolak atau gagal memproses permintaan.",
        expoStatus: expoResponse.status,
      });
    }

    const tickets = expoResult.data as Array<Record<string, unknown>>;
    for (let i = 0; i < tickets.length; i++) {
      const ticket = tickets[i];
      allTickets.push(ticket);

      if (ticket.status === "ok") {
        sent++;
      } else {
        failed++;
        const details = ticket.details as Record<string, unknown> | undefined;
        if (details?.error === "DeviceNotRegistered") {
          invalidTokens.push(batch[i]);
        }
      }
    }
  }

  // Token yang sudah tidak terdaftar dinonaktifkan agar tidak dikirimi lagi.
  if (invalidTokens.length > 0) {
    const { error: updateError } = await supabaseAdmin
      .from("device_push_tokens")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("user_id", authData.user.id)
      .in("expo_push_token", invalidTokens);

    if (updateError) {
      console.error("Gagal menonaktifkan token tidak valid:", updateError.message);
    }
  }

  if (sent > 0) {
    const { error: inboxError } = await supabaseAdmin
      .from("notifikasi_pengguna")
      .insert({ user_id: authData.user.id, judul: title, isi: body, data: notificationData });
    if (inboxError) console.error("Gagal menyimpan notifikasi ke inbox:", inboxError.message);
  }

  return jsonResponse(200, {
    ok: true,
    sent,
    failed,
    deactivatedInvalidTokens: invalidTokens.length,
    tickets: allTickets,
  });
});
