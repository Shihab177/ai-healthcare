import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput as NativeInput, View } from 'react-native';
import { Button, HelperText, IconButton, Snackbar, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, DEMO_OTP, formatBdPhone, useAuth } from '@/lib/auth-store';
import { radius, spacing } from '@/theme';

const LENGTH = 6;
const RESEND_SECONDS = 30;

export default function OtpScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { phone, mode } = useAuth();
  const copy = {
    login: { step: null, title: 'Enter verification code', button: 'Verify & continue' },
    register: { step: 'Step 2 of 2', title: 'Verify your number', button: 'Verify & create account' },
    reset: { step: 'Step 2 of 3', title: 'Verify it’s you', button: 'Verify' },
  }[mode];
  const input = useRef<ComponentRef<typeof NativeInput>>(null);
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [snack, setSnack] = useState<string | null>(null);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const verify = (value = code) => {
    if (value.length !== LENGTH) return;
    setVerifying(true);
    setTimeout(() => {
      const ok = authStore.verifyOtp(value);
      setVerifying(false);
      if (!ok) {
        setError('That code is not correct. Please try again.');
        setCode('');
        input.current?.focus();
      } else if (mode === 'reset') {
        router.replace('/new-password');
      }
      // login/register: the root layout's guard switches to the app automatically
    }, 500);
  };

  const onChange = (t: string) => {
    const digits = t.replace(/\D/g, '').slice(0, LENGTH);
    setCode(digits);
    setError(null);
    if (digits.length === LENGTH) verify(digits);
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }]}>
      <IconButton icon="arrow-left" onPress={() => router.back()} accessibilityLabel="Back" />

      <View style={styles.content}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primaryContainer }]}>
          <Icon name="message-lock-outline" size={32} color={colors.onPrimaryContainer} />
        </View>
        {copy.step ? (
          <Text variant="labelLarge" style={{ color: colors.primary }}>
            {copy.step}
          </Text>
        ) : null}
        <Text variant="headlineSmall" style={styles.title}>
          {copy.title}
        </Text>
        <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>
          We sent a 6-digit code to{'\n'}
          <Text variant="titleSmall">{phone ? formatBdPhone(phone) : 'your number'}</Text>
        </Text>

        {/* code boxes: one hidden input drives six visual cells */}
        <Pressable onPress={() => input.current?.focus()} style={styles.cells} accessibilityLabel="Verification code">
          {Array.from({ length: LENGTH }).map((_, i) => {
            const active = focused && i === Math.min(code.length, LENGTH - 1);
            return (
              <View
                key={i}
                style={[
                  styles.cell,
                  {
                    backgroundColor: colors.surface,
                    borderColor: error ? colors.error : active ? colors.primary : colors.outline,
                    borderWidth: active || error ? 2 : 1,
                  },
                ]}>
                <Text variant="headlineSmall" style={styles.digit}>
                  {code[i] ?? ''}
                </Text>
              </View>
            );
          })}
        </Pressable>
        <NativeInput
          ref={input}
          value={code}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={LENGTH}
          autoFocus
          style={styles.hidden}
          accessibilityLabel="Verification code input"
        />
        <HelperText type="error" visible={!!error} style={styles.center}>
          {error}
        </HelperText>

        <Button
          mode="contained"
          onPress={() => verify()}
          loading={verifying}
          disabled={code.length !== LENGTH || verifying}
          style={styles.fullWidth}
          contentStyle={styles.bigButton}
          labelStyle={styles.bigLabel}>
          {copy.button}
        </Button>

        <View style={styles.resendRow}>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            Didn’t get it?
          </Text>
          {seconds > 0 ? (
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              Resend in 0:{String(seconds).padStart(2, '0')}
            </Text>
          ) : (
            <Button
              compact
              onPress={() => {
                setSeconds(RESEND_SECONDS);
                setSnack('A new code has been sent');
              }}>
              Resend code
            </Button>
          )}
        </View>
        <Button compact icon="pencil-outline" onPress={() => router.back()}>
          Change number
        </Button>

        <View style={[styles.demo, { backgroundColor: colors.warningContainer }]}>
          <Icon name="information-outline" size={16} color={colors.onWarning} />
          <Text variant="bodySmall" style={{ color: colors.onWarning }}>
            Demo mode: SMS is not connected. Use code {DEMO_OTP}.
          </Text>
        </View>
      </View>

      <Snackbar visible={!!snack} onDismiss={() => setSnack(null)} duration={2500}>
        {snack ?? ''}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.xl, gap: spacing.md },
  iconCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
  title: { fontWeight: '700', textAlign: 'center' },
  center: { textAlign: 'center' },
  cells: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  cell: { width: 48, height: 58, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  digit: { fontWeight: '700' },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  fullWidth: { alignSelf: 'stretch' },
  bigButton: { height: 52 },
  bigLabel: { fontSize: 16 },
  resendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 40 },
  demo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, marginTop: 'auto' },
});
