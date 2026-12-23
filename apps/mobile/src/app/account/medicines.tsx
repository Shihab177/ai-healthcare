import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Dialog, Divider, HelperText, IconButton, List, Portal, Text, TextInput } from 'react-native-paper';

import { EmptyState } from '@/components/request-state';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, useCurrentUser } from '@/lib/auth-store';
import type { Medication } from '@/lib/mock-data';
import { spacing } from '@/theme';

/** "8", "8am", "08:00", "8:30 pm", "20:15" -> "8:00 AM" style, or null if it isn't a time */
function normalizeTime(input: string): string | null {
  const m = input.trim().toLowerCase().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? '0');
  const ampm = m[3];
  if (min > 59) return null;
  if (ampm) {
    if (h < 1 || h > 12) return null;
  } else {
    if (h > 23) return null;
  }
  const pm = ampm ? ampm === 'pm' : h >= 12;
  h = ampm ? h : h % 12 || 12;
  return `${h}:${String(min).padStart(2, '0')} ${pm ? 'PM' : 'AM'}`;
}

export default function MyMedicinesScreen() {
  const { colors } = useAppTheme();
  const { medications } = useCurrentUser();
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [time, setTime] = useState('');
  const [tried, setTried] = useState(false);
  const [removing, setRemoving] = useState<Medication | null>(null);
  const [snack, setSnack] = useState<string | null>(null);

  const trimmed = name.trim();
  const duplicate = medications.some((m) => m.name.toLowerCase() === trimmed.toLowerCase());
  const timeValue = time.trim() ? normalizeTime(time) : '';
  const nameError = tried && !trimmed ? 'Enter the medicine name' : duplicate ? 'This medicine is already in your list' : null;
  const timeError = timeValue === null;

  const add = () => {
    setTried(true);
    if (!trimmed || duplicate || timeError) return;
    const med: Medication = { id: `m_${Date.now().toString(36)}`, name: trimmed, dose: dose.trim(), time: timeValue ?? '', taken: false };
    authStore.setMedications([...medications, med]);
    setName('');
    setDose('');
    setTime('');
    setTried(false);
    setSnack(`${med.name} added`);
  };

  const remove = (med: Medication) => {
    authStore.setMedications(medications.filter((m) => m.id !== med.id));
    setRemoving(null);
    setSnack(`${med.name} removed`);
  };

  return (
    <SubScreen snackbar={snack} onDismissSnackbar={() => setSnack(null)}>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        Medicines you take now. They show on Home, in reminders, and the medicine safety check looks at them.
      </Text>

      {medications.length ? (
        <Group label={`Current medicines (${medications.length})`}>
          {medications.map((m, i) => (
            <View key={m.id}>
              {i ? <Divider /> : null}
              <List.Item
                title={m.name}
                description={[m.time, m.dose].filter(Boolean).join(' · ') || undefined}
                left={(p) => <List.Icon {...p} icon="pill" color={colors.primary} />}
                right={() => (
                  <IconButton icon="trash-can-outline" iconColor={colors.error} onPress={() => setRemoving(m)} accessibilityLabel={`Remove ${m.name}`} />
                )}
              />
            </View>
          ))}
        </Group>
      ) : (
        <EmptyState icon="pill" title="No medicines added" body="Add the medicines you take regularly." />
      )}

      <Group label="Add a medicine">
        <Card.Content style={styles.form}>
          <View>
            <TextInput
              mode="outlined"
              label="Medicine name"
              placeholder="e.g. Napa, Seclo 20"
              value={name}
              onChangeText={setName}
              error={!!nameError}
            />
            <HelperText type="error" visible={!!nameError}>
              {nameError}
            </HelperText>
          </View>
          <TextInput mode="outlined" label="Dose (optional)" placeholder="e.g. 500 mg · after meal" value={dose} onChangeText={setDose} />
          <View>
            <TextInput
              mode="outlined"
              label="Time (optional)"
              placeholder="e.g. 8:00 AM"
              value={time}
              onChangeText={setTime}
              onSubmitEditing={add}
              error={timeError}
            />
            <HelperText type={timeError ? 'error' : 'info'} visible>
              {timeError ? 'Use a time like 8:00 AM or 20:30' : 'Leave empty if you take it only when needed'}
            </HelperText>
          </View>
          <Button mode="contained" icon="plus" onPress={add}>
            Add medicine
          </Button>
        </Card.Content>
      </Group>

      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        Don&apos;t stop or change a prescribed medicine without asking your doctor.
      </Text>

      <Portal>
        <Dialog visible={!!removing} onDismiss={() => setRemoving(null)}>
          <Dialog.Title>Remove {removing?.name}?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">It will no longer show on Home or in reminders. This only changes your list, not your prescription.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRemoving(null)}>Cancel</Button>
            <Button textColor={colors.error} onPress={() => removing && remove(removing)}>
              Remove
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.xs },
});
