import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Card, Chip, Text } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { Bullets, EmptyState, ErrorNotice, LoadingState } from '@/components/request-state';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { api } from '@/lib/api/endpoints';
import type { MedicineGuide } from '@/lib/api/types';
import { useLocalize } from '@/lib/localize';
import { useRequest } from '@/lib/use-request';
import { radius, spacing } from '@/theme';

const SECTIONS: { key: keyof Omit<MedicineGuide, 'sourceIncomplete'>; title: string; icon: IconName }[] = [
  { key: 'usedFor', title: 'What it is for', icon: 'target' },
  { key: 'howToTake', title: 'How to take it', icon: 'clock-outline' },
  { key: 'commonSideEffects', title: 'Common side effects', icon: 'emoticon-sick-outline' },
  { key: 'seriousWarnings', title: 'Important warnings', icon: 'alert-outline' },
  { key: 'doNotTakeIf', title: 'Talk to your doctor first if', icon: 'hand-back-left-outline' },
  { key: 'storage', title: 'Storage', icon: 'archive-outline' },
];

export default function MedicineGuideScreen() {
  const { colors } = useAppTheme();
  const { t, language } = useLocalize();
  const { id } = useLocalSearchParams<{ id: string }>();
  const req = useRequest(api.medicineGuide, { auto: [id, language], deps: [id, language] });
  const data = req.data;

  return (
    <SubScreen>
      <Stack.Screen options={{ title: data?.generic.name ?? 'Medicine' }} />
      {req.loading ? <LoadingState label="Preparing the guide…" /> : null}
      {req.error ? <ErrorNotice message={req.error} onRetry={() => req.run(id, language)} /> : null}

      {data && !req.loading ? (
        <>
          <View style={styles.head}>
            <Text variant="headlineSmall" style={styles.bold} accessibilityRole="header">
              {data.generic.name}
            </Text>
            {data.generic.drugClass ? (
              <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                {data.generic.drugClass}
              </Text>
            ) : null}
            {data.commonBrands.length ? (
              <View style={styles.brands}>
                {data.commonBrands.map((b) => (
                  <Chip key={b} compact>
                    {b}
                  </Chip>
                ))}
              </View>
            ) : null}
          </View>

          {!data.available || !data.guide ? (
            <EmptyState icon="book-off-outline" title="No reviewed information yet" body={t(data.message)} />
          ) : (
            <>
              <View style={[styles.reminder, { backgroundColor: colors.tertiaryContainer }]}>
                <Icon name="file-document-edit-outline" size={20} color={colors.onTertiaryContainer} />
                <Text variant="bodyMedium" style={[styles.flex, { color: colors.onTertiaryContainer }]}>
                  Always follow the dose on your own prescription.
                </Text>
              </View>

              {SECTIONS.map((s) =>
                data.guide![s.key].length ? (
                  <Group key={s.key} label={s.title}>
                    <Card.Content>
                      <Bullets items={data.guide![s.key]} icon={s.icon} />
                    </Card.Content>
                  </Group>
                ) : null,
              )}

              {data.guide.sourceIncomplete ? (
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  Some information is not covered by our reviewed source. Ask your pharmacist.
                </Text>
              ) : null}
              {data.source ? (
                <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
                  Source: {data.source.name} · reviewed {new Date(data.source.reviewedAt).toLocaleDateString('en-GB')}
                </Text>
              ) : null}
            </>
          )}

          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {t(data.disclaimer)}
          </Text>
        </>
      ) : null}
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  head: { gap: spacing.xs },
  brands: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
});
