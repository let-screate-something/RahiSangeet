import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Theme } from '@/constants/theme';

export default function TabLayout() {
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: Theme.accent,
    tabBarInactiveTintColor: '#686E87',
    tabBarStyle: { backgroundColor: '#101118', borderTopColor: '#232636', height: 61, paddingTop: 7, paddingBottom: 5 },
    tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
  }}>
    <Tabs.Screen name="index" options={{ title: 'Library', tabBarIcon: ({ color, size }) => <Ionicons name="musical-notes" color={String(color)} size={size} /> }} />
    <Tabs.Screen name="two" options={{ title: 'Directories', tabBarIcon: ({ color, size }) => <Ionicons name="albums" color={String(color)} size={size} /> }} />
  </Tabs>;
}
