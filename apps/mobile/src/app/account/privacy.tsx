import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Dialog, Divider, List, Portal, Switch, Text, TextInput } from 'react-native-paper';

import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { spacing } from '@/theme';

export default function PrivacyScreen() {
  const { colors } = useAppTheme();
  const [biometric, setBiometric] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [snack, setSnack] = useState<string | null>(null);

  return (
    <SubScreen snackbar={snack} onDismissSnackbar={() => setSnack(null)}>
      <Group label="Security">
        <List.Item
          title="Unlock with fingerprint / Face ID"
          left={(p) => <List.Icon {...p} icon="fingerprint" color={colors.primary} />}
          right={() => <Switch value={biometric} onValueChange={setBiometric} />}
        />
        <Divider />
        <List.Item
          title="Change PIN"
          left={(p) => <List.Icon {...p} icon="form-textbox-password" color={colors.primary} />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
          onPress={() => setSnack('PIN change will be available after login is connected')}
        />
        <Divider />
        <List.Item
          title="Logged-in devices"
          description="This phone · Dhaka"
          left={(p) => <List.Icon {...p} icon="cellphone-lock" color={colors.primary} />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
          onPress={() => setSnack('Only this device is logged in')}
        />
      </Group>

      <Group label="Your data">
        <List.Item
          title="Download my data"
          description="Records, prescriptions and chat history as a PDF/ZIP"
          descriptionNumberOfLines={2}
          left={(p) => <List.Icon {...p} icon="download-outline" color={colors.primary} />}
          onPress={() => setSnack('We will SMS you a secure download link within 24 hours')}
        />
        <Divider />
        <List.Item
          title="Share anonymous usage data"
          description="Helps us improve the app. No medical data."
          left={(p) => <List.Icon {...p} icon="chart-box-outline" color={colors.primary} />}
          right={() => <Switch value={analytics} onValueChange={setAnalytics} />}
        />
        <Divider />
        <List.Item
          title="Privacy policy"
          left={(p) => <List.Icon {...p} icon="file-document-outline" color={colors.primary} />}
          right={(p) => <List.Icon {...p} icon="open-in-new" />}
          onPress={() => setSnack('Opens the privacy policy')}
        />
      </Group>

      <View style={styles.danger}>
        <Button mode="outlined" icon="delete-outline" textColor={colors.error} style={{ borderColor: colors.error }} onPress={() => setDeleteOpen(true)}>
          Delete my account
        </Button>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
          Records doctors are legally required to keep may be retained as required by law.
        </Text>
      </View>

      <Portal>
        <Dialog visible={deleteOpen} onDismiss={() => setDeleteOpen(false)}>
          <Dialog.Icon icon="alert-octagon-outline" color={colors.error} />
          <Dialog.Title style={styles.center}>Delete account?</Dialog.Title>
          <Dialog.Content style={styles.dialog}>
            <Text variant="bodyMedium">
              This permanently deletes your profile, records and chat history. This cannot be undone.
            </Text>
            <TextInput mode="outlined" label='Type "DELETE" to confirm' value={typed} onChangeText={setTyped} autoCapitalize="characters" />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteOpen(false)}>Cancel</Button>
            <Button
              textColor={colors.error}
              disabled={typed !== 'DELETE'}
              onPress={() => {
                setDeleteOpen(false);
                setTyped('');
                setSnack('Demo only: account deletion needs the backend');
              }}>
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  danger: { gap: spacing.sm },
  center: { textAlign: 'center' },
  dialog: { gap: spacing.md },
});
