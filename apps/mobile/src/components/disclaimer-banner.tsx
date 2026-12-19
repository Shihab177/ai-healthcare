import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

/** AI safety notice (readme §4.7): information only, emergencies go to 999. */
export function DisclaimerBanner({ compact = false }: { compact?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[styles.box, { backgroundColor: colors.tertiaryContainer }]}
      accessibilityRole="summary">
      <Icon name="shield-alert-outline" size={18} color={colors.onTertiaryContainer} />
      <Text variant="bodySmall" style={[styles.text, { color: colors.onTertiaryContainer }]}>
        {compact
          ? 'General health information, not a diagnosis. Emergency? Call 999.'
          : 'The AI assistant gives general health information, not a diagnosis or prescription. In an emergency, call 999 or go to the nearest hospital.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, alignItems: 'flex-start' },
  text: { flex: 1 },
});
