import { router, Stack } from 'expo-router';
import { IconButton } from 'react-native-paper';

import { useAppTheme } from '@/hooks/use-app-theme';

/** In-app notifications inbox, opened from the bell on Home. */
export default function NotificationsLayout() {
  const { colors } = useAppTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.onSurface,
        headerTitleStyle: { fontWeight: '600' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen
        name="index"
        options={{
          title: 'Notifications',
          headerRight: () => (
            <IconButton
              icon="cog-outline"
              accessibilityLabel="Notification settings"
              onPress={() => router.push('/account/notifications')}
              style={{ margin: 0 }}
            />
          ),
        }}
      />
    </Stack>
  );
}
