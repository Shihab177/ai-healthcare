import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { ErrorNotice, LoadingState } from '@/components/request-state';
import { StatusPill } from '@/components/status-pill';
import { SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { errorMessage, isNotFound } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import type { Localized, MyReview } from '@/lib/api/types';
import { useAppointments } from '@/lib/appointments-store';
import { useLocalize } from '@/lib/localize';
import { doctors } from '@/lib/mock-data';
import { useRequest } from '@/lib/use-request';
import { radius, spacing } from '@/theme';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

async function loadMyReview(appointmentId: string) {
  try {
    return await api.myReview(appointmentId);
  } catch (err) {
    if (isNotFound(err)) return null; // not reviewed yet
    throw err;
  }
}

/** Review after a completed visit (readme §4.15). Only completed visits can be reviewed. */
export default function ReviewScreen() {
  const { colors } = useAppTheme();
  const { t } = useLocalize();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { appointments } = useAppointments();
  const appointment = appointments.find((a) => a.id === id);
  const doctor = doctors.find((d) => d.id === appointment?.doctorId);
  const existing = useRequest(loadMyReview, { auto: [id], deps: [id] });
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ review: MyReview; message: Localized } | null>(null);

  const review = sent?.review ?? existing.data;

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      setSent(await api.createReview({ appointmentId: id, rating, comment: comment.trim() || undefined }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (existing.loading) {
    return (
      <SubScreen>
        <LoadingState label="Loading…" />
      </SubScreen>
    );
  }

  if (review) {
    return (
      <SubScreen>
        <View style={[styles.done, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
          <Stars value={review.rating} />
          {review.status === 'PUBLISHED' ? (
            <StatusPill tone="good" label="Published" />
          ) : review.status === 'PENDING' ? (
            <StatusPill tone="warning" label="Waiting for a check" icon="clock-outline" />
          ) : (
            <StatusPill tone="neutral" label="Not shown" icon="eye-off-outline" />
          )}
          {review.comment ? <Text variant="bodyLarge">“{review.comment}”</Text> : null}
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {sent
              ? t(sent.message)
              : review.status === 'PENDING'
                ? 'Your review will be published after a check.'
                : 'Thank you for your review.'}
          </Text>
        </View>
      </SubScreen>
    );
  }

  return (
    <SubScreen
      footer={
        <Button mode="contained" icon="send" disabled={rating === 0 || sending} loading={sending} onPress={send}>
          Submit review
        </Button>
      }>
      <View style={styles.head}>
        <Text variant="titleLarge" style={styles.bold}>
          How was your visit{doctor ? ` with ${doctor.name}` : ''}?
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          Your review helps other patients. Your name is not shown with it.
        </Text>
      </View>

      <View style={styles.starsBlock}>
        <Stars value={rating} onChange={setRating} />
        <Text variant="titleMedium" style={{ color: colors.primary, minHeight: 24 }}>
          {LABELS[rating]}
        </Text>
      </View>

      <View>
        <TextInput
          mode="outlined"
          label="Tell us more (optional)"
          placeholder="What went well? What could be better?"
          value={comment}
          onChangeText={(v) => setComment(v.slice(0, 1000))}
          multiline
          numberOfLines={5}
        />
        <Text variant="bodySmall" style={[styles.counter, { color: colors.onSurfaceVariant }]}>
          {comment.length}/1000
        </Text>
      </View>

      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        Please do not include phone numbers or other personal details. Reviews with offensive content are not published.
      </Text>

      {error ? <ErrorNotice message={error} /> : null}
    </SubScreen>
  );
}

function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.stars} accessibilityRole={onChange ? 'adjustable' : 'image'} accessibilityLabel={`${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          disabled={!onChange}
          onPress={() => onChange?.(n)}
          accessibilityRole="button"
          accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
          hitSlop={6}>
          <Icon name={n <= value ? 'star' : 'star-outline'} size={onChange ? 40 : 28} color={n <= value ? colors.warning : colors.outline} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  head: { gap: spacing.xs },
  starsBlock: { alignItems: 'center', gap: spacing.sm },
  stars: { flexDirection: 'row', gap: spacing.sm },
  counter: { textAlign: 'right', marginTop: spacing.xs },
  done: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
});
