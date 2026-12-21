import { Linking, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { EmergencyGuidance } from '@/lib/api/types';
import { useLocalize } from '@/lib/localize';
import { radius, spacing } from '@/theme';

/** Red emergency notice with a one-tap call to 999 (readme §4.7). */
export function EmergencyCard({ emergency }: { emergency: EmergencyGuidance }) {
  const { colors } = useAppTheme();
  const { t } = useLocalize();

  return (
    <View
      style={[styles.box, { backgroundColor: colors.criticalContainer, borderColor: colors.critical }]}
      accessibilityRole="alert">
      <View style={styles.head}>
        <Icon name="alert-octagon" size={26} color={colors.onCritical} />
        <Text variant="titleMedium" style={[styles.title, { color: colors.onCritical }]}>
          Possible emergency
        </Text>
      </View>
      <Text variant="bodyMedium" style={{ color: colors.onCritical }}>
        {t(emergency.message)}
      </Text>
      {emergency.matched.length ? (
        <Text variant="bodySmall" style={{ color: colors.onCritical }}>
          Warning signs: {emergency.matched.map((m) => t(m.label)).join(', ')}
        </Text>
      ) : null}
      {emergency.supportMessage ? (
        <Text variant="bodyMedium" style={[styles.bold, { color: colors.onCritical }]}>
          {t(emergency.supportMessage)}
        </Text>
      ) : null}
      <Button
        mode="contained"
        icon="phone"
        buttonColor={colors.critical}
        textColor="#ffffff"
        onPress={() => Linking.openURL(`tel:${emergency.hotline}`)}
        accessibilityLabel={`Call ${emergency.hotline}`}>
        Call {emergency.hotline}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { fontWeight: '700', flex: 1 },
  bold: { fontWeight: '600' },
});
