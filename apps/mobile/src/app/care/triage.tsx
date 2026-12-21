import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text, TextInput } from 'react-native-paper';

import { ChoiceChips } from '@/components/choice-chips';
import { DisclaimerBanner } from '@/components/disclaimer-banner';
import { EmergencyCard } from '@/components/emergency-card';
import { Icon, type IconName } from '@/components/icon';
import { Bullets, ErrorNotice, LoadingState } from '@/components/request-state';
import { StatusPill, type Tone } from '@/components/status-pill';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { api } from '@/lib/api/endpoints';
import type { TriageRequest, TriageResponse, Urgency } from '@/lib/api/types';
import { useLocalize } from '@/lib/localize';
import { detectEmergency } from '@/lib/red-flags';
import { useRequest } from '@/lib/use-request';
import { radius, spacing } from '@/theme';

const DURATIONS = [
  { label: 'Today', days: 0 },
  { label: '1–3 days', days: 2 },
  { label: '4–7 days', days: 5 },
  { label: '1–2 weeks', days: 10 },
  { label: 'Over 2 weeks', days: 21 },
];
const SEVERITIES = [
  { label: 'Mild', value: 3 },
  { label: 'Moderate', value: 6 },
  { label: 'Severe', value: 9 },
];

const urgencyView: Record<Urgency, { tone: Tone; icon: IconName; label: string; action: string }> = {
  EMERGENCY: { tone: 'critical', icon: 'alert-octagon', label: 'Emergency', action: 'Get emergency care now' },
  WITHIN_24_HOURS: { tone: 'warning', icon: 'clock-alert-outline', label: 'Within 24 hours', action: 'See a doctor within 24 hours' },
  WITHIN_A_WEEK: { tone: 'neutral', icon: 'calendar-week', label: 'Within a week', action: 'See a doctor in the next few days' },
  ROUTINE: { tone: 'good', icon: 'calendar-check', label: 'Routine', action: 'Book a regular appointment' },
};

