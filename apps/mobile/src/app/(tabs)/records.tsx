import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, SegmentedButtons, Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { RecordCard } from '@/components/record-card';
import { Screen } from '@/components/screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { records } from '@/lib/mock-data';
import { radius, spacing } from '@/theme';

type Filter = 'all' | 'report' | 'prescription';

export default function RecordsScreen() {
  const { colors } = useAppTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const list = records.filter((r) =>
    filter === 'all' ? true : filter === 'report' ? r.kind !== 'prescription' : r.kind === 'prescription',
  );

  return (
    <Screen title="Medical records" subtitle="Private to you and doctors you allow">
      {/* upload */}
      <View style={[styles.upload, { borderColor: colors.primary, backgroundColor: colors.surface }]}>
        <View style={[styles.uploadIcon, { backgroundColor: colors.primaryContainer }]}>
          <Icon name="cloud-upload-outline" size={26} color={colors.onPrimaryContainer} />
        </View>
        <View style={styles.flex}>
          <Text variant="titleSmall">Upload a report or prescription</Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            Photo or PDF. AI can explain lab reports in simple words.
          </Text>
        </View>
      </View>
      <View style={styles.uploadActions}>
        <Button mode="contained" icon="camera-outline" style={styles.flex}>
          Take photo
        </Button>
        <Button mode="outlined" icon="file-pdf-box" style={styles.flex}>
          Choose file
        </Button>
      </View>

      <SegmentedButtons
        value={filter}
        onValueChange={(v) => setFilter(v as Filter)}
        buttons={[
          { value: 'all', label: 'All' },
          { value: 'report', label: 'Reports' },
          { value: 'prescription', label: 'Prescriptions' },
        ]}
      />

      <View style={styles.list}>
        {list.map((r) => (
          <RecordCard key={r.id} record={r} />
        ))}
      </View>

      <View style={styles.privacy}>
        <Icon name="lock-outline" size={16} color={colors.onSurfaceVariant} />
        <Text variant="bodySmall" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
          Records are encrypted. Doctors see them only after you give consent, and you can withdraw it any time in
          Profile → Consent.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  upload: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
  },
  uploadIcon: { width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  uploadActions: { flexDirection: 'row', gap: spacing.sm, marginTop: -spacing.md },
  list: { gap: spacing.sm },
  privacy: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
});
