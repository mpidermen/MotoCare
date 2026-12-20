import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotoColors } from '@/constants/motocare-theme';
import { useAppTheme } from '@/context/theme-context';

export default function TabLayout() {
  const { resolved } = useAppTheme();
  const insets = useSafeAreaInsets();
  const dark = resolved === 'dark';
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: dark ? '#0B1424' : MotoColors.background }}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: dark ? '#83B5FF' : MotoColors.accent,
        tabBarInactiveTintColor: dark ? '#9BAAC0' : MotoColors.textSecondary,
        tabBarStyle: {
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingHorizontal: 8,
          backgroundColor: dark ? '#111E33' : MotoColors.card,
          borderTopColor: dark ? '#263750' : MotoColors.border,
          borderTopWidth: 1,
          elevation: 14,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginTop: 2 },
        tabBarItemStyle: { borderRadius: 14 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={String(color)} /> }} />
      <Tabs.Screen name="motor" options={{ title: 'Motor', tabBarIcon: ({ color, size, focused }) => <MaterialCommunityIcons name="motorbike" size={size} color={String(color)} /> }} />
      <Tabs.Screen name="pengingat" options={{ title: 'Pengingat', tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'notifications' : 'notifications-outline'} size={size} color={String(color)} /> }} />
      <Tabs.Screen name="riwayat" options={{ title: 'Riwayat', tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'time' : 'time-outline'} size={size} color={String(color)} /> }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={String(color)} /> }} />
    </Tabs>
    </SafeAreaView>
  );
}
