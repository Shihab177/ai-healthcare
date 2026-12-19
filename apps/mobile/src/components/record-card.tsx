import { StyleSheet, View } from 'react-native';
import { Card, Text, TouchableRipple } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { StatusPill } from '@/components/status-pill';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { MedicalRecord, RecordKind } from '@/lib/mock-data';
import { radius, spacing } from '@/theme';

const kindIcon: Record<RecordKind, IconName> = {
  report: 'file-document-outline',
  prescription: 'prescription',
  imaging: 'radiology-box-outline',
};

const kindLabel: Record<RecordKind, string> = {
  report: 'Lab report',
  prescription: 'Prescription',
  imaging: 'Imaging',
};

export function RecordCard({ record, onPress }: { record: MedicalRecord; onPress?: () => void }) {
  const { colors } = useAppTheme();

  return (
    <Card mode="outlined" style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
      <TouchableRipple onPress={onPress} borderless style={{ borderRadius: radius.lg }}>
        <View style={styles.row}>
          <View style={[styles.iconBox, { backgroundColor: colors.surfaceVariant }]}>
            <Icon name={kindIcon[record.kind]} size={22} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text variant="titleSmall" numberOfLines={1}>
              {record.title}
            </Text>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }} numberOfLines={1}>
              {kindLabel[record.kind]} · {record.source} · {record.date}
            </Text>
            {record.aiExplained ? (
              <View style={styles.pill}>
                <StatusPill tone="neutral" icon="robot-outline" label="AI explanation ready" />
              </View>
            ) : null}
          </View>
          <Icon name="chevron-right" size={22} color={colors.onSurfaceVariant} />
        </View>
      </TouchableRipple>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  iconBox: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  pill: { marginTop: spacing.xs },
});
