PATCH LOGO MOTocare

Ekstrak isi ZIP ini ke root repository MotoCare (folder yang berisi app.json), lalu pilih Replace/Overwrite untuk file yang sama. ZIP hanya berisi app.json, tiga komponen terkait logo, dan folder assets/branding. File project lain tidak diubah.

Sesudah ekstrak, jalankan di PowerShell dari root project:
  npx tsc --noEmit -p tsconfig.app.json
  npx expo start -c

Jika pemeriksaan TypeScript lolos dan tampilan logo sudah benar, baru build APK standalone:
  eas build -p android --profile preview

Catatan: splash native berubah melalui app.json, sehingga perubahan itu baru terlihat setelah build native baru.
