import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Dialog, Divider, List, Portal, Snackbar, Text } from 'react-native-paper';

import { Screen } from '@/components/screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, useCurrentUser } from '@/lib/auth-store';
import { languageNames, useSettings } from '@/lib/settings-store';
import { radius, spacing } from '@/theme';

type Item = { title: string; description?: string; icon: string; href: string };

const groups: { label: string; items: Item[] }[] = [
  {
    label: 'Health',
    items: [
      { title: 'Personal & medical info', description: 'Allergies, conditions, emergency contact', icon: 'card-account-details-outline', href: '/account/medical-info' },
      { title: 'My medicines', description: 'Medicines you take now', icon: 'pill', href: '/account/medicines' },
      { title: 'Family members', description: 'Manage profiles for your family', icon: 'account-group-outline', href: '/account/family' },
      { title: 'Medication reminders', icon: 'alarm', href: '/account/reminders' },
    ],
  },
  {
    label: 'Privacy',
    items: [
      { title: 'Consent management', description: 'Which doctors can see your records', icon: 'shield-check-outline', href: '/account/consent' },
      { title: 'Privacy & data', description: 'Download or delete your data', icon: 'lock-outline', href: '/account/privacy' },
    ],
  },
  {
    label: 'App',
    items: [
      { title: 'Language', icon: 'translate', href: '/account/language' },
      { title: 'Notifications', icon: 'bell-outline', href: '/account/notifications' },
      { title: 'Help & support', icon: 'lifebuoy', href: '/account/help' },
    ],
  },
];

export default function ProfileScreen() {
  const { colors } = useAppTheme();
  const { language } = useSettings();
  const user = useCurrentUser();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [snack, setSnack] = useState<string | null>(null);
  const go = (href: string) => router.push(href as Href);

  return (
    <>
      <Screen title="Profile">
        <Card mode="outlined" style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
          <Card.Content style={styles.header}>
            <Avatar.Text size={64} label={user.initials} style={{ backgroundColor: colors.primaryContainer }} color={colors.onPrimaryContainer} />
            <View style={styles.flex}>
              <Text variant="titleLarge" style={styles.bold}>
                {user.fullName}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                {user.phone}
              </Text>
            </View>
            <Button mode="outlined" compact onPress={() => go('/account/edit')}>
              Edit
            </Button>
          </Card.Content>
          <View style={[styles.facts, { backgroundColor: colors.surfaceVariant }]}>
            {user.bloodGroup ? (
              <Fact label="Blood group" value={user.bloodGroup} />
            ) : (
              <Fact label="Blood group" value="+ Add" accent onPress={() => go('/account/edit')} />
            )}
            <Fact label="Age" value={`${user.age} yrs`} />
            <Fact label="Records" value="5" />
          </View>
        </Card>

        {groups.map((g) => (
          <View key={g.label}>
            <Text variant="labelLarge" style={[styles.groupLabel, { color: colors.onSurfaceVariant }]}>
              {g.label}
            </Text>
            <Card mode="outlined" style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
              {g.items.map((it, i) => (
                <View key={it.title}>
                  {i > 0 ? <Divider /> : null}
                  <List.Item
                    title={it.title}
                    description={it.href === '/account/language' ? languageNames[language] : it.description}
                    onPress={() => go(it.href)}
                    accessibilityRole="button"
                    left={(p) => <List.Icon {...p} icon={it.icon} color={colors.primary} />}
                    right={(p) => <List.Icon {...p} icon="chevron-right" />}
                  />
                </View>
              ))}
            </Card>
          </View>
        ))}

        <Button mode="text" icon="logout" textColor={colors.error} onPress={() => setLogoutOpen(true)}>
          Log out
        </Button>
      </Screen>

      <Portal>
        <Dialog visible={logoutOpen} onDismiss={() => setLogoutOpen(false)}>
          <Dialog.Icon icon="logout" />
          <Dialog.Title style={styles.center}>Log out?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">You will need your phone number and OTP to log in again.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setLogoutOpen(false)}>Cancel</Button>
            <Button
              textColor={colors.error}
              onPress={() => {
                setLogoutOpen(false);
                authStore.logout(); // root guard sends the user back to the login screen
              }}>
              Log out
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      <Snackbar visible={!!snack} onDismiss={() => setSnack(null)} duration={2500}>
        {snack ?? ''}
      </Snackbar>
    </>
  );
}

function Fact({ label, value, accent, onPress }: { label: string; value: string; accent?: boolean; onPress?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      style={styles.fact}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={onPress ? `Add your ${label.toLowerCase()}` : undefined}>
      <Text variant="titleMedium" style={[styles.bold, accent && { color: colors.primary }]}>
        {value}
      </Text>
      <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  facts: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
  },
  fact: { flex: 1, alignItems: 'center', gap: 2 },
  groupLabel: { marginBottom: spacing.sm, marginLeft: spacing.xs },
  center: { textAlign: 'center' },
});
