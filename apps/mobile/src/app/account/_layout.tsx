import { Stack } from 'expo-router';

import { useAppTheme } from '@/hooks/use-app-theme';

/** Screens opened from the Profile tab, with a themed back header. */
export default function AccountLayout() {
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
      <Stack.Screen name="edit" options={{ title: 'Edit profile' }} />
      <Stack.Screen name="medical-info" options={{ title: 'Personal & medical info' }} />
      <Stack.Screen name="medicines" options={{ title: 'My medicines' }} />
      <Stack.Screen name="family" options={{ title: 'Family members' }} />
      <Stack.Screen name="reminders" options={{ title: 'Medication reminders' }} />
      <Stack.Screen name="consent" options={{ title: 'Consent management' }} />
      <Stack.Screen name="privacy" options={{ title: 'Privacy & data' }} />
      <Stack.Screen name="language" options={{ title: 'Language' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
      <Stack.Screen name="help" options={{ title: 'Help & support' }} />
    </Stack>
  );
}
