import { Stack } from 'expo-router';

import { useAppTheme } from '@/hooks/use-app-theme';

// logged-out users always land on the login screen first
export const unstable_settings = { initialRouteName: 'login' };

export default function AuthLayout() {
  const { colors } = useAppTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="new-password" />
      <Stack.Screen name="otp" />
    </Stack>
  );
}
