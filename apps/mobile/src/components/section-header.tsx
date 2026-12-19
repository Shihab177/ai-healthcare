import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { spacing } from '@/theme';

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.row}>
      <Text variant="titleMedium" style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {actionLabel ? (
        <Button compact onPress={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  title: { fontWeight: '600' },
});
