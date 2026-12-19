import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

export function QuickAction({ icon, label, onPress }: { icon: IconName; label: string; onPress?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}>
      <View style={[styles.circle, { backgroundColor: colors.primaryContainer }]}>
        <Icon name={icon} size={24} color={colors.onPrimaryContainer} />
      </View>
      <Text variant="labelMedium" style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: { flex: 1, alignItems: 'center', gap: spacing.sm },
  circle: { width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center' },
});
