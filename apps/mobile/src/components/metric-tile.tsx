import { StyleSheet, View } from 'react-native';
import { Card, Text } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { StatusPill, type Tone } from '@/components/status-pill';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { Metric, MetricStatus } from '@/lib/mock-data';
import { spacing } from '@/theme';

const tone: Record<MetricStatus, Tone> = { normal: 'good', watch: 'warning', high: 'critical' };

/** Health metric hero number with an icon+label status, never color alone. */
export function MetricTile({ metric }: { metric: Metric }) {
  const { colors } = useAppTheme();

  return (
    <Card
      mode="outlined"
      style={[styles.card, { borderColor: colors.outlineVariant, backgroundColor: colors.surface }]}
      accessible
      accessibilityLabel={`${metric.label} ${metric.value} ${metric.unit}, ${metric.statusLabel}`}>
      <Card.Content style={styles.content}>
        <View style={styles.top}>
          <Icon name={metric.icon as IconName} size={18} color={colors.primary} />
          <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }} numberOfLines={1}>
            {metric.label}
          </Text>
        </View>
        <Text variant="headlineSmall" style={styles.value}>
          {metric.value}
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {' '}
            {metric.unit}
          </Text>
        </Text>
        <StatusPill tone={tone[metric.status]} label={metric.statusLabel} />
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexBasis: '47%', flexGrow: 1 },
  content: { gap: spacing.sm, paddingHorizontal: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  value: { fontWeight: '700', fontVariant: ['tabular-nums'] },
});
