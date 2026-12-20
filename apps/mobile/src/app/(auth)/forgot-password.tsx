import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, IconButton, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, normalizeBdPhone } from '@/lib/auth-store';
import { radius, spacing } from '@/theme';

export default function ForgotPasswordScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const normalized = normalizeBdPhone(phone);
  const formatError = touched && !normalized ? 'Enter a valid Bangladeshi mobile number, e.g. 01712345678' : null;
  const error = formatError ?? serverError;

  const submit = () => {
    setTouched(true);
    if (!normalized) return;
    setSending(true);
    setTimeout(() => {
      const err = authStore.requestResetOtp(normalized);
      setSending(false);
      if (err) setServerError(err);
      else router.push('/otp');
    }, 600);
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled">
        <IconButton icon="arrow-left" onPress={() => router.back()} accessibilityLabel="Back" style={styles.back} />

        <View style={styles.head}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primaryContainer }]}>
            <Icon name="lock-reset" size={32} color={colors.onPrimaryContainer} />
          </View>
          <Text variant="labelLarge" style={{ color: colors.primary }}>
            Step 1 of 3
          </Text>
          <Text variant="headlineSmall" style={styles.title}>
            Forgot your password?
          </Text>
          <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>
            Enter the mobile number on your account. We’ll send a code so you can set a new password.
          </Text>
        </View>

        <View>
          <TextInput
            mode="outlined"
            label="Mobile number"
            placeholder="01XXXXXXXXX"
            value={phone}
            onChangeText={(t) => {
              setPhone(t.replace(/[^\d+ -]/g, ''));
              setServerError(null);
            }}
            onBlur={() => setTouched(true)}
            onSubmitEditing={submit}
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={16}
            error={!!error}
            left={<TextInput.Icon icon="phone-outline" />}
          />
          <HelperText type={error ? 'error' : 'info'} visible style={styles.helper}>
            {error ?? 'Standard SMS rates may apply'}
          </HelperText>
        </View>

        <Button mode="contained" onPress={submit} loading={sending} disabled={sending} contentStyle={styles.bigButton} labelStyle={styles.bigLabel}>
          {sending ? 'Sending code…' : 'Send reset code'}
        </Button>

        <View style={[styles.tip, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
          <Icon name="cellphone-message" size={20} color={colors.primary} />
          <Text variant="bodySmall" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
            No longer have this number? You can still log in with OTP on your new number after support verifies your
            identity. Contact us from Help & support.
          </Text>
        </View>

        <Button compact onPress={() => router.back()}>
          Back to log in
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.xl, gap: spacing.lg },
  back: { marginLeft: -spacing.md, marginBottom: -spacing.sm },
  head: { alignItems: 'center', gap: spacing.sm },
  iconCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  title: { fontWeight: '700', textAlign: 'center' },
  center: { textAlign: 'center' },
  helper: { minHeight: 20 },
  bigButton: { height: 52 },
  bigLabel: { fontSize: 16 },
  tip: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
});
