import { Redirect } from 'expo-router';

// Semua pengguna yang sudah login masuk ke navigasi utama lima tab.
export default function IndexRedirect() {
  return <Redirect href="/(tabs)" />;
}
