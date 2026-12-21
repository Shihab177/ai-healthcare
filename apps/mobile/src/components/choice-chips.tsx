import { ScrollView, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { useAppTheme } from '@/hooks/use-app-theme';
import { spacing } from '@/theme';

/** Horizontal single-choice chips; tapping the selected chip clears it. */
export function ChoiceChips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T | undefined;
  onChange: (v: T | undefined) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Chip
            key={String(o.value)}
            selected={selected}
            showSelectedCheck={false}
            mode={selected ? 'flat' : 'outlined'}
            onPress={() => onChange(selected ? undefined : o.value)}
            style={selected ? { backgroundColor: colors.primaryContainer } : { backgroundColor: colors.surface }}
            textStyle={selected ? { color: colors.onPrimaryContainer } : undefined}
            accessibilityState={{ selected }}>
            {o.label}
          </Chip>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { gap: spacing.sm },
});
