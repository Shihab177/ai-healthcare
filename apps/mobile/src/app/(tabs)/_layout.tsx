import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';

/** Patient bottom tabs (readme §12): Home, Doctors, AI Assistant, Records, Profile. */
const tabs: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', iconActive: 'home' },
  { name: 'doctors', title: 'Doctors', icon: 'stethoscope', iconActive: 'stethoscope' },
  { name: 'assistant', title: 'AI Assistant', icon: 'robot-outline', iconActive: 'robot' },
  { name: 'records', title: 'Records', icon: 'folder-outline', iconActive: 'folder' },
  { name: 'profile', title: 'Profile', icon: 'account-circle-outline', iconActive: 'account-circle' },
];

export default function TabsLayout() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.outlineVariant,
          // icon (28) + label (~16) + item padding (10) needs ~56px; keep a little air
          height: 64 + insets.bottom,
          paddingTop: 4,
          paddingBottom: insets.bottom + 4,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}>
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused, size }) => (
              <Icon name={focused ? t.iconActive : t.icon} color={String(color)} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
