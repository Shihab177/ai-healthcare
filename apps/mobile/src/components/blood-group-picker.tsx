import { StyleSheet, View } from 'react-native';
import { Button } from 'react-native-paper';

import { BLOOD_GROUPS } from '@/lib/auth-store';
import { spacing } from '@/theme';

/** Grid of blood group buttons; tap the selected one again to clear it. */
export function BloodGroupPicker({ value, onChange }: { value: string | null; onChange: (next: string | null) => void }) {
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {BLOOD_GROUPS.map((b) => (
        <Button
          key={b}
          mode={value === b ? 'contained' : 'outlined'}
          compact
          onPress={() => onChange(value === b ? null : b)}
          style={styles.btn}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === b }}>
          {b}
        </Button>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  btn: { minWidth: 64 },
});
