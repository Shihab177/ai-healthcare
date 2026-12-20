import { useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';

import { useAppTheme } from '@/hooks/use-app-theme';
import { passwordStrength } from '@/lib/auth-store';
import { spacing } from '@/theme';

/** Outlined password field with a show/hide eye button. */
export function PasswordInput(props: Omit<ComponentProps<typeof TextInput>, 'secureTextEntry' | 'right'>) {
  const [visible, setVisible] = useState(false);
  return (
    <TextInput
      mode="outlined"
      autoCapitalize="none"
      autoCorrect={false}
      left={<TextInput.Icon icon="lock-outline" />}
      {...props}
      secureTextEntry={!visible}
      right={
        <TextInput.Icon
          icon={visible ? 'eye-off-outline' : 'eye-outline'}
          onPress={() => setVisible((v) => !v)}
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          forceTextInputFocus={false}
        />
      }
    />
  );
}

const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];

/** 4-segment strength meter; the word label carries the meaning, not just the color. */
export function PasswordStrength({ password }: { password: string }) {
  const { colors } = useAppTheme();
  if (!password) return null;
  const score = passwordStrength(password);
  const tone = score <= 1 ? colors.critical : score === 2 ? colors.warning : colors.good;
  const text = score <= 1 ? colors.onCritical : score === 2 ? colors.onWarning : colors.onGood;

  return (
    <View style={styles.row} accessible accessibilityLabel={`Password strength: ${labels[score]}`}>
      <View style={styles.bars}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i <= score ? tone : colors.surfaceVariant }]} />
        ))}
      </View>
      <Text variant="labelSmall" style={{ color: text }}>
        {labels[score]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs, paddingHorizontal: spacing.xs },
  bars: { flex: 1, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 4, borderRadius: 2 },
});
