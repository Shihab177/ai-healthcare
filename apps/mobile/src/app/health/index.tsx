import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Dialog, Divider, IconButton, List, Portal, SegmentedButtons, Text } from 'react-native-paper';

import { ChoiceChips } from '@/components/choice-chips';
import { Icon } from '@/components/icon';
import { EmptyState } from '@/components/request-state';
import { StatusPill } from '@/components/status-pill';
import { Group, SubScreen } from '@/components/sub-screen';
import { TrendChart, type ChartSeries } from '@/components/trend-chart';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, useCurrentUser } from '@/lib/auth-store';
import {
  formatReading,
  formatWhen,
  fromMmol,
  METRICS,
  metricInfo,
  readingsOf,
  readingStatus,
  SUGAR_CONTEXTS,
  type MetricKind,
  type Reading,
  type SugarUnit,
} from '@/lib/health';
import { settingsStore, useSettings } from '@/lib/settings-store';
import { radius, spacing } from '@/theme';

type Range = '7' | '30' | 'all';
const RANGES: { value: Range; label: string }[] = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: 'all', label: 'All' },
];

const isKind = (k: unknown): k is MetricKind => METRICS.some((m) => m.kind === k);

/** chart lines (oldest -> newest) and a usual-range band for one metric */
function chartData(kind: MetricKind, list: Reading[], unit: SugarUnit, heightCm: number | null) {
  const old = [...list].reverse();
  const times = old.map((r) => r.at);
  let series: ChartSeries[] = [];
  let band: [number, number] | undefined;
  let format = (v: number) => String(Math.round(v));
  if (kind === 'bp') {
    const bp = old as Extract<Reading, { kind: 'bp' }>[];
    series = [
      { label: 'Systolic', values: bp.map((r) => r.systolic) },
      { label: 'Diastolic', values: bp.map((r) => r.diastolic) },
    ];
  } else if (kind === 'sugar') {
    const s = old as Extract<Reading, { kind: 'sugar' }>[];
    series = [{ label: 'Blood sugar', values: s.map((r) => fromMmol(r.mmol, unit)) }];
    format = (v) => (unit === 'mmol/L' ? v.toFixed(1) : String(Math.round(v)));
  } else if (kind === 'weight') {
    const w = old as Extract<Reading, { kind: 'weight' }>[];
    series = [{ label: 'Weight', values: w.map((r) => r.kg) }];
    format = (v) => String(Math.round(v * 10) / 10);
    // healthy BMI 18.5–24.9 as a weight range, when height is known
    if (heightCm) {
      const m2 = (heightCm / 100) ** 2;
      band = [Math.round(18.5 * m2 * 10) / 10, Math.round(24.9 * m2 * 10) / 10];
    }
  } else {
    const h = old as Extract<Reading, { kind: 'heartRate' }>[];
    series = [{ label: 'Heart rate', values: h.map((r) => r.bpm) }];
    band = [60, 100];
  }
  return { times, series, band, format };
}

