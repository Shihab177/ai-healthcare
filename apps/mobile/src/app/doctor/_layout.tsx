import { Stack } from 'expo-router';

import { useAppTheme } from '@/hooks/use-app-theme';

/** Doctor profile → booking → confirmation, pushed on top of the tabs. */
export default function DoctorLayout() {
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
      <Stack.Screen name="[id]" options={{ title: 'Doctor profile' }} />
      <Stack.Screen name="book" options={{ title: 'Book appointment' }} />
      {/* no way back into a finished booking */}
      <Stack.Screen name="confirmed" options={{ title: 'Booking confirmed', headerBackVisible: false, headerLeft: () => null, gestureEnabled: false }} />
    </Stack>
  );
}