export default function TriageScreen() {
  const { colors } = useAppTheme();
  const { t } = useLocalize();
  const [symptoms, setSymptoms] = useState('');
  const [duration, setDuration] = useState<number | undefined>();
  const [severity, setSeverity] = useState<number | undefined>();
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [lastRequest, setLastRequest] = useState<TriageRequest | null>(null);
  const req = useRequest(api.triage);
  const result = req.data;

  const submit = async (request: TriageRequest) => {
    setLastRequest(request);
    // Instant on-device emergency check; the server checks again.
    const emergency = detectEmergency([request.symptoms, ...(request.followUpAnswers?.map((a) => a.answer) ?? [])]);
    if (emergency) {
      req.setData(localEmergency(emergency));
      return;
    }
    setAnswers({});
    await req.run(request);
  };

  const start = () => submit({ symptoms: symptoms.trim(), durationDays: duration, severity });

  const sendAnswers = () => {
    if (!result || !lastRequest) return;
    const followUpAnswers = result.clarifyingQuestions
      .map((q, i) => ({ question: q.en, answer: (answers[i] ?? '').trim() }))
      .filter((a) => a.answer);
    void submit({ ...lastRequest, followUpAnswers: [...(lastRequest.followUpAnswers ?? []), ...followUpAnswers] });
  };

  const reset = () => {
    req.setData(null);
    setLastRequest(null);
    setAnswers({});
  };

  if (req.loading) {
    return (
      <SubScreen>
        <LoadingState label="Checking your symptoms…" />
      </SubScreen>
    );
  }

  if (result) {
    const view = urgencyView[result.urgency];
    const canAnswer = result.needsMoreInfo && result.clarifyingQuestions.length > 0;
    return (
      <SubScreen
        footer={
          result.emergency ? (
            <Button mode="outlined" icon="restart" onPress={reset}>
              Start over
            </Button>
          ) : (
            <View style={styles.footerRow}>
              <Button mode="outlined" onPress={reset} style={styles.flex}>
                Start over
              </Button>
              <Button
                mode="contained"
                icon="stethoscope"
                style={styles.flex2}
                onPress={() =>
                  router.push({ pathname: '/care/match', params: result.specialty ? { specialty: result.specialty.slug } : {} })
                }>
                {result.specialty ? `Find ${result.specialty.nameEn} doctors` : 'Find a doctor'}
              </Button>
            </View>
          )
        }>
        {result.emergency ? (
          <EmergencyCard emergency={result.emergency} />
        ) : (
          <View style={[styles.result, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
            <StatusPill tone={view.tone} label={view.label} icon={view.icon} />
            <Text variant="headlineSmall" style={styles.bold} accessibilityRole="header">
              {view.action}
            </Text>
            {result.specialty ? (
              <View style={styles.specialty}>
                <Icon name="doctor" size={22} color={colors.primary} />
                <Text variant="titleMedium" style={{ color: colors.primary }}>
                  {t({ bn: result.specialty.nameBn, en: result.specialty.nameEn })}
                </Text>
              </View>
            ) : null}
            {result.reason ? (
              <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                {t(result.reason)}
              </Text>
            ) : null}
          </View>
        )}

        {req.error ? <ErrorNotice message={req.error} onRetry={() => lastRequest && submit(lastRequest)} /> : null}

        {canAnswer ? (
          <Group label="A few more questions">
            <Card.Content style={styles.questions}>
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                Answering these gives a better suggestion.
              </Text>
              {result.clarifyingQuestions.map((q, i) => (
                <TextInput
                  key={q.en}
                  mode="outlined"
                  label={t(q)}
                  value={answers[i] ?? ''}
                  onChangeText={(v) => setAnswers((a) => ({ ...a, [i]: v.slice(0, 300) }))}
                  multiline
                />
              ))}
              <Button mode="contained-tonal" onPress={sendAnswers} disabled={!Object.values(answers).some((a) => a.trim())}>
                Update suggestion
              </Button>
            </Card.Content>
          </Group>
        ) : null}

        {result.warningSigns.length ? (
          <Group label="Go to emergency right away if you notice">
            <Card.Content>
              <Bullets items={result.warningSigns.map(t)} icon="alert-outline" />
            </Card.Content>
          </Group>
        ) : null}

        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {t(result.disclaimer)}
        </Text>
      </SubScreen>
    );
  }

  return (
    <SubScreen
      footer={
        <Button mode="contained" icon="magnify" disabled={symptoms.trim().length < 3} onPress={start}>
          Check symptoms
        </Button>
      }>
      <View style={styles.intro}>
        <Text variant="titleMedium" style={styles.bold}>
          Not sure which doctor to see?
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          Describe how you feel in Bangla or English. We suggest the kind of doctor and how soon to go. We never diagnose.
        </Text>
      </View>

      <TextInput
        mode="outlined"
        label="Your symptoms"
        placeholder="e.g. ৩ দিন ধরে জ্বর আর মাথাব্যথা"
        value={symptoms}
        onChangeText={(v) => setSymptoms(v.slice(0, 1000))}
        multiline
        numberOfLines={5}
        style={styles.input}
      />

      <View>
        <Text variant="labelLarge" style={styles.label}>
          Since when?
        </Text>
        <ChoiceChips options={DURATIONS.map((d) => ({ label: d.label, value: d.days }))} value={duration} onChange={setDuration} />
      </View>

      <View>
        <Text variant="labelLarge" style={styles.label}>
          How bad is it?
        </Text>
        <ChoiceChips options={SEVERITIES} value={severity} onChange={setSeverity} />
      </View>

      <DisclaimerBanner compact />
    </SubScreen>
  );
}

function localEmergency(emergency: NonNullable<TriageResponse['emergency']>): TriageResponse {
  return {
    sessionId: 'local',
    source: 'RULES',
    urgency: 'EMERGENCY',
    emergency,
    needsMoreInfo: false,
    clarifyingQuestions: [],
    specialty: null,
    reason: null,
    warningSigns: [],
    disclaimer: {
      bn: 'এটি সাধারণ তথ্য, ডাক্তারের পরামর্শের বিকল্প নয়।',
      en: "This is general information, not a substitute for a doctor's advice.",
    },
  };
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flex2: { flex: 2 },
  bold: { fontWeight: '700' },
  intro: { gap: spacing.xs },
  input: { minHeight: 120 },
  label: { marginBottom: spacing.sm },
  result: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  specialty: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  questions: { gap: spacing.md },
  footerRow: { flexDirection: 'row', gap: spacing.sm },
});