export default function TrendsScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ metric?: string }>();
  const [kind, setKind] = useState<MetricKind>(isKind(params.metric) ? params.metric : 'bp');
  const [range, setRange] = useState<Range>('30');
  const [removing, setRemoving] = useState<Reading | null>(null);
  const user = useCurrentUser();
  const { sugarUnit } = useSettings();
  const info = metricInfo(kind);

  const all = useMemo(() => readingsOf(user.readings, kind), [user.readings, kind]);
  const list = useMemo(() => {
    if (range === 'all') return all;
    const from = Date.now() - Number(range) * 86_400_000;
    return all.filter((r) => new Date(r.at).getTime() >= from);
  }, [all, range]);
  const latest = all[0];
  const latestStatus = latest ? readingStatus(latest, user.medical.heightCm) : null;
  const chart = list.length ? chartData(kind, list, sugarUnit, user.medical.heightCm) : null;
  const unit = latest ? formatReading(latest, sugarUnit).unit : '';

  const add = () => router.push({ pathname: '/health/add', params: { metric: kind } });

  return (
    <SubScreen
      footer={
        <Button mode="contained" icon="plus" onPress={add}>
          Add {info.label.toLowerCase()} reading
        </Button>
      }>
      <ChoiceChips options={METRICS.map((m) => ({ label: m.label, value: m.kind }))} value={kind} onChange={(v) => v && setKind(v)} />

      {latest ? (
        <Card mode="outlined" style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
          <Card.Content style={styles.latest}>
            <View style={styles.latestHead}>
              <Icon name={info.icon} size={20} color={colors.primary} />
              <Text variant="labelLarge" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
                Latest · {formatWhen(latest.at)}
              </Text>
            </View>
            <Text variant="displaySmall" style={styles.bold}>
              {formatReading(latest, sugarUnit).value}
              <Text variant="titleMedium" style={{ color: colors.onSurfaceVariant }}>
                {' '}
                {unit}
              </Text>
            </Text>
            {latestStatus ? (
              <StatusPill tone={latestStatus.tone} label={latestStatus.label} />
            ) : (
              <Button compact mode="text" icon="human-male-height" onPress={() => router.push('/account/medical-info')} style={styles.left}>
                Add your height to see BMI
              </Button>
            )}
            {latestStatus?.advice ? (
              <View style={[styles.advice, { backgroundColor: latestStatus.tone === 'critical' ? colors.criticalContainer : colors.warningContainer }]}>
                <Icon name="alert" size={18} color={latestStatus.tone === 'critical' ? colors.onCritical : colors.onWarning} />
                <Text variant="bodySmall" style={[styles.flex, { color: latestStatus.tone === 'critical' ? colors.onCritical : colors.onWarning }]}>
                  {latestStatus.advice}
                </Text>
              </View>
            ) : null}
          </Card.Content>
        </Card>
      ) : (
        <EmptyState icon={info.icon} title={`No ${info.label.toLowerCase()} readings yet`} body="Add your first reading to start tracking." />
      )}

      {kind === 'sugar' ? (
        <View style={styles.unitRow}>
          <Text variant="labelLarge">Unit</Text>
          <SegmentedButtons
            style={styles.flex}
            density="small"
            value={sugarUnit}
            onValueChange={(v) => settingsStore.set({ sugarUnit: v as SugarUnit })}
            buttons={[
              { value: 'mg/dL', label: 'mg/dL' },
              { value: 'mmol/L', label: 'mmol/L' },
            ]}
          />
        </View>
      ) : null}

      {all.length ? (
        <Group label="Trend">
          <Card.Content style={styles.chartBox}>
            <SegmentedButtons
              density="small"
              value={range}
              onValueChange={(v) => setRange(v as Range)}
              buttons={RANGES.map((r) => ({ value: r.value, label: r.label }))}
            />
            {chart ? (
              <TrendChart
                times={chart.times}
                series={chart.series}
                band={chart.band}
                format={chart.format}
                dateLabel={(iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
              />
            ) : (
              <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>
                No readings in this period.
              </Text>
            )}
          </Card.Content>
        </Group>
      ) : null}

      {list.length ? (
        <Group label={`Readings (${list.length})`}>
          {list.map((r, i) => {
            const f = formatReading(r, sugarUnit);
            const st = readingStatus(r, user.medical.heightCm);
            const ctx = r.kind === 'sugar' ? SUGAR_CONTEXTS.find((c) => c.value === r.context)?.label : null;
            return (
              <View key={r.id}>
                {i ? <Divider /> : null}
                <List.Item
                  title={`${f.value} ${f.unit}`}
                  titleStyle={styles.bold}
                  description={() => (
                    <View style={styles.rowMeta}>
                      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                        {[formatWhen(r.at), ctx].filter(Boolean).join(' · ')}
                      </Text>
                      {st ? <StatusPill tone={st.tone} label={st.label} /> : null}
                    </View>
                  )}
                  right={() => (
                    <IconButton icon="trash-can-outline" iconColor={colors.error} onPress={() => setRemoving(r)} accessibilityLabel={`Delete reading ${f.value} ${f.unit}, ${formatWhen(r.at)}`} />
                  )}
                />
              </View>
            );
          })}
        </Group>
      ) : null}

      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        Readings are self-reported. Status bands are general guidance for adults, not a diagnosis. Talk to your doctor
        before changing any treatment.
      </Text>

      <Portal>
        <Dialog visible={!!removing} onDismiss={() => setRemoving(null)}>
          <Dialog.Title>Delete this reading?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              {removing ? `${formatReading(removing, sugarUnit).value} ${formatReading(removing, sugarUnit).unit} · ${formatWhen(removing.at)}` : ''}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRemoving(null)}>Cancel</Button>
            <Button
              textColor={colors.error}
              onPress={() => {
                if (removing) authStore.removeReading(removing.id);
                setRemoving(null);
              }}>
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  center: { textAlign: 'center', paddingVertical: spacing.xl },
  left: { alignSelf: 'flex-start', marginLeft: -spacing.sm },
  latest: { gap: spacing.sm },
  latestHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  advice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  unitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  chartBox: { gap: spacing.md },
  rowMeta: { gap: spacing.xs, marginTop: 2, alignItems: 'flex-start' },
});
