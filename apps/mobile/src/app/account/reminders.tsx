import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Divider, List, Switch, Text } from 'react-native-paper';

import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { todaysMedications } from '@/lib/mock-data';
import { spacing } from '@/theme';

export default function RemindersScreen() {
  const { colors } = useAppTheme();
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(todaysMedications.map((m) => [m.id, true])),
  );
  const [refill, setRefill] = useState(true);
  const [sound, setSound] = useState(true);
  const [snack, setSnack] = useState<string | null>(null);

  const toggle = (id: string, name: string) => {
    setEnabled((e) => {
      const next = !e[id];
      setSnack(`${name} reminder ${next ? 'on' : 'off'}`);
      return { ...e, [id]: next };
    });
  };

  return (
    <SubScreen snackbar={snack} onDismissSnackbar={() => setSnack(null)}>
      <Group label="Daily reminders">
        {todaysMedications.map((m, i) => (
          <View key={m.id}>
            {i > 0 ? <Divider /> : null}
            <List.Item
              title={m.name}
              description={`${m.time} · ${m.dose}`}
              left={(p) => <List.Icon {...p} icon="pill" color={colors.primary} />}
              right={() => (
                <Switch
                  value={enabled[m.id]}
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
        Reminders come from your prescriptions. To change a dose, ask your doctor.
      </Text>
    </SubScreen>
  );
}

const styles = StyleSheet.create({ note: { marginTop: -spacing.sm } });
