import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Divider, List, Switch, Text } from 'react-native-paper';

import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCurrentUser } from '@/lib/auth-store';
import { spacing } from '@/theme';

export default function RemindersScreen() {
  const { colors } = useAppTheme();
  const { medications } = useCurrentUser();
  // reminders are on unless the user turned one off
  const [off, setOff] = useState<Record<string, boolean>>({});
  const [refill, setRefill] = useState(true);
  const [sound, setSound] = useState(true);
  const [snack, setSnack] = useState<string | null>(null);

  const toggle = (id: string, name: string) => {
    const next = !!off[id];
    setOff((o) => ({ ...o, [id]: !next }));
    setSnack(`${name} reminder ${next ? 'on' : 'off'}`);
  };

  return (
    <SubScreen snackbar={snack} onDismissSnackbar={() => setSnack(null)}>
      <Group label="Daily reminders">
        {medications.length === 0 ? (
          <List.Item
            title="No medicines yet"
            description="Add your medicines to get reminders"
            left={(p) => <List.Icon {...p} icon="pill-off" />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => router.push('/account/medicines')}
          />
        ) : null}
        {medications.map((m, i) => (
          <View key={m.id}>
            {i > 0 ? <Divider /> : null}
            <List.Item
              title={m.name}
              description={[m.time, m.dose].filter(Boolean).join(' · ') || undefined}
              left={(p) => <List.Icon {...p} icon="pill" color={colors.primary} />}
              right={() => (
                <Switch
                  value={!off[m.id]}
                  onValueChange={() => toggle(m.id, m.name)}
                  accessibilityLabel={`${m.name} reminder`}
                />
              )}
            />
          </View>
        ))}
      </Group>

      <Group label="Settings">
        <List.Item
          title="Refill reminder"
          description="Alert 3 days before a medicine runs out"
          left={(p) => <List.Icon {...p} icon="package-variant" color={colors.primary} />}
          right={() => <Switch value={refill} onValueChange={setRefill} />}
        />
        <Divider />
        <List.Item
          title="Sound & vibration"
          left={(p) => <List.Icon {...p} icon="volume-high" color={colors.primary} />}
          right={() => <Switch value={sound} onValueChange={setSound} />}
        />
      </Group>

      <Text variant="bodySmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
        Reminders follow your medicine list in My medicines. To change a dose, ask your doctor.
      </Text>
    </SubScreen>
  );
}

const styles = StyleSheet.create({ note: { marginTop: -spacing.sm } });
