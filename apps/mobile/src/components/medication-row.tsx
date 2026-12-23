import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { Medication } from '@/lib/mock-data';
import { radius, spacing } from '@/theme';

export function MedicationRow({ med, onToggle }: { med: Medication; onToggle: () => void }) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.row}>
      <View style={[styles.iconBox, { backgroundColor: colors.secondaryContainer }]}>
        <Icon name="pill" size={20} color={colors.onSecondaryContainer} />
      </View>
      <View style={styles.flex}>
        <Text
          variant="titleSmall"
          style={med.taken ? { textDecorationLine: 'line-through', color: colors.onSurfaceVariant } : undefined}>
          {med.name}
        </Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {[med.time, med.dose].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Pressable
        onPress={onToggle}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: med.taken }}
        accessibilityLabel={`Mark ${med.name} as ${med.taken ? 'not taken' : 'taken'}`}
        style={[
          styles.check,
          med.taken
            ? { backgroundColor: colors.goodContainer, borderColor: colors.goodContainer }
            : { borderColor: colors.outline },
        ]}>
        {med.taken ? (
          <>
            <Icon name="check" size={16} color={colors.onGood} />
            <Text variant="labelMedium" style={{ color: colors.onGood }}>
              Taken
            </Text>
          </>
        ) : (
          <Text variant="labelMedium" style={{ color: colors.primary }}>
            Mark taken
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  iconBox: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  check: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
