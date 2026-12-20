import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import { getAuthToken, saveAuthToken, deleteAuthToken } from '@/lib/secure-token';

// Modul 5: notifikasi lokal.
// Modul 6: registrasi Expo Push Token ke Supabase dan pengiriman push melalui Edge Function.

export const CHANNEL_ID = 'servis';
const DIDUKUNG = Platform.OS !== 'web';
// Android Expo Go tidak menyediakan remote push dan dapat gagal saat membuat channel native.
// Notifikasi lokal tetap dipakai melalui channel default Expo Go.
// Android Expo Go berjalan dalam mode development (__DEV__). Remote push
// tidak tersedia di Expo Go; APK preview/release tetap memakai registrasi push.
const ANDROID_EXPO_GO = Platform.OS === 'android' && __DEV__;
const KUNCI_TOKEN_PUSH = 'motocare.expoPushToken';

export interface DataNotifikasi extends Record<string, unknown> {
  app: 'motocare';
  pengingatId: number;
  motorId: string;
}

export function aturPenangananNotifikasi(): void {
  if (!DIDUKUNG) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function siapkanChannel(): Promise<void> {
  if (Platform.OS !== 'android' || ANDROID_EXPO_GO) return;

  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Pengingat Servis',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export type StatusIzin =
  | 'diizinkan'
  | 'belum'
  | 'ditolak'
  | 'tidak-didukung';

export async function cekIzin(): Promise<StatusIzin> {
  if (!DIDUKUNG) return 'tidak-didukung';

  const izin = await Notifications.getPermissionsAsync();

  if (izin.granted) return 'diizinkan';
  return izin.canAskAgain ? 'belum' : 'ditolak';
}

export async function mintaIzin(): Promise<StatusIzin> {
  if (!DIDUKUNG) return 'tidak-didukung';

  await siapkanChannel();

  const izin = await Notifications.requestPermissionsAsync();

  if (izin.granted) return 'diizinkan';
  return izin.canAskAgain ? 'belum' : 'ditolak';
}

// =====================================================
// MODUL 6: REGISTRASI EXPO PUSH TOKEN
// =====================================================

export async function daftarkanTokenPush(
  userId: string,
  devicePushToken?: Notifications.DevicePushToken,
): Promise<string | null> {
  if (ANDROID_EXPO_GO) {
    console.info('Remote push Android dilewati di Expo Go; gunakan APK standalone untuk menguji push.');
    return null;
  }

  if (!DIDUKUNG || !Device.isDevice) {
    console.warn('Push notification membutuhkan perangkat fisik.');
    return null;
  }

  if (!userId) {
    throw new Error('User ID tidak ditemukan.');
  }

  const statusIzin = await cekIzin();

  const izinAkhir =
    statusIzin === 'diizinkan'
      ? statusIzin
      : statusIzin === 'belum'
        ? await mintaIzin()
        : statusIzin;

  if (izinAkhir !== 'diizinkan') {
    console.warn('Izin push notification belum diberikan.');
    return null;
  }

  await siapkanChannel();

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (!projectId) {
    throw new Error('EAS Project ID tidak ditemukan.');
  }

  // Listener memberikan native device token terbaru. Dengan meneruskannya
  // ke getExpoPushTokenAsync, kita memperoleh Expo Push Token yang baru.
  const hasilToken = await Notifications.getExpoPushTokenAsync({
    projectId,
    ...(devicePushToken ? { devicePushToken } : {}),
  });

  const expoPushToken = hasilToken.data;
  const tokenLama = await getAuthToken(KUNCI_TOKEN_PUSH);

  const { error } = await supabase
    .from('device_push_tokens')
    .upsert(
      {
        user_id: userId,
        expo_push_token: expoPushToken,
        platform: Platform.OS,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: 'expo_push_token',
      },
    );

  if (error) {
    throw new Error(`Gagal menyimpan Expo Push Token: ${error.message}`);
  }

  // Jika token berubah, hapus token lama milik akun ini agar tidak tertinggal
  // sebagai perangkat aktif. Token baru sudah disimpan terlebih dahulu.
  if (tokenLama && tokenLama !== expoPushToken) {
    const { error: hapusError } = await supabase
      .from('device_push_tokens')
      .delete()
      .eq('user_id', userId)
      .eq('expo_push_token', tokenLama);

    if (hapusError) {
      throw new Error(`Token baru tersimpan, tetapi token lama gagal dihapus: ${hapusError.message}`);
    }
  }

  // Simpan token terbaru di penyimpanan aman perangkat.
  await saveAuthToken(KUNCI_TOKEN_PUSH, expoPushToken);

  return expoPushToken;
}

// Dengarkan perubahan native push token dari Android/iOS.
// Saat token berubah, ambil Expo Push Token baru dan sinkronkan ke Supabase.
export function dengarPerubahanTokenPush(userId: string): () => void {
  if (!DIDUKUNG || ANDROID_EXPO_GO || !Device.isDevice) return () => {};

  const subscription = Notifications.addPushTokenListener((devicePushToken) => {
    daftarkanTokenPush(userId, devicePushToken).catch((error: unknown) => {
      console.warn(
        'Pembaruan Expo Push Token gagal:',
        error instanceof Error ? error.message : error,
      );
    });
  });

  return () => subscription.remove();
}

// Hapus token perangkat yang sedang digunakan.
// Fungsi ini harus dipanggil SEBELUM Supabase signOut.
export async function hapusTokenPushTerdaftar(): Promise<void> {
  if (!DIDUKUNG) return;

  const token = await getAuthToken(KUNCI_TOKEN_PUSH);

  if (!token) return;

  const { error } = await supabase
    .from('device_push_tokens')
    .delete()
    .eq('expo_push_token', token);

  if (error) {
    throw new Error(`Gagal menghapus token push: ${error.message}`);
  }

  await deleteAuthToken(KUNCI_TOKEN_PUSH);
}

// Kirim push melalui server agar semua perangkat aktif milik akun yang login menerima notifikasi.
// Supabase client otomatis menyertakan JWT sesi pengguna; Edge Function memverifikasi identitasnya.
export async function kirimPushKeServer(
  judul: string,
  isi: string,
  data: DataNotifikasi,
): Promise<void> {
  const { data: hasil, error } = await supabase.functions.invoke('send-push', {
    body: {
      title: judul,
      body: isi,
      data,
    },
  });

  if (error) {
    throw new Error(`Gagal mengirim Push Notification: ${error.message}`);
  }

  if (!hasil || hasil.ok !== true) {
    throw new Error('Server tidak berhasil memproses Push Notification.');
  }

  if (typeof hasil.sent !== 'number' || hasil.sent < 1) {
    throw new Error(
      typeof hasil.message === 'string'
        ? hasil.message
        : 'Tidak ada perangkat aktif yang menerima permintaan Push Notification.',
    );
  }
}

// =====================================================
// MODUL 5: FUNGSI NOTIFIKASI LOKAL (TETAP DIPERTAHANKAN)
// =====================================================

export async function jadwalkanPadaWaktu(
  waktu: Date,
  judul: string,
  isi: string,
  data: DataNotifikasi,
): Promise<string> {
  await siapkanChannel();

  return Notifications.scheduleNotificationAsync({
    content: { title: judul, body: isi, data },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: waktu,
      ...(ANDROID_EXPO_GO ? {} : { channelId: CHANNEL_ID }),
    },
  });
}

export async function kirimSekarang(
  judul: string,
  isi: string,
  data: DataNotifikasi,
): Promise<void> {
  if (!DIDUKUNG) return;

  await siapkanChannel();

  await Notifications.scheduleNotificationAsync({
    content: { title: judul, body: isi, data },
    trigger: ANDROID_EXPO_GO ? null : { channelId: CHANNEL_ID },
  });
}

export async function batalkan(ids: string[]): Promise<void> {
  if (!DIDUKUNG) return;

  await Promise.all(
    ids.map((id) =>
      Notifications.cancelScheduledNotificationAsync(id),
    ),
  );
}

export async function daftarTerjadwal(): Promise<
  { id: string; pengingatId: number }[]
> {
  if (!DIDUKUNG) return [];

  const semua = await Notifications.getAllScheduledNotificationsAsync();
  const hasil: { id: string; pengingatId: number }[] = [];

  for (const n of semua) {
    const data = n.content.data as Partial<DataNotifikasi> | undefined;

    if (data?.app === 'motocare' && typeof data.pengingatId === 'number') {
      hasil.push({
        id: n.identifier,
        pengingatId: data.pengingatId,
      });
    }
  }

  return hasil;
}

export interface TujuanNotifikasi {
  pengingatId?: string;
  motorId?: string;
}

/**
 * Validasi payload dari push sebelum menentukan halaman tujuan.
 * Payload yang tidak dikenal atau notifikasi tes tidak mengubah navigasi.
 */
export function tujuanDariNotifikasi(data: unknown): TujuanNotifikasi | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

  const payload = data as Record<string, unknown>;
  if (payload.app !== 'motocare' || payload.type === 'test') return null;

  const tujuan: TujuanNotifikasi = {};

  if (typeof payload.pengingatId === 'number' && Number.isFinite(payload.pengingatId)) {
    tujuan.pengingatId = String(payload.pengingatId);
  }

  if (typeof payload.motorId === 'string' && payload.motorId.trim() !== '') {
    tujuan.motorId = payload.motorId;
  }

  // Hanya payload MotoCare yang berisi konteks pengingat yang diarahkan.
  if (!tujuan.pengingatId && !tujuan.motorId) return null;

  return tujuan;
}

export type ResponsKetukanNotifikasi = Notifications.NotificationResponse;

export async function ambilResponsNotifikasiTerakhir(): Promise<ResponsKetukanNotifikasi | null> {
  if (!DIDUKUNG) return null;
  return Notifications.getLastNotificationResponseAsync();
}

export async function bersihkanResponsNotifikasiTerakhir(): Promise<void> {
  if (!DIDUKUNG) return;
  await Notifications.clearLastNotificationResponseAsync();
}

/**
 * Listener meneruskan payload dan identifier agar navigasi dapat divalidasi
 * serta event foreground/background tidak diproses dua kali.
 */
export function dengarKetukan(
  aksi: (data: unknown, identifier: string) => void,
): () => void {
  if (!DIDUKUNG) return () => {};

  const langganan = Notifications.addNotificationResponseReceivedListener((response) => {
    const identifier = [
      response.notification.request.identifier,
      response.actionIdentifier,
    ].join(':');

    aksi(response.notification.request.content.data, identifier);
  });

  return () => langganan.remove();
}
