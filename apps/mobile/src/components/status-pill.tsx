import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

export type Tone = 'good' | 'warning' | 'critical' | 'neutral';

const toneIcon: Record<Tone, IconName> = {
  good: 'check-circle',
  warning: 'alert',
  critical: 'alert-octagon',
  neutral: 'information',
};

/** Status = icon + text + color. Color is never the only signal (readme §12). */
export function StatusPill({ tone, label, icon }: { tone: Tone; label: string; icon?: IconName }) {
  const { colors } = useAppTheme();
  const palette = {
    good: { bg: colors.goodContainer, fg: colors.onGood },
    warning: { bg: colors.warningContainer, fg: colors.onWarning },
    critical: { bg: colors.criticalContainer, fg: colors.onCritical },
    neutral: { bg: colors.surfaceVariant, fg: colors.onSurfaceVariant },
  }[tone];

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Icon name={icon ?? toneIcon[tone]} size={14} color={palette.fg} />
      <Text variant="labelSmall" style={{ color: palette.fg }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
});
