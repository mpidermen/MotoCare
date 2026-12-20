import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { MotoColors } from '@/constants/motocare-theme';
import { useAppTheme } from '@/context/theme-context';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: MotoColors.accent,
        tabBarInactiveTintColor: MotoColors.textSecondary,
        tabBarStyle: {
            height: 72,
          paddingTop: 9,
          paddingBottom: 10,
          paddingHorizontal: 8,
          backgroundColor: MotoColors.card,
          borderTopColor: MotoColors.border,
          borderTopWidth: 1,
          elevation: 14,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginTop: 2 },
        tabBarItemStyle: { borderRadius: 14 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={color} /> }} />
      <Tabs.Screen name="motor" options={{ title: 'Motor', tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'bicycle' : 'bicycle-outline'} size={size} color={color} /> }} />
      <Tabs.Screen name="pengingat" options={{ title: 'Pengingat', tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'notifications' : 'notifications-outline'} size={size} color={color} /> }} />
      <Tabs.Screen name="riwayat" options={{ title: 'Riwayat', tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'time' : 'time-outline'} size={size} color={color} /> }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} /> }} />
    </Tabs>
  );
}
