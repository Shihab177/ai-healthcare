import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, Dialog, IconButton, Portal, Text, TextInput } from 'react-native-paper';

import { ChoiceChips } from '@/components/choice-chips';
import { EmergencyCard } from '@/components/emergency-card';
import { Icon } from '@/components/icon';
import { ErrorNotice, LoadingState } from '@/components/request-state';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { errorMessage, isNotFound } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import type { AnswerValue, EmergencyGuidance, IntakeAnswers, IntakeForm, IntakeQuestion } from '@/lib/api/types';
import { useLocalize } from '@/lib/localize';
import { useRequest } from '@/lib/use-request';
import { radius, spacing } from '@/theme';

async function loadIntake(appointmentId: string) {
  const [questions, form] = await Promise.all([
    api.intakeQuestions(appointmentId),
    api.intake(appointmentId).catch((err: unknown) => {
      if (isNotFound(err)) return null; // not started yet
      throw err;
    }),
  ]);
  return { ...questions, form };
}

const isAnswered = (v: AnswerValue | undefined) =>
  v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);

export default function IntakeScreen() {
  const { colors } = useAppTheme();
  const { t } = useLocalize();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useRequest(loadIntake, { auto: [id], deps: [id] });
  // local edits / saved state; until then show the loaded draft or the profile pre-fill
  const [draft, setDraft] = useState<IntakeAnswers | null>(null);
  const [savedForm, setSavedForm] = useState<IntakeForm | null>(null);
  const [busy, setBusy] = useState<'save' | 'submit' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [snack, setSnack] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [emergency, setEmergency] = useState<EmergencyGuidance | null>(null);

  if (load.loading) {
    return (
      <SubScreen>
        <LoadingState label="Loading questions…" />
      </SubScreen>
    );
  }
  if (load.error || !load.data) {
    return (
      <SubScreen>
        <ErrorNotice message={load.error ?? 'Could not load the questions'} onRetry={() => load.run(id)} />
      </SubScreen>
    );
  }

  const { questions } = load.data;
  const form = savedForm ?? load.data.form;
  const answers = draft ?? load.data.form?.answers ?? load.data.prefill;
  const submitted = form?.status === 'SUBMITTED';
  const missing = questions.filter((q) => q.required && !isAnswered(answers[q.id]));
  const set = (qid: string, v: AnswerValue | undefined) =>
    setDraft(() => {
      const next = { ...answers };
      if (v === undefined) delete next[qid];
      else next[qid] = v;
      return next;
    });

  const save = async () => {
    setBusy('save');
    setError(null);
    try {
      setSavedForm(await api.saveIntake(id, answers));
      setSnack('Draft saved');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const submit = async () => {
    setConfirmOpen(false);
    setBusy('submit');
    setError(null);
    try {
      const saved = await api.saveIntake(id, answers);
      const res = await api.submitIntake(id);
      setSavedForm({ ...saved, status: 'SUBMITTED', submittedAt: res.submittedAt });
      setEmergency(res.emergency);
      setSnack('Sent to your doctor');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <SubScreen
      snackbar={snack}
      onDismissSnackbar={() => setSnack(null)}
      footer={
        submitted ? null : (
          <View style={styles.footerRow}>
            <Button mode="outlined" onPress={save} loading={busy === 'save'} disabled={!!busy} style={styles.flex}>
              Save draft
            </Button>
            <Button
              mode="contained"
              icon="send"
              onPress={() => setConfirmOpen(true)}
              loading={busy === 'submit'}
              disabled={!!busy || missing.length > 0}
              style={styles.flex}>
              Send to doctor
            </Button>
          </View>
        )
      }>
      {emergency ? <EmergencyCard emergency={emergency} /> : null}

      {submitted ? (
        <View style={[styles.banner, { backgroundColor: colors.goodContainer }]}>
          <Icon name="check-circle" size={22} color={colors.onGood} />
          <Text variant="bodyMedium" style={[styles.flex, { color: colors.onGood }]}>
            Sent to your doctor{form?.submittedAt ? ` on ${new Date(form.submittedAt).toLocaleString('en-GB')}` : ''}. The
            doctor sees a short summary of your answers before the visit.
          </Text>
        </View>
      ) : (
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          Answer a few questions so your doctor is ready for you. We filled in what we know from your profile, so please check
          it. Questions marked * are required.
        </Text>
      )}

      {error ? <ErrorNotice message={error} /> : null}

      {questions.map((q) => (
        <Group key={q.id} label={`${t(q.label)}${q.required ? ' *' : ''}`}>
          <Card.Content style={styles.answer}>
            <AnswerInput question={q} value={answers[q.id]} onChange={(v) => set(q.id, v)} readOnly={submitted} />
          </Card.Content>
        </Group>
      ))}

      {!submitted && missing.length ? (
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          Still needed: {missing.map((q) => t(q.label)).join(', ')}
        </Text>
      ) : null}

      <Portal>
        <Dialog visible={confirmOpen} onDismiss={() => setConfirmOpen(false)}>
          <Dialog.Title>Send to your doctor?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">You cannot change the answers after sending. Your doctor will see them before the visit.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmOpen(false)}>Check again</Button>
            <Button onPress={submit}>Send</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SubScreen>
  );
}

function AnswerInput({
  question,
  value,
  onChange,
  readOnly,
}: {
  question: IntakeQuestion;
  value: AnswerValue | undefined;
  onChange: (v: AnswerValue | undefined) => void;
  readOnly: boolean;
}) {
  const { colors } = useAppTheme();
  const { t } = useLocalize();

  if (readOnly) {
    const text = Array.isArray(value) ? value.join(', ') : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value;
    const option = question.options?.find((o) => o.value === value);
    return (
      <Text variant="bodyLarge" style={isAnswered(value) ? undefined : { color: colors.onSurfaceVariant }}>
        {option ? t(option.label) : isAnswered(value) ? String(text) : 'Not answered'}
      </Text>
    );
  }

  switch (question.type) {
    case 'boolean':
      return (
        <ChoiceChips
          options={[
            { label: 'Yes', value: 'yes' },
            { label: 'No', value: 'no' },
          ]}
          value={value === true ? 'yes' : value === false ? 'no' : undefined}
          onChange={(v) => onChange(v === undefined ? undefined : v === 'yes')}
        />
      );
    case 'choice':
      return (
        <ChoiceChips
          options={(question.options ?? []).map((o) => ({ label: t(o.label), value: o.value }))}
          value={typeof value === 'string' ? value : undefined}
          onChange={onChange}
        />
      );
    case 'number':
      return (
        <TextInput
          mode="outlined"
          dense
          keyboardType="number-pad"
          value={value === undefined ? '' : String(value)}
          onChangeText={(v) => {
            const digits = v.replace(/[^0-9]/g, '').slice(0, 5);
            onChange(digits ? Number(digits) : undefined);
          }}
        />
      );
    case 'multi':
      return <TagInput items={Array.isArray(value) ? value : []} onChange={(next) => onChange(next)} />;
    default:
      return (
        <TextInput
          mode="outlined"
          multiline
          value={typeof value === 'string' ? value : ''}
          onChangeText={(v) => onChange(v.slice(0, 1000))}
        />
      );
  }
}

function TagInput({ items, onChange }: { items: string[]; onChange: (next: string[]) => void }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (v && !items.includes(v)) onChange([...items, v]);
    setDraft('');
  };
  return (
    <View style={styles.tagBox}>
      {items.length ? (
        <View style={styles.tags}>
          {items.map((item) => (
            <Chip key={item} onClose={() => onChange(items.filter((x) => x !== item))} closeIcon="close">
              {item}
            </Chip>
          ))}
        </View>
      ) : null}
      <View style={styles.addRow}>
        <TextInput mode="outlined" dense placeholder="Add" value={draft} onChangeText={setDraft} onSubmitEditing={add} style={styles.flex} />
        <IconButton icon="plus" mode="contained-tonal" onPress={add} accessibilityLabel="Add" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footerRow: { flexDirection: 'row', gap: spacing.sm },
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  answer: { paddingVertical: spacing.sm },
  tagBox: { gap: spacing.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
