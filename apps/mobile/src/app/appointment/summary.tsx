import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Card, Divider, Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { Bullets, EmptyState, ErrorNotice, LoadingState } from '@/components/request-state';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { isNotFound } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { useLocalize } from '@/lib/localize';
import { useRequest } from '@/lib/use-request';
import { radius, spacing } from '@/theme';

/** After-visit summary (readme §4.12): read-only, shown once the doctor releases it. */
export default function AfterVisitSummaryScreen() {
  const { colors } = useAppTheme();
  const { t, language } = useLocalize();
  const { id } = useLocalSearchParams<{ id: string }>();
  const req = useRequest(api.afterVisitSummary, { auto: [id, language], deps: [id, language] });
  const s = req.data;

  if (req.loading) {
    return (
      <SubScreen>
        <LoadingState label="Loading your visit summary…" />
      </SubScreen>
    );
  }
  if (isNotFound(req.rawError)) {
    return (
      <SubScreen>
        <EmptyState
          icon="file-clock-outline"
          title="Summary not ready yet"
          body="Your doctor has not shared the visit summary yet. We will notify you when it is ready."
        />
      </SubScreen>
    );
  }
  if (req.error || !s) {
    return (
      <SubScreen>
        <ErrorNotice message={req.error ?? 'Could not load the summary'} onRetry={() => req.run(id, language)} />
      </SubScreen>
    );
  }

  const c = s.content;
  return (
    <SubScreen>
      <View style={[styles.label, { backgroundColor: colors.tertiaryContainer }]}>
        <Icon name="file-document-check-outline" size={20} color={colors.onTertiaryContainer} />
        <Text variant="bodySmall" style={[styles.flex, { color: colors.onTertiaryContainer }]}>
          {t(s.label)}. If anything here is different from what your doctor said, follow your doctor and the original
          prescription.
        </Text>
      </View>

      {c.overview ? (
        <Group label="What happened">
          <Card.Content>
            <Text variant="bodyLarge">{c.overview}</Text>
          </Card.Content>
        </Group>
      ) : null}

      {c.medicines.length ? (
        <Group label="Your medicines">
          {c.medicines.map((m, i) => (
            <View key={`${m.name}-${i}`}>
              {i ? <Divider /> : null}
              <View style={styles.med}>
                <View style={styles.medHead}>
                  <Icon name="pill" size={20} color={colors.primary} />
                  <Text variant="titleMedium" style={[styles.flex, styles.bold]}>
                    {m.name}
                  </Text>
                </View>
                <Text variant="bodyMedium">{m.howToTake}</Text>
                {m.duration ? (
                  <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                    {m.duration}
                  </Text>
                ) : null}
                {m.notes ? (
                  <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                    {m.notes}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </Group>
      ) : null}

      {c.testsToDo.length ? (
        <Group label="Tests to do">
          <Card.Content>
            <Bullets items={c.testsToDo} icon="test-tube" />
          </Card.Content>
        </Group>
      ) : null}

      {c.followUp ? (
        <Group label="Follow-up">
          <Card.Content style={styles.row}>
            <Icon name="calendar-arrow-right" size={20} color={colors.primary} />
            <Text variant="bodyLarge" style={styles.flex}>
              {c.followUp}
            </Text>
          </Card.Content>
        </Group>
      ) : null}

      {c.warningSigns.length ? (
        <View style={[styles.warn, { backgroundColor: colors.criticalContainer }]}>
          <Text variant="titleSmall" style={{ color: colors.onCritical }}>
            See a doctor or call 999 if
          </Text>
          {c.warningSigns.map((w) => (
            <View key={w} style={styles.row}>
              <Icon name="alert-outline" size={18} color={colors.onCritical} />
              <Text variant="bodyMedium" style={[styles.flex, { color: colors.onCritical }]}>
                {w}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {c.otherAdvice.length ? (
        <Group label="Other advice">
          <Card.Content>
            <Bullets items={c.otherAdvice} icon="check" />
          </Card.Content>
        </Group>
      ) : null}

      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        {t(s.disclaimer)}
      </Text>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '600' },
  label: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  med: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.xs },
  medHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  warn: { padding: spacing.lg, borderRadius: radius.lg, gap: spacing.sm },
});
