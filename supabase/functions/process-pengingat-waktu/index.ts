import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  const expectedSecret = Deno.env.get("MOTOCARE_CRON_SECRET");
  const suppliedSecret = req.headers.get("x-cron-secret");
  if (!expectedSecret || !suppliedSecret || suppliedSecret !== expectedSecret) {
    return json(401, { error: "Unauthorized" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Missing Supabase server environment.");
    return json(500, { error: "Server configuration is incomplete" });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const now = new Date();
  const nowIso = now.toISOString();

  const { data: reminders, error: queryError } = await admin
    .from("pengingat_servis")
    .select("id,user_id,motor_id,jenis,tipe,waktu_pengingat,ulang_hari,aktif")
    .eq("tipe", "waktu")
    .eq("aktif", true)
    .not("waktu_pengingat", "is", null)
    .lte("waktu_pengingat", nowIso)
    .order("waktu_pengingat", { ascending: true })
    .limit(100);

  if (queryError) {
    console.error("Query due reminders failed:", queryError.message);
    return json(500, { error: "Could not load due reminders" });
  }

  let sentReminders = 0;
  let failedReminders = 0;
  let skippedReminders = 0;

  for (const reminder of reminders ?? []) {
    const due = new Date(reminder.waktu_pengingat);
    const { data: claimed, error: claimError } = await admin.rpc(
      "claim_pengingat_notifikasi",
      {
        p_pengingat_id: reminder.id,
        p_waktu_terjadwal: due.toISOString(),
      },
    );

    if (claimError) {
      console.error("Claim failed for reminder", reminder.id, claimError.message);
      failedReminders++;
      continue;
    }
    if (claimed !== true) {
      skippedReminders++;
      continue;
    }

    try {
      const [{ data: motor, error: motorError }, { data: tokenRows, error: tokenError }] =
        await Promise.all([
          admin.from("motors").select("nama").eq("id", reminder.motor_id).single(),
          admin
            .from("device_push_tokens")
            .select("expo_push_token")
            .eq("user_id", reminder.user_id)
            .eq("is_active", true),
        ]);

      if (motorError) throw new Error("Could not load motorcycle name");
      if (tokenError) throw new Error("Could not load active push tokens");

      const tokens = (tokenRows ?? [])
        .map((row) => row.expo_push_token)
        .filter((token): token is string => typeof token === "string" && token.length > 0);

      if (tokens.length === 0) throw new Error("No active push token for this account");

      let accepted = 0;
      const invalidTokens: string[] = [];

      for (let start = 0; start < tokens.length; start += 100) {
        const batch = tokens.slice(start, start + 100);
        const messages = batch.map((to) => ({
          to,
          sound: "default",
          title: "Waktunya Cek Servis Motor!",
          body: `Jadwal ${reminder.jenis} untuk ${motor.nama} sudah tiba. Buka MotoCare untuk melihat kebutuhan servis.`,
          data: {
            app: "motocare",
            type: "time_reminder",
            pengingatId: reminder.id,
            motorId: reminder.motor_id,
          },
          channelId: "servis",
          priority: "high",
          // Gunakan drawable kecil MotoCare yang sudah dibundel di APK Android.
          icon: "notification_icon",
        }));

        const expoResponse = await fetch("https://exp.host/--/api/v2/push/send", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Accept-encoding": "gzip, deflate",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(messages),
        });

        const expoResult = await expoResponse.json().catch(() => null);
        if (!expoResponse.ok || !expoResult || !Array.isArray(expoResult.data)) {
          throw new Error(`Expo Push Service returned HTTP ${expoResponse.status}`);
        }

        for (let i = 0; i < expoResult.data.length; i++) {
          const ticket = expoResult.data[i];
          if (ticket?.status === "ok") accepted++;
          else if (ticket?.details?.error === "DeviceNotRegistered") invalidTokens.push(batch[i]);
        }
      }

      if (invalidTokens.length > 0) {
        const { error: deactivateError } = await admin
          .from("device_push_tokens")
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq("user_id", reminder.user_id)
          .in("expo_push_token", invalidTokens);
        if (deactivateError) console.error("Could not deactivate invalid tokens:", deactivateError.message);
      }

      if (accepted < 1) throw new Error("Expo did not accept the notification for any device");

      const { error: logError } = await admin
        .from("pengingat_notifikasi_log")
        .update({
          status: "sent",
          terkirim_pada: new Date().toISOString(),
          pesan_error: null,
          diperbarui_pada: new Date().toISOString(),
        })
        .eq("pengingat_id", reminder.id)
        .eq("waktu_terjadwal", due.toISOString());

      if (logError) throw new Error("Notification accepted, but delivery log update failed");

      const repeatDays =
        typeof reminder.ulang_hari === "number" && reminder.ulang_hari > 0
          ? reminder.ulang_hari
          : null;

      if (repeatDays === null) {
        const { error: updateReminderError } = await admin
          .from("pengingat_servis")
          .update({ aktif: false })
          .eq("id", reminder.id);
        if (updateReminderError) throw new Error("Could not deactivate one-time reminder");
      } else {
        const intervalMs = repeatDays * 24 * 60 * 60 * 1000;
        let nextTime = due.getTime() + intervalMs;
        if (nextTime <= now.getTime()) {
          const missedIntervals = Math.floor((now.getTime() - nextTime) / intervalMs) + 1;
          nextTime += missedIntervals * intervalMs;
        }

        const { error: updateReminderError } = await admin
          .from("pengingat_servis")
          .update({ waktu_pengingat: new Date(nextTime).toISOString() })
          .eq("id", reminder.id);
        if (updateReminderError) throw new Error("Could not advance recurring reminder");
      }

      const { error: inboxError } = await admin
        .from("notifikasi_pengguna")
        .insert({
          user_id: reminder.user_id,
          judul: "Waktunya Cek Servis Motor!",
          isi: `Jadwal ${reminder.jenis} untuk ${motor.nama} sudah tiba. Buka MotoCare untuk melihat kebutuhan servis.`,
          data: { app: "motocare", type: "time_reminder", pengingatId: reminder.id, motorId: reminder.motor_id },
        });
      if (inboxError) console.error("Gagal menyimpan notifikasi waktu ke inbox:", inboxError.message);

      sentReminders++;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown delivery error";
      console.error("Reminder delivery failed:", reminder.id, message);
      await admin
        .from("pengingat_notifikasi_log")
        .update({
          status: "failed",
          pesan_error: message.slice(0, 1000),
          diperbarui_pada: new Date().toISOString(),
        })
        .eq("pengingat_id", reminder.id)
        .eq("waktu_terjadwal", due.toISOString());
      failedReminders++;
    }
  }

  return json(200, {
    ok: true,
    checked: reminders?.length ?? 0,
    sent: sentReminders,
    failed: failedReminders,
    skipped: skippedReminders,
  });
});