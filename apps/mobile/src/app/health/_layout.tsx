import { Stack } from 'expo-router';

import { useAppTheme } from '@/hooks/use-app-theme';

/** Health overview: trends and adding readings, pushed on top of the tabs. */
export default function HealthLayout() {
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
      <Stack.Screen name="index" options={{ title: 'Trends' }} />
      <Stack.Screen name="add" options={{ title: 'Add reading' }} />
    </Stack>
  );
}
