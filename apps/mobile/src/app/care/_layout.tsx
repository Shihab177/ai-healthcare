import { Stack } from 'expo-router';

import { useAppTheme } from '@/hooks/use-app-theme';

/** AI health tools (readme §4.8–4.10, §4.13), pushed on top of the tabs. */
export default function CareLayout() {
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
      <Stack.Screen name="triage" options={{ title: 'Symptom check' }} />
      <Stack.Screen name="drug-check" options={{ title: 'Medicine safety check' }} />
      <Stack.Screen name="medicines/index" options={{ title: 'Medicine guide' }} />
      <Stack.Screen name="medicines/[id]" options={{ title: 'Medicine' }} />
      <Stack.Screen name="match" options={{ title: 'Find the right doctor' }} />
    </Stack>
  );
}
