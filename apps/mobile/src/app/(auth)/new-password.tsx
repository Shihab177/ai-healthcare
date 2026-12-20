import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { PasswordInput, PasswordStrength } from '@/components/password-input';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, passwordError, useAuth } from '@/lib/auth-store';
import { spacing } from '@/theme';

export default function NewPasswordScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { resetVerified } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const pwError = passwordError(password);
  const confirmError = confirm !== password ? 'Passwords do not match' : null;

  const submit = () => {
    setSubmitted(true);
    if (pwError || confirmError) return;
    setSaving(true);
    setTimeout(() => {
      authStore.setNewPassword(password);
      setSaving(false);
      setDone(true);
    }, 600);
  };

  const backToLogin = () => router.dismissTo('/login');

  if (done) {
    return (
      <View style={[styles.flex, styles.centerBox, { backgroundColor: colors.background, paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={[styles.iconCircle, { backgroundColor: colors.goodContainer }]}>
          <Icon name="check-circle" size={40} color={colors.onGood} />
        </View>
        <Text variant="headlineSmall" style={styles.title}>
          Password changed
        </Text>
        <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>
          You can now log in with your new password. For your safety, other devices have been logged out.
        </Text>
        <Button mode="contained" onPress={backToLogin} style={styles.stretch} contentStyle={styles.bigButton} labelStyle={styles.bigLabel}>
          Back to log in
        </Button>
      </View>
    );
  }

  // opened without verifying the OTP first (e.g. a pasted link)
  if (!resetVerified) {
    return (
      <View style={[styles.flex, styles.centerBox, { backgroundColor: colors.background }]}>
        <Icon name="lock-alert-outline" size={40} color={colors.onSurfaceVariant} />
        <Text variant="titleMedium">Verify your number first</Text>
        <Button mode="contained" onPress={() => router.replace('/forgot-password')}>
          Start again
        </Button>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primaryContainer }]}>
            <Icon name="form-textbox-password" size={32} color={colors.onPrimaryContainer} />
          </View>
          <Text variant="labelLarge" style={{ color: colors.primary }}>
            Step 3 of 3
          </Text>
          <Text variant="headlineSmall" style={styles.title}>
            Set a new password
          </Text>
          <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>
            Use at least 8 characters with letters and numbers. Don’t reuse an old password.
          </Text>
        </View>

        <View>
          <PasswordInput
            label="New password"
            value={password}
            onChangeText={setPassword}
            autoComplete="new-password"
            textContentType="newPassword"
            error={!!(submitted && pwError)}
          />
          <PasswordStrength password={password} />
          <HelperText type="error" visible={!!(submitted && pwError)} style={styles.helper}>
            {pwError}
          </HelperText>
        </View>

        <View>
          <PasswordInput
            label="Confirm new password"
            value={confirm}
            onChangeText={setConfirm}
            onSubmitEditing={submit}
            autoComplete="new-password"
            textContentType="newPassword"
            error={!!(submitted && confirmError)}
          />
          <HelperText type="error" visible={!!(submitted && confirmError)} style={styles.helper}>
            {confirmError}
          </HelperText>
        </View>

        <Button mode="contained" onPress={submit} loading={saving} disabled={saving} contentStyle={styles.bigButton} labelStyle={styles.bigLabel}>
          Save new password
        </Button>
        <Button compact onPress={backToLogin}>
          Cancel
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.xl, gap: spacing.sm },
  centerBox: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingHorizontal: spacing.xl },
  head: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  iconCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  title: { fontWeight: '700', textAlign: 'center' },
  center: { textAlign: 'center' },
  helper: { minHeight: 20 },
  stretch: { alignSelf: 'stretch', marginTop: spacing.md },
  bigButton: { height: 52 },
  bigLabel: { fontSize: 16 },
});
