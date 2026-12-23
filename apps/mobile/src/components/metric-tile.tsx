import { StyleSheet, View } from 'react-native';
import { Card, Text } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { StatusPill } from '@/components/status-pill';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { Status } from '@/lib/health';
import { spacing } from '@/theme';

/**
 * Health metric hero number with an icon+label status, never color alone.
 * With no reading yet it shows an "Add reading" prompt instead.
 */
export function MetricTile({
  label,
  icon,
  reading,
  onPress,
}: {
  label: string;
  icon: IconName;
  reading: { value: string; unit: string; status: Status | null; when: string } | null;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  const a11y = reading
    ? `${label} ${reading.value} ${reading.unit}${reading.status ? `, ${reading.status.label}` : ''}, ${reading.when}. Open trends`
    : `${label}, no reading yet. Add reading`;

  return (
    <Card
      mode="outlined"
      onPress={onPress}
      style={[styles.card, { borderColor: colors.outlineVariant, backgroundColor: colors.surface }]}
      accessibilityRole="button"
      accessibilityLabel={a11y}>
      <Card.Content style={styles.content}>
        <View style={styles.top}>
          <Icon name={icon} size={18} color={colors.primary} />
          <Text variant="labelMedium" style={[styles.flex, { color: colors.onSurfaceVariant }]} numberOfLines={1}>
            {label}
          </Text>
        </View>
        {reading ? (
          <>
            <Text variant="headlineSmall" style={styles.value}>
              {reading.value}
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                {' '}
                {reading.unit}
              </Text>
            </Text>
            {reading.status ? (
              <StatusPill tone={reading.status.tone} label={reading.status.label} />
            ) : (
              <StatusPill tone="neutral" label="Add height for BMI" />
            )}
            <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }} numberOfLines={1}>
              {reading.when}
            </Text>
          </>
        ) : (
          <>
            <Text variant="headlineSmall" style={[styles.value, { color: colors.onSurfaceVariant }]}>
              —
            </Text>
            <View style={styles.add}>
              <Icon name="plus-circle-outline" size={16} color={colors.primary} />
              <Text variant="labelLarge" style={{ color: colors.primary }}>
                Add reading
              </Text>
            </View>
          </>
        )}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { flexBasis: '47%', flexGrow: 1 },
  content: { gap: spacing.sm, paddingHorizontal: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  value: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  add: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 22 },
});
