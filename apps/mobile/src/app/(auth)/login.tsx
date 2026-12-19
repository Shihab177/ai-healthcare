import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, IconButton, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { PasswordInput } from '@/components/password-input';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, DEMO_ACCOUNT, DEMO_OTP, normalizeBdPhone } from '@/lib/auth-store';
import { languageNames, settingsStore, useSettings } from '@/lib/settings-store';
import { radius, spacing } from '@/theme';
import { useThemeMode } from '@/theme/theme-mode';

const highlights: { icon: IconName; text: string }[] = [
  { icon: 'stethoscope', text: 'Verified BMDC-registered doctors' },
  { icon: 'robot-outline', text: 'AI that explains your reports simply' },
  { icon: 'shield-lock-outline', text: 'Your records stay private' },
];

export default function LoginScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { scheme, toggle } = useThemeMode();
  const { language } = useSettings();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'password' | 'otp' | null>(null);

  const normalized = normalizeBdPhone(phone);
  const showError = touched && phone.length > 0 && !normalized;
  const phoneError = touched && !normalized;

  const loginWithPassword = () => {
    setTouched(true);
    if (!normalized) return;
    if (!password) {
      setLoginError('Enter your password');
      return;
    }
    setBusy('password');
    setTimeout(() => {
      const err = authStore.loginWithPassword(normalized, password);
      setBusy(null);
      setLoginError(err); // on success the root guard opens the app
    }, 600);
  };

  const loginWithOtp = () => {
    setTouched(true);
    if (!normalized) return;
    setBusy('otp');
    // simulate the OTP request round-trip
    setTimeout(() => {
      authStore.requestOtp(normalized);
      setBusy(null);
      router.push('/otp');
    }, 600);
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled">
        {/* top bar: language + theme */}
        <View style={styles.topBar}>
          <Button
            mode="outlined"
            compact
            icon="translate"
            onPress={() => settingsStore.set({ language: language === 'en' ? 'bn' : 'en' })}
            accessibilityLabel="Change language">
            {language === 'en' ? 'বাংলা' : 'English'}
          </Button>
          <IconButton
            icon={scheme === 'dark' ? 'white-balance-sunny' : 'weather-night'}
            mode="contained-tonal"
            onPress={toggle}
            accessibilityLabel={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          />
        </View>

        {/* brand */}
        <View style={styles.brand}>
          <View style={[styles.logo, { backgroundColor: colors.primary }]}>
            <Icon name="heart-pulse" size={40} color={colors.onPrimary} />
          </View>
          <Text variant="headlineMedium" style={styles.title}>
            Welcome to AI Healthcare
          </Text>
          <Text variant="bodyLarge" style={[styles.center, { color: colors.onSurfaceVariant }]}>
            Log in with your mobile number.
          </Text>
        </View>

        {/* form */}
        <View style={styles.form}>
          <View>
            <TextInput
              mode="outlined"
              label="Mobile number"
              placeholder="01XXXXXXXXX"
              value={phone}
              onChangeText={(t) => setPhone(t.replace(/[^\d+ -]/g, ''))}
              onBlur={() => setTouched(true)}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              maxLength={16}
              error={showError || (phoneError && phone.length === 0)}
              left={<TextInput.Affix text="🇧🇩 +880" />}
              outlineStyle={{ borderRadius: radius.md }}
            />
            <HelperText type="error" visible={phoneError} style={styles.helper}>
              Enter a valid Bangladeshi mobile number, e.g. 01712345678
            </HelperText>
          </View>

          <View>
            <PasswordInput
              label="Password"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                setLoginError(null);
              }}
              onSubmitEditing={loginWithPassword}
              autoComplete="current-password"
              textContentType="password"
              error={!!loginError}
              outlineStyle={{ borderRadius: radius.md }}
            />
            <View style={styles.pwRow}>
              <HelperText type="error" visible={!!loginError} style={styles.flex}>
                {loginError}
              </HelperText>
              <Button compact onPress={() => router.push('/forgot-password')}>
                Forgot password?
              </Button>
            </View>
          </View>

          <Button
            mode="contained"
            onPress={loginWithPassword}
            loading={busy === 'password'}
            disabled={!!busy}
            contentStyle={styles.bigButton}
            labelStyle={styles.bigLabel}>
            Log in
          </Button>

          <View style={styles.dividerRow}>
            <View style={[styles.line, { backgroundColor: colors.outlineVariant }]} />
            <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
              or
            </Text>
            <View style={[styles.line, { backgroundColor: colors.outlineVariant }]} />
          </View>

          <Button
            mode="outlined"
            icon="message-text-lock-outline"
            onPress={loginWithOtp}
            loading={busy === 'otp'}
            disabled={!!busy}
            contentStyle={styles.bigButton}>
            {busy === 'otp' ? 'Sending code…' : 'Log in with OTP'}
          </Button>

          <View style={styles.registerRow}>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              New to AI Healthcare?
            </Text>
            <Button compact onPress={() => router.push('/register')}>
              Create account
            </Button>
          </View>
        </View>

        <View style={[styles.demo, { backgroundColor: colors.warningContainer }]}>
          <Icon name="information-outline" size={16} color={colors.onWarning} />
          <Text variant="bodySmall" style={[styles.flex, { color: colors.onWarning }]}>
            Demo account: 01712345678 · password {DEMO_ACCOUNT.password} · OTP {DEMO_OTP}
          </Text>
        </View>

        {/* highlights */}
        <View style={[styles.highlights, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
          {highlights.map((h) => (
            <View key={h.text} style={styles.highlight}>
              <View style={[styles.hIcon, { backgroundColor: colors.primaryContainer }]}>
                <Icon name={h.icon} size={18} color={colors.onPrimaryContainer} />
              </View>
              <Text variant="bodyMedium" style={styles.flex}>
                {h.text}
              </Text>
            </View>
          ))}
        </View>

        <Text variant="bodySmall" style={[styles.center, { color: colors.onSurfaceVariant }]}>
          By continuing you agree to our <Text style={{ color: colors.primary }}>Terms</Text> and{' '}
          <Text style={{ color: colors.primary }}>Privacy Policy</Text>.
        </Text>
        <Text variant="labelSmall" style={[styles.center, { color: colors.onSurfaceVariant }]}>
          Language: {languageNames[language]}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.xl, gap: spacing.xl, flexGrow: 1 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  logo: { width: 80, height: 80, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '700', textAlign: 'center' },
  center: { textAlign: 'center' },
  form: { gap: spacing.xs },
  bigButton: { height: 52 },
  bigLabel: { fontSize: 16 },
  helper: { minHeight: 20 },
  demo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, marginTop: -spacing.sm },
  pwRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  registerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm },
  highlights: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  highlight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  hIcon: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
