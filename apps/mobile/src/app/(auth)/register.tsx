import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Checkbox, HelperText, IconButton, SegmentedButtons, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/use-app-theme';
import { PasswordInput, PasswordStrength } from '@/components/password-input';
import { authStore, dobError, maskDob, normalizeBdPhone, passwordError, type Gender } from '@/lib/auth-store';
import { radius, spacing } from '@/theme';

export default function RegisterScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);

  const touch = (k: string) => setTouched((t) => ({ ...t, [k]: true }));
  const show = (k: string) => submitted || touched[k];

  const normalized = normalizeBdPhone(phone);
  const errors = {
    fullName: fullName.trim().length < 3 ? 'Enter your full name as on your NID' : null,
    phone: !normalized ? 'Enter a valid Bangladeshi mobile number, e.g. 01712345678' : null,
    dob: dobError(dob),
    gender: !gender ? 'Please choose one' : null,
    email: email && !/^\S+@\S+\.\S+$/.test(email) ? 'Enter a valid email address' : null,
    password: passwordError(password),
    confirm: confirm !== password ? 'Passwords do not match' : null,
    agreed: !agreed ? 'You need to agree to continue' : null,
  };
  const valid = Object.values(errors).every((e) => !e);

  const submit = () => {
    setSubmitted(true);
    if (!valid || !normalized || !gender) return;
    setSending(true);
    setTimeout(() => {
      authStore.requestRegistrationOtp(normalized, {
        fullName: fullName.trim(),
        dob,
        gender,
        email: email.trim() || undefined,
      }, password);
      setSending(false);
      router.push('/otp');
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
          <Text variant="labelLarge" style={{ color: colors.primary }}>
            Step 1 of 2
          </Text>
          <Text variant="headlineSmall" style={styles.title}>
            Create your account
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            Doctors use these details to identify you. You can add medical info later.
          </Text>
          <View style={[styles.progress, { backgroundColor: colors.surfaceVariant }]}>
            <View style={[styles.progressFill, { backgroundColor: colors.primary }]} />
          </View>
        </View>

        <View style={styles.form}>
          <Field error={show('fullName') ? errors.fullName : null}>
            <TextInput
              mode="outlined"
              label="Full name *"
              value={fullName}
              onChangeText={setFullName}
              onBlur={() => touch('fullName')}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              error={!!(show('fullName') && errors.fullName)}
              left={<TextInput.Icon icon="account-outline" />}
            />
          </Field>

          <Field error={show('phone') ? errors.phone : null} hint="We will send a 6-digit code to verify it">
            <TextInput
              mode="outlined"
              label="Mobile number *"
              placeholder="01XXXXXXXXX"
              value={phone}
              onChangeText={(t) => setPhone(t.replace(/[^\d+ -]/g, ''))}
              onBlur={() => touch('phone')}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              maxLength={16}
              error={!!(show('phone') && errors.phone)}
              left={<TextInput.Icon icon="phone-outline" />}
            />
          </Field>

          <Field error={show('dob') ? errors.dob : null}>
            <TextInput
              mode="outlined"
              label="Date of birth *"
              placeholder="DD/MM/YYYY"
              value={dob}
              onChangeText={(t) => setDob(maskDob(t))}
              onBlur={() => touch('dob')}
              keyboardType="number-pad"
              maxLength={10}
              error={!!(show('dob') && errors.dob)}
              left={<TextInput.Icon icon="calendar-outline" />}
            />
          </Field>

          <View style={styles.group}>
            <Text variant="labelLarge">Gender *</Text>
            <SegmentedButtons
              value={gender}
              onValueChange={(v) => setGender(v as Gender)}
              buttons={[
                { value: 'male', label: 'Male', icon: 'gender-male' },
                { value: 'female', label: 'Female', icon: 'gender-female' },
                { value: 'other', label: 'Other' },
              ]}
            />
            <HelperText type="error" visible={!!(submitted && errors.gender)} style={styles.helper}>
              {errors.gender}
            </HelperText>
          </View>

          <Field error={show('email') ? errors.email : null} hint="Optional. For receipts and monthly summary">
            <TextInput
              mode="outlined"
              label="Email"
              value={email}
              onChangeText={setEmail}
              onBlur={() => touch('email')}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={!!(show('email') && errors.email)}
              left={<TextInput.Icon icon="email-outline" />}
            />
          </Field>

          <View>
            <PasswordInput
              label="Create password *"
              value={password}
              onChangeText={setPassword}
              onBlur={() => touch('password')}
              autoComplete="new-password"
              textContentType="newPassword"
              error={!!(show('password') && errors.password)}
            />
            <PasswordStrength password={password} />
            <HelperText type={show('password') && errors.password ? 'error' : 'info'} visible style={styles.helper}>
              {show('password') && errors.password ? errors.password : 'At least 8 characters, with letters and numbers'}
            </HelperText>
          </View>

          <Field error={show('confirm') ? errors.confirm : null}>
            <PasswordInput
              label="Confirm password *"
              value={confirm}
              onChangeText={setConfirm}
              onBlur={() => touch('confirm')}
              autoComplete="new-password"
              textContentType="newPassword"
              error={!!(show('confirm') && errors.confirm)}
            />
          </Field>

          <View>
            <Pressable
              onPress={() => setAgreed((a) => !a)}
              style={[
                styles.agree,
                {
                  borderColor: submitted && errors.agreed ? colors.error : colors.outlineVariant,
                  backgroundColor: colors.surface,
                },
              ]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreed }}>
              <Checkbox.Android status={agreed ? 'checked' : 'unchecked'} onPress={() => setAgreed((a) => !a)} />
              <Text variant="bodySmall" style={styles.flex}>
                I agree to the <Text style={{ color: colors.primary }}>Terms of Service</Text> and{' '}
                <Text style={{ color: colors.primary }}>Privacy Policy</Text>, and consent to my health data being
                stored securely to provide care.
              </Text>
            </Pressable>
            <HelperText type="error" visible={!!(submitted && errors.agreed)} style={styles.helper}>
              {errors.agreed}
            </HelperText>
          </View>

          <Button
            mode="contained"
            onPress={submit}
            loading={sending}
            disabled={sending}
            contentStyle={styles.bigButton}
            labelStyle={styles.bigLabel}>
            {sending ? 'Sending code…' : 'Continue'}
          </Button>
        </View>

        <View style={styles.footer}>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            Already have an account?
          </Text>
          <Button compact onPress={() => router.replace('/login')}>
            Log in
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ children, error, hint }: { children: React.ReactNode; error?: string | null; hint?: string }) {
  return (
    <View>
      {children}
      <HelperText type={error ? 'error' : 'info'} visible={!!(error || hint)} style={styles.helper}>
        {error ?? hint}
      </HelperText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.xl, gap: spacing.lg },
  back: { marginLeft: -spacing.md, marginBottom: -spacing.sm },
  head: { gap: spacing.xs },
  title: { fontWeight: '700' },
  progress: { height: 4, borderRadius: 2, marginTop: spacing.md, overflow: 'hidden' },
  progressFill: { width: '50%', height: '100%', borderRadius: 2 },
  form: { gap: spacing.xxs },
  group: { gap: spacing.sm, marginTop: spacing.xs },
  helper: { minHeight: 20 },
  agree: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingRight: spacing.md,
  },
  bigButton: { height: 52 },
  bigLabel: { fontSize: 16 },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xs },
});
