import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import {
  deleteAuthToken,
  getAuthToken,
  saveAuthToken,
} from "@/lib/secure-token";
import { supabase } from "@/lib/supabase";

export type StatusIzin = "belum" | "ditolak" | "diizinkan" | "tidak-didukung";

export type DataNotifikasi = Record<string, unknown>;

export const CHANNEL_ID = "servis";

const DIDUKUNG = Platform.OS !== "web";
const DI_EXPO_GO = Constants.executionEnvironment === "storeClient";
const KUNCI_TOKEN_PUSH = "motocare.expoPushToken";

export function aturPenangananNotifikasi(): void {
  if (!DIDUKUNG) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function siapkanChannel(): Promise<void> {
  if (Platform.OS !== "android" || DI_EXPO_GO) return;

  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Pengingat Servis",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function cekIzin(): Promise<StatusIzin> {
  if (!DIDUKUNG || !Device.isDevice) {
    return "tidak-didukung";
  }

  const { status, granted } = await Notifications.getPermissionsAsync();

  if (granted || status === "granted") return "diizinkan";
  if (status === "undetermined") return "belum";

  return "ditolak";
}

export async function mintaIzin(): Promise<StatusIzin> {
  if (!DIDUKUNG || !Device.isDevice) {
    return "tidak-didukung";
  }

  const izinAwal = await Notifications.getPermissionsAsync();

  if (izinAwal.granted || izinAwal.status === "granted") {
    return "diizinkan";
  }

  if (izinAwal.status === "undetermined") {
    const izinBaru = await Notifications.requestPermissionsAsync();

    return izinBaru.granted || izinBaru.status === "granted"
      ? "diizinkan"
      : "ditolak";
  }

  return "ditolak";
}

export async function daftarkanTokenPush(
  userId: string,
  tokenSebelumnya?: string,
): Promise<string | null> {
  if (!DIDUKUNG || !Device.isDevice) return null;

  const izin = await mintaIzin();

  if (izin !== "diizinkan") return null;

  await siapkanChannel();

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (!projectId) {
    throw new Error("EAS Project ID tidak ditemukan.");
  }

  const hasilToken = await Notifications.getExpoPushTokenAsync({
    projectId,
  });

  const tokenBaru = hasilToken.data;

  if (tokenSebelumnya && tokenSebelumnya !== tokenBaru) {
    const { error: errorHapus } = await supabase
      .from("device_push_tokens")
      .delete()
      .eq("user_id", userId)
      .eq("token", tokenSebelumnya);

    if (errorHapus) throw errorHapus;
  }

  const { error } = await supabase.from("device_push_tokens").upsert(
    {
      user_id: userId,
      token: tokenBaru,
      platform: Platform.OS,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: "user_id,token",
    },
  );

  if (error) throw error;

  await saveAuthToken(KUNCI_TOKEN_PUSH, tokenBaru);

  return tokenBaru;
}

export function dengarPerubahanTokenPush(userId: string): () => void {
  if (!DIDUKUNG || !Device.isDevice) {
    return () => {};
  }

  const subscription = Notifications.addPushTokenListener((devicePushToken) => {
    daftarkanTokenPush(userId, devicePushToken.data).catch((error: unknown) => {
      console.warn(
        "Pembaruan Expo Push Token gagal:",
        error instanceof Error ? error.message : error,
      );
    });
  });

  return () => subscription.remove();
}

export async function hapusTokenPushTerdaftar(userId: string): Promise<void> {
  const token = await getAuthToken(KUNCI_TOKEN_PUSH);

  if (token) {
    const { error } = await supabase
      .from("device_push_tokens")
      .delete()
      .eq("user_id", userId)
      .eq("token", token);

    if (error) throw error;
  }

  await deleteAuthToken(KUNCI_TOKEN_PUSH);
}

export async function kirimPushKeServer(
  userId: string,
  judul: string,
  isi: string,
  data?: DataNotifikasi,
) {
  if (!userId) {
    throw new Error("ID pengguna tidak ditemukan.");
  }

  const { data: hasil, error } = await supabase.functions.invoke("send-push", {
    body: {
      userId,
      title: judul,
      body: isi,
      data: data ?? {},
    },
  });

  if (error) throw error;

  return hasil;
}

export async function jadwalkanPadaWaktu(
  judul: string,
  isi: string,
  waktu: Date,
  data?: DataNotifikasi,
): Promise<string | null> {
  if (!DIDUKUNG) return null;

  if (!(waktu instanceof Date) || Number.isNaN(waktu.getTime())) {
    throw new Error("Waktu notifikasi tidak valid.");
  }

  if (waktu.getTime() <= Date.now()) {
    throw new Error("Waktu notifikasi harus lebih besar dari waktu sekarang.");
  }

  await siapkanChannel();

  return Notifications.scheduleNotificationAsync({
    content: {
      title: judul,
      body: isi,
      data: data ?? {},
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: waktu,
      ...(Platform.OS === "android" && !DI_EXPO_GO
        ? { channelId: CHANNEL_ID }
        : {}),
    },
  });
}

export async function kirimSekarang(
  judul: string,
  isi: string,
  data?: DataNotifikasi,
): Promise<string | null> {
  if (!DIDUKUNG) return null;

  await siapkanChannel();

  return Notifications.scheduleNotificationAsync({
    content: {
      title: judul,
      body: isi,
      data: data ?? {},
      sound: "default",
    },
    trigger: null,
  });
}

export async function batalkan(identifier?: string | string[]): Promise<void> {
  if (!DIDUKUNG) return;

  if (!identifier) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return;
  }

  const identifiers = Array.isArray(identifier) ? identifier : [identifier];

  for (const id of identifiers) {
    if (id) {
      await Notifications.cancelScheduledNotificationAsync(id);
    }
  }
}

export async function daftarTerjadwal() {
  if (!DIDUKUNG) return [];

  return Notifications.getAllScheduledNotificationsAsync();
}

export function tujuanDariNotifikasi(
  response: Notifications.NotificationResponse,
): string | null {
  const data = response.notification.request.content.data;

  return typeof data?.screen === "string" ? data.screen : null;
}

export async function ambilResponsNotifikasiTerakhir() {
  if (!DIDUKUNG) return null;

  return Notifications.getLastNotificationResponseAsync();
}

export async function bersihkanResponsNotifikasiTerakhir(): Promise<void> {
  if (!DIDUKUNG) return;

  await Notifications.clearLastNotificationResponseAsync();
}

export function dengarKetukan(
  callback: (response: Notifications.NotificationResponse) => void,
): () => void {
  if (!DIDUKUNG) return () => {};

  const subscription =
    Notifications.addNotificationResponseReceivedListener(callback);

  return () => subscription.remove();
}
