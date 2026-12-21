import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Text } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

export function LoadingState({ label }: { label: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator />
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        {label}
      </Text>
    </View>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.error, { backgroundColor: colors.errorContainer }]} accessibilityRole="alert">
      <Icon name="alert-circle-outline" size={20} color={colors.onErrorContainer} />
      <Text variant="bodyMedium" style={[styles.flex, { color: colors.onErrorContainer }]}>
        {message}
      </Text>
      {onRetry ? (
        <Button compact onPress={onRetry} textColor={colors.onErrorContainer}>
          Retry
        </Button>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body?: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.center}>
      <Icon name={icon} size={44} color={colors.onSurfaceVariant} />
      <Text variant="titleMedium" style={styles.textCenter}>
        {title}
      </Text>
      {body ? (
        <Text variant="bodyMedium" style={[styles.textCenter, { color: colors.onSurfaceVariant }]}>
          {body}
        </Text>
      ) : null}
    </View>
  );
}

/** Bulleted list of plain strings. */
export function Bullets({ items, icon = 'circle-small' }: { items: string[]; icon?: IconName }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.list}>
      {items.map((item, i) => (
        <View key={`${i}-${item}`} style={styles.item}>
          <Icon name={icon} size={20} color={colors.primary} />
          <Text variant="bodyMedium" style={styles.flex}>
            {item}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  textCenter: { textAlign: 'center' },
  error: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  list: { gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start' },
});
