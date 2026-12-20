import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Dialog, Divider, List, Portal, Switch, Text } from 'react-native-paper';

import { DisclaimerBanner } from '@/components/disclaimer-banner';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { doctors } from '@/lib/mock-data';
import { spacing } from '@/theme';

type Access = { id: string; name: string; specialty: string; initials: string; granted: string; on: boolean };

export default function ConsentScreen() {
  const { colors } = useAppTheme();
  const [access, setAccess] = useState<Access[]>(
    doctors.slice(0, 3).map((d, i) => ({
      id: d.id,
      name: d.name,
      specialty: d.specialty,
      initials: d.initials,
      granted: ['28 Nov 2026', '15 Sep 2026', '02 Oct 2026'][i],
      on: i !== 2,
    })),
  );
  const [aiUse, setAiUse] = useState(true);
  const [confirm, setConfirm] = useState<Access | null>(null);
  const [snack, setSnack] = useState<string | null>(null);

  const set = (id: string, on: boolean) => setAccess((a) => a.map((x) => (x.id === id ? { ...x, on } : x)));

  return (
    <SubScreen snackbar={snack} onDismissSnackbar={() => setSnack(null)}>
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        Choose which doctors can see your medical records. You can withdraw access any time; it takes effect
        immediately.
      </Text>

      <Group label="Doctors with access">
        {access.map((a, i) => (
          <View key={a.id}>
            {i > 0 ? <Divider /> : null}
            <List.Item
              title={a.name}
              description={`${a.specialty} · ${a.on ? `since ${a.granted}` : 'Access withdrawn'}`}
              left={() => (
                <Avatar.Text size={40} label={a.initials} style={[styles.avatar, { backgroundColor: colors.primaryContainer }]} color={colors.onPrimaryContainer} />
              )}
              right={() => (
                <Switch
                  value={a.on}
                  accessibilityLabel={`Record access for ${a.name}`}
                  onValueChange={(v) => {
                    if (v) {
                      set(a.id, true);
                      setSnack(`${a.name} can see your records`);
                    } else setConfirm(a);
                  }}
                />
              )}
            />
          </View>
        ))}
      </Group>

      <Group label="AI features">
        <List.Item
          title="Let AI explain my reports"
          description="Your reports are processed privately and never used to train models"
          descriptionNumberOfLines={3}
          left={(p) => <List.Icon {...p} icon="robot-outline" color={colors.primary} />}
          right={() => <Switch value={aiUse} onValueChange={setAiUse} />}
        />
      </Group>

      <DisclaimerBanner compact />

      <Portal>
        <Dialog visible={!!confirm} onDismiss={() => setConfirm(null)}>
          <Dialog.Icon icon="shield-off-outline" />
          <Dialog.Title style={styles.center}>Withdraw access?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              {confirm?.name} will no longer see your records. Past consultation notes they wrote stay in your history.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirm(null)}>Cancel</Button>
            <Button
              textColor={colors.error}
              onPress={() => {
                if (confirm) {
                  set(confirm.id, false);
                  setSnack(`Access withdrawn from ${confirm.name}`);
                }
                setConfirm(null);
              }}>
              Withdraw
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  avatar: { marginLeft: spacing.sm },
  center: { textAlign: 'center' },
});
