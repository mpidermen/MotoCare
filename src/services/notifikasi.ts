import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// MODUL 5 (expo-notifications): pembungkus tipis untuk izin, channel, penjadwalan, dan pembatalan
// NOTIFIKASI LOKAL. Tidak ada push dari server dan tidak ada pembacaan kilometer di sini.
// Di web notifikasi tidak didukung, jadi semua fungsi diam-diam tidak melakukan apa-apa.

export const CHANNEL_ID = 'servis';
const DIDUKUNG = Platform.OS !== 'web';

// Tanda di data notifikasi, supaya kita hanya menyentuh notifikasi milik MotoCare
export interface DataNotifikasi extends Record<string, unknown> {
  app: 'motocare';
  pengingatId: number;
  motorId: string;
}

// Pasang sekali saat aplikasi mulai: notifikasi tetap muncul sebagai banner saat app terbuka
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

// Android 8+ mewajibkan channel; Android 13+ baru memunculkan dialog izin setelah ada channel
async function siapkanChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Pengingat Servis',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export type StatusIzin = 'diizinkan' | 'belum' | 'ditolak' | 'tidak-didukung';

export async function cekIzin(): Promise<StatusIzin> {
  if (!DIDUKUNG) return 'tidak-didukung';
  const izin = await Notifications.getPermissionsAsync();
  if (izin.granted) return 'diizinkan';
  return izin.canAskAgain ? 'belum' : 'ditolak';
}

// Munculkan dialog izin sistem (kalau masih boleh ditanya). Mengembalikan status terbaru.
export async function mintaIzin(): Promise<StatusIzin> {
  if (!DIDUKUNG) return 'tidak-didukung';
  await siapkanChannel();
  const izin = await Notifications.requestPermissionsAsync();
  if (izin.granted) return 'diizinkan';
  return izin.canAskAgain ? 'belum' : 'ditolak';
}

// Jadwalkan satu notifikasi pada waktu tertentu. Mengembalikan id notifikasinya.
export async function jadwalkanPadaWaktu(
  waktu: Date,
  judul: string,
  isi: string,
  data: DataNotifikasi,
): Promise<string> {
  await siapkanChannel();
  return Notifications.scheduleNotificationAsync({
    content: { title: judul, body: isi, data },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: waktu, channelId: CHANNEL_ID },
  });
}

// Tampilkan notifikasi sekarang juga (dipakai pengingat kilometer setelah km manual diperbarui)
export async function kirimSekarang(judul: string, isi: string, data: DataNotifikasi): Promise<void> {
  if (!DIDUKUNG) return;
  await siapkanChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: judul, body: isi, data },
    trigger: { channelId: CHANNEL_ID },
  });
}

export async function batalkan(ids: string[]): Promise<void> {
  if (!DIDUKUNG) return;
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
}

// Semua notifikasi terjadwal milik MotoCare di HP ini: { id notifikasi, id pengingat }
export async function daftarTerjadwal(): Promise<{ id: string; pengingatId: number }[]> {
  if (!DIDUKUNG) return [];
  const semua = await Notifications.getAllScheduledNotificationsAsync();
  const hasil: { id: string; pengingatId: number }[] = [];
  for (const n of semua) {
    const data = n.content.data as Partial<DataNotifikasi> | undefined;
    if (data?.app === 'motocare' && typeof data.pengingatId === 'number') {
      hasil.push({ id: n.identifier, pengingatId: data.pengingatId });
    }
  }
  return hasil;
}

// Dengarkan ketukan pada notifikasi; mengembalikan fungsi untuk berhenti mendengarkan
export function dengarKetukan(aksi: () => void): () => void {
  if (!DIDUKUNG) return () => {};
  const langganan = Notifications.addNotificationResponseReceivedListener(() => aksi());
  return () => langganan.remove();
}
