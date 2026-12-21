import { Stack } from 'expo-router';

import { useAppTheme } from '@/hooks/use-app-theme';

/** Appointment details, pushed on top of the tabs. */
export default function AppointmentLayout() {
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
      <Stack.Screen name="[id]" options={{ title: 'Appointment' }} />
      <Stack.Screen name="intake" options={{ title: 'Before your visit' }} />
      <Stack.Screen name="summary" options={{ title: 'Visit summary' }} />
      <Stack.Screen name="review" options={{ title: 'Rate your visit' }} />
    </Stack>
  );
}
