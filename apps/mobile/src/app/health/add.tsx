import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { ChoiceChips } from '@/components/choice-chips';
import { Icon } from '@/components/icon';
import { StatusPill } from '@/components/status-pill';
import { SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, useCurrentUser } from '@/lib/auth-store';
import {
  bpStatus,
  heartRateStatus,
  LIMITS,
  METRICS,
  metricInfo,
  SUGAR_CONTEXTS,
  sugarStatus,
  toMmol,
  weightStatus,
  type MetricKind,
  type NewReading,
  type Status,
  type SugarContext,
  type SugarUnit,
} from '@/lib/health';
import { settingsStore, useSettings } from '@/lib/settings-store';
import { radius, spacing } from '@/theme';

const isKind = (k: unknown): k is MetricKind => METRICS.some((m) => m.kind === k);

/** '' -> null (not entered), a number, or NaN when it isn't a number */
const num = (t: string) => (t.trim() ? Number(t.trim().replace(',', '.')) : null);
const within = (v: number | null, [lo, hi]: readonly [number, number]) => v !== null && !Number.isNaN(v) && v >= lo && v <= hi;

export default function AddReadingScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ metric?: string }>();
  const fixed = isKind(params.metric);
  const [kind, setKind] = useState<MetricKind>(fixed ? (params.metric as MetricKind) : 'bp');
  const user = useCurrentUser();
  const { sugarUnit } = useSettings();

  const [sys, setSys] = useState('');
  const [dia, setDia] = useState('');
  const [sugar, setSugar] = useState('');
  const [context, setContext] = useState<SugarContext>('fasting');
  const [kg, setKg] = useState('');
  const [bpm, setBpm] = useState('');
  const [tried, setTried] = useState(false);

  // validation + a live status preview
  let error: string | null = null;
  let status: Status | null = null;
  let reading: NewReading | null = null;
  const at = new Date().toISOString();

  if (kind === 'bp') {
    const s = num(sys);
    const d = num(dia);
    if (!within(s, LIMITS.systolic)) error = `Enter the top number (${LIMITS.systolic[0]}–${LIMITS.systolic[1]})`;
    else if (!within(d, LIMITS.diastolic)) error = `Enter the bottom number (${LIMITS.diastolic[0]}–${LIMITS.diastolic[1]})`;
    else if (d! >= s!) error = 'The top number should be higher than the bottom number';
    else {
      reading = { kind: 'bp', systolic: Math.round(s!), diastolic: Math.round(d!), at };
      status = bpStatus(s!, d!);
    }
  } else if (kind === 'sugar') {
    const v = num(sugar);
    const mmol = v === null || Number.isNaN(v) ? null : toMmol(v, sugarUnit);
    const [lo, hi] = LIMITS.sugarMmol;
    if (!within(mmol, LIMITS.sugarMmol)) {
      error =
        sugarUnit === 'mg/dL'
          ? `Enter a value between ${Math.round(lo * 18)} and ${Math.round(hi * 18)} mg/dL. Is the unit right?`
          : `Enter a value between ${lo} and ${hi} mmol/L. Is the unit right?`;
    } else {
      reading = { kind: 'sugar', mmol: Math.round(mmol! * 100) / 100, context, at };
      status = sugarStatus(mmol!, context);
    }
  } else if (kind === 'weight') {
    const v = num(kg);
    if (!within(v, LIMITS.kg)) error = `Enter your weight in kg (${LIMITS.kg[0]}–${LIMITS.kg[1]})`;
    else {
      reading = { kind: 'weight', kg: Math.round(v! * 10) / 10, at };
      status = weightStatus(v!, user.medical.heightCm);
    }
  } else {
    const v = num(bpm);
    if (!within(v, LIMITS.bpm)) error = `Enter beats per minute (${LIMITS.bpm[0]}–${LIMITS.bpm[1]})`;
    else {
      reading = { kind: 'heartRate', bpm: Math.round(v!), at };
      status = heartRateStatus(v!);
    }
  }

  const save = () => {
    setTried(true);
    if (!reading) return;
    authStore.addReading(reading);
    router.back();
  };

  const field = (label: string, value: string, set: (t: string) => void, affix: string, opts?: { decimal?: boolean; autoFocus?: boolean }) => (
    <TextInput
      mode="outlined"
      label={label}
      value={value}
      onChangeText={(t) => set(t.replace(opts?.decimal ? /[^\d.,]/g : /\D/g, ''))}
      keyboardType={opts?.decimal ? 'decimal-pad' : 'number-pad'}
      maxLength={6}
      autoFocus={opts?.autoFocus}
      error={tried && !!error}
      right={<TextInput.Affix text={affix} />}
      style={styles.flex}
    />
  );

  return (
    <SubScreen
      footer={
        <Button mode="contained" onPress={save}>
          Save reading
        </Button>
      }>
      <Stack.Screen options={{ title: fixed ? `Add ${metricInfo(kind).label.toLowerCase()}` : 'Add reading' }} />

      {!fixed ? (
        <ChoiceChips options={METRICS.map((m) => ({ label: m.label, value: m.kind }))} value={kind} onChange={(v) => v && setKind(v)} />
      ) : null}

      <View style={styles.form}>
        {kind === 'bp' ? (
          <>
            <View style={styles.row}>
              {field('Top (systolic)', sys, setSys, 'mmHg', { autoFocus: true })}
              {field('Bottom (diastolic)', dia, setDia, 'mmHg')}
            </View>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              Sit quietly for 5 minutes before measuring. Example: 120 / 80.
            </Text>
          </>
        ) : null}

        {kind === 'sugar' ? (
          <>
            <View style={styles.field}>
              <Text variant="labelLarge">Unit (check your meter)</Text>
              <SegmentedButtons
                value={sugarUnit}
                onValueChange={(v) => {
                  settingsStore.set({ sugarUnit: v as SugarUnit });
                  setSugar('');
                }}
                buttons={[
                  { value: 'mg/dL', label: 'mg/dL' },
                  { value: 'mmol/L', label: 'mmol/L' },
                ]}
              />
            </View>
            {field('Blood sugar', sugar, setSugar, sugarUnit, { decimal: sugarUnit === 'mmol/L', autoFocus: true })}
            <View style={styles.field}>
              <Text variant="labelLarge">When did you measure?</Text>
              <SegmentedButtons
                value={context}
                onValueChange={(v) => setContext(v as SugarContext)}
                buttons={SUGAR_CONTEXTS.map((c) => ({ value: c.value, label: c.label }))}
              />
            </View>
          </>
        ) : null}

        {kind === 'weight' ? (
          <>
            {field('Weight', kg, setKg, 'kg', { decimal: true, autoFocus: true })}
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              This also updates the weight in your medical info.
            </Text>
          </>
        ) : null}

        {kind === 'heartRate' ? (
          <>
            {field('Heart rate', bpm, setBpm, 'bpm', { autoFocus: true })}
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              Measure at rest, after sitting for a few minutes.
            </Text>
          </>
        ) : null}

        <HelperText type="error" visible={tried && !!error}>
          {error}
        </HelperText>
      </View>

      {status ? (
        <View style={[styles.preview, { backgroundColor: colors.surfaceVariant }]}>
          <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
            This reading looks
          </Text>
          <StatusPill tone={status.tone} label={status.label} />
          {status.advice ? (
            <View style={styles.adviceRow}>
              <Icon name="alert" size={16} color={colors.onSurfaceVariant} />
              <Text variant="bodySmall" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
                {status.advice}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        Saved with the current date and time. This is general guidance, not a diagnosis.
      </Text>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  form: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
  field: { gap: spacing.sm },
  preview: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  adviceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
