# MotoCare — Pengingat Servis Motor

MotoCare adalah aplikasi mobile untuk membantu pemilik motor mengelola data kendaraan, mencatat riwayat servis, memperbarui odometer, dan menerima pengingat servis berdasarkan kilometer maupun jadwal waktu.

## Teknologi
- Expo SDK 58, React Native, TypeScript, Expo Router
- Supabase Auth, PostgreSQL, Row Level Security, Storage, Edge Functions
- Expo Notifications dan Expo Push Service

## Fitur
- Autentikasi pengguna dan pengelolaan beberapa motor dalam satu akun.
- Dashboard status servis dan kilometer kendaraan.
- Tambah, ubah, dan hapus data motor.
- Jenis servis dan interval kilometer yang dapat ditambah, diubah, dan dihapus per motor.
- Riwayat servis beserta dokumentasi foto.
- Pengingat servis berdasarkan interval kilometer dan jadwal waktu berulang.
- Push notification untuk pengingat servis.
- Pusat notifikasi dalam aplikasi.
- Profil dan pengaturan izin notifikasi.

## Menjalankan aplikasi
1. Install dependency: `npm install`
2. Siapkan environment Supabase sesuai konfigurasi proyek lokal (`EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_ANON_KEY`).
3. Jalankan development client: `npx expo start --dev-client`

## Database
Jalankan migration SQL yang tersedia di `supabase/migrations` pada proyek Supabase yang sesuai. Tabel `notifikasi_pengguna` menggunakan RLS sehingga setiap pengguna hanya dapat membaca, memperbarui, dan menghapus notifikasinya sendiri. Penulisan notifikasi dilakukan Edge Functions menggunakan service role.

## Push notification
- Pastikan EAS project ID dan kredensial FCM/APNs telah dikonfigurasi.
- Edge Function `send-push` mengirim notifikasi ke perangkat aktif milik pengguna yang terautentikasi.
- Edge Function `process-pengingat-waktu` memproses pengingat waktu melalui cron.
- Push yang diterima server dicatat ke kotak masuk notifikasi pengguna.

## install application
  ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
  █ ▄▄▄▄▄ ██▄▄ ▀███▄█▀█ ▄▄███ ███ ▄▄▄▄▄ █
  █ █   █ █▀▄  █▀▀█▄▀ ▀█ ▄▄ ▀▄███ █   █ █
  █ █▄▄▄█ █▄▀ █▄█▄█▀▄▄▄▀ ▄███▀█ █ █▄▄▄█ █
  █▄▄▄▄▄▄▄█▄▀▄█ █▄█ █▄▀ █▄▀▄█ █ █▄▄▄▄▄▄▄█
  █▄▄█▀▀▄▄▄█▄ █▄▄█▀▀ ▄▀ █  ▄   ███▀ ▄█▀██
  █ ▄▀▄▀█▄▄▄▀▀ ▄█▄ ▄█▄▀ ▄ █▄▄▄▄▀▀▄▄█▄▄▀▄█
  █ ▄▀ ▄ ▄▄▄███▀█   █▄ █▀▄ █▀▄  █▄ █ ▀ ▄█
  █▀▀ ▀▄█▄█▄▄▀█▀█▄ █▄▄█▀█▄▀█▄▄▄ ▀▄ ▄█ ▄ █
  █▀█ █▄ ▄ ▀▄▄█▄▄▄ ▀▄▄▀▄█▄ ▄▄ ▀▀▄▄█▄  ▀▄█
  ██ ▀█▀▀▄▄█ █▀▄▄▀▄█▄ ▄▄█▄▄█▄▄▄▄▀█ █▀██ █
  ███▄▄ ▄▄ ▀█ ▄▀▄█  ▄▀  █▄▄▄▄▄ ▄ ▄     ▄█
  ██▄ ▀▀█▄▄█ ██▀█▄▄▄▄▀▀▀▄ ▀█▄█▄    █▀█▄ █
  █▀█▀▀█▀▄█ █▀▄▄█ ▀█▀  █▀█▀ ▀█▀ █▄ ██▀▀▄█
  █ ██ ▄█▄ ▄ ▀ ▄▄█▄▄████▄█▀▀▄▄ ▄▄█▀▀ ▀▄ █
  █▄██▄██▄▄▀  ▄ ▄▄▀█▄▄▀▄▀▄▀█ ▄█ ▄▄▄ █▄███
  █ ▄▄▄▄▄ █ ▄▄ ██▄ ▄▄▀ ▀▄█▄▄█▄█ █▄█  ▄▀ █
  █ █   █ ██▄▄▀▀▄█ █▄▄ ▀█ ▀█▄  ▄  ▄▄ ▄█▄█
  █ █▄▄▄█ █▀███▀▄▄ ▄▄ ▀▄▄▄▀▀█  ▀ ▀▄▀█▄▄ █
  █▄▄▄▄▄▄▄█▄▄▄▄██▄▄▄██▄███▄▄███▄▄▄██▄██▄█


🤖 Open this link on your Android devices (or scan the QR code) to install the app:
https://expo.dev/accounts/mpidermen/projects/MotoCare/builds/46807798-930f-42cb-91fc-68045e43b617
