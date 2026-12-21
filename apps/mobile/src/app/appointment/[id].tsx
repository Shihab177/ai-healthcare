import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Avatar, Button, Dialog, Divider, List, Portal, RadioButton, Text, TextInput } from 'react-native-paper';

import { JOIN_OPENS_MIN } from '@/components/appointment-card';
import { Icon, type IconName } from '@/components/icon';
import { StatusPill, type Tone } from '@/components/status-pill';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  appointmentsStore,
  canChange,
  CHANGE_CUTOFF_HOURS,
  formatDate,
  formatTime,
  relativeDay,
  useAppointments,
  type Appointment,
} from '@/lib/appointments-store';
import { doctors } from '@/lib/mock-data';
import { radius, spacing } from '@/theme';

const CANCEL_REASONS = ['I feel better now', 'The time no longer works', 'I booked the wrong doctor', 'I found care elsewhere', 'Other'];
const VISIT_MIN = 30;

export default function AppointmentDetailsScreen() {
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { appointments } = useAppointments();
  const appointment = appointments.find((a) => a.id === id);
  const doctor = doctors.find((d) => d.id === appointment?.doctorId);
  const now = useNow();

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState('');
  const [snack, setSnack] = useState<string | null>(null);

  if (!appointment || !doctor) {
    return (
      <SubScreen>
        <View style={styles.missing}>
          <Icon name="calendar-question" size={44} color={colors.onSurfaceVariant} />
          <Text variant="titleMedium">Appointment not found</Text>
          <Button mode="contained" onPress={() => router.dismissTo('/')}>
            Back to home
          </Button>
        </View>
      </SubScreen>
    );
  }

  const video = appointment.type === 'video';
  const start = new Date(appointment.startsAt).getTime();
  const phase = phaseOf(appointment, now);
  const changeable = canChange(appointment, now);
  const joinOpensAt = start - JOIN_OPENS_MIN * 60_000;
  const canJoin = video && phase !== 'cancelled' && now >= joinOpensAt && now < start + VISIT_MIN * 60_000;
  const status = statusView[phase];

  const doCancel = () => {
    const err = appointmentsStore.cancel(appointment.id, cancelReason);
    setCancelOpen(false);
    setSnack(err ?? 'Appointment cancelled. The slot is free for others now.');
  };

  const saveNote = () => {
    appointmentsStore.updateReason(appointment.id, note);
    setNoteOpen(false);
    setSnack('Note saved for your doctor');
  };

  return (
    <SubScreen
      snackbar={snack}
      onDismissSnackbar={() => setSnack(null)}
      footer={
        phase === 'cancelled' || phase === 'completed' ? (
          <Button
            mode="contained"
            icon="calendar-plus"
            onPress={() => router.push({ pathname: '/doctor/book', params: { id: doctor.id } })}>
            Book again
          </Button>
        ) : video ? (
          <Button mode="contained" icon={canJoin ? 'video' : 'clock-time-four-outline'} disabled={!canJoin}>
            {canJoin ? 'Join call' : `Join opens at ${formatTime(new Date(joinOpensAt).toISOString())}`}
          </Button>
        ) : (
          <Button mode="contained" icon="map-marker-outline" onPress={() => setSnack(`${doctor.hospital}: maps open in the full app`)}>
            Get directions
          </Button>
        )
      }>
      {/* status */}
      <View style={[styles.statusCard, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
        <StatusPill tone={status.tone} label={status.label} icon={status.icon} />
        <Text variant="headlineSmall" style={styles.bold} accessibilityRole="header">
          {relativeDay(appointment.startsAt)}, {formatTime(appointment.startsAt)}
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {phase === 'upcoming'
            ? `Starts in ${countdown(start - now)}`
            : phase === 'soon'
              ? `Starts in ${countdown(start - now)}. Get ready.`
              : phase === 'now'
                ? 'Happening now'
                : phase === 'completed'
                  ? 'This consultation has ended.'
                  : `Cancelled: ${appointment.cancelReason ?? 'no reason given'}`}
        </Text>
        {appointment.rescheduledFrom && phase !== 'cancelled' ? (
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            Moved from {formatDate(appointment.rescheduledFrom)}, {formatTime(appointment.rescheduledFrom)}
          </Text>
        ) : null}
      </View>

      {/* doctor */}
      <Pressable
        onPress={() => router.push({ pathname: '/doctor/[id]', params: { id: doctor.id } })}
        accessibilityRole="button"
        accessibilityLabel={`${doctor.name}, ${doctor.specialty}. Open profile`}
        style={({ pressed }) => [
          styles.doctor,
          { backgroundColor: colors.surface, borderColor: colors.outlineVariant, opacity: pressed ? 0.7 : 1 },
        ]}>
        <Avatar.Text size={48} label={doctor.initials} style={{ backgroundColor: colors.primaryContainer }} color={colors.onPrimaryContainer} />
        <View style={styles.flex}>
          <Text variant="titleMedium" style={styles.bold}>
            {doctor.name}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {doctor.specialty} · {doctor.qualifications[0]}
          </Text>
        </View>
        <Icon name="chevron-right" size={22} color={colors.onSurfaceVariant} />
      </Pressable>

      <Group label="Details">
        <Row icon="calendar-blank-outline" title="Date" value={formatDate(appointment.startsAt)} />
        <Row icon="clock-outline" title="Time" value={`${formatTime(appointment.startsAt)} – ${formatTime(new Date(start + VISIT_MIN * 60_000).toISOString())} (Bangladesh time)`} />
        <Row
          icon={video ? 'video-outline' : 'hospital-building'}
          title="Type"
          value={video ? 'Video consultation' : `In-person · ${doctor.hospital}`}
        />
        <Row icon="account-outline" title="Patient" value={appointment.patientName} />
        <Row icon="cash" title="Fee" value={`৳${appointment.fee} · pay ${video ? 'after the call' : 'at the clinic'}`} />
        <Row icon="pound" title="Booking ID" value={appointment.id.toUpperCase()} />
      </Group>

      <Group label="Note for your doctor">
        <List.Item
          title={appointment.reason || 'No note yet'}
          titleNumberOfLines={4}
          titleStyle={appointment.reason ? undefined : { color: colors.onSurfaceVariant }}
          description="Symptoms, questions or medicines you take. Only your doctor sees this."
          descriptionNumberOfLines={2}
          left={(p) => <List.Icon {...p} icon="note-text-outline" color={colors.primary} />}
          right={
            phase === 'cancelled' || phase === 'completed'
              ? undefined
              : () => (
                  <Button
                    compact
                    onPress={() => {
                      setNote(appointment.reason);
                      setNoteOpen(true);
                    }}>
                    {appointment.reason ? 'Edit' : 'Add'}
                  </Button>
                )
          }
        />
        {phase !== 'cancelled' && phase !== 'completed' ? <Divider /> : null}
        {phase !== 'cancelled' && phase !== 'completed' ? (
          <List.Item
            title="Pre-visit questions"
            description="Answer a few questions so your doctor is ready for you"
            left={(p) => <List.Icon {...p} icon="clipboard-text-outline" color={colors.primary} />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => router.push({ pathname: '/appointment/intake', params: { id: appointment.id } })}
          />
        ) : null}
        {phase !== 'cancelled' && phase !== 'completed' ? <Divider /> : null}
        {phase !== 'cancelled' && phase !== 'completed' ? (
            <List.Item
              title="Share reports"
              description="Pick reports from Records for the doctor to review"
              left={(p) => <List.Icon {...p} icon="file-document-multiple-outline" color={colors.primary} />}
              right={(p) => <List.Icon {...p} icon="chevron-right" />}
              onPress={() => router.navigate('/records')}
            />
        ) : null}
      </Group>

      {phase === 'completed' ? (
        <Group label="After your visit">
          <List.Item
            title="Visit summary"
            description="Your doctor's advice and medicines in simple words"
            left={(p) => <List.Icon {...p} icon="file-document-outline" color={colors.primary} />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => router.push({ pathname: '/appointment/summary', params: { id: appointment.id } })}
          />
          <Divider />
          <List.Item
            title="Rate your visit"
            description="Help other patients choose"
            left={(p) => <List.Icon {...p} icon="star-outline" color={colors.primary} />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => router.push({ pathname: '/appointment/review', params: { id: appointment.id } })}
          />
        </Group>
      ) : null}

      {video && phase !== 'cancelled' && phase !== 'completed' ? (
        <Group label="Before the video call">
          <View style={styles.tips}>
            <Tip icon="wifi" text="Use a stable internet connection, Wi-Fi if possible." />
            <Tip icon="volume-high" text="Sit in a quiet, well-lit place and allow camera and microphone access." />
            <Tip icon="pill" text="Keep your current medicines and recent reports close by." />
          </View>
        </Group>
      ) : null}

      {phase !== 'cancelled' && phase !== 'completed' ? (
        <View style={styles.manage}>
          <View style={styles.manageRow}>
            <Button
              mode="outlined"
              icon="calendar-refresh"
              disabled={!changeable}
              style={styles.flex}
              onPress={() =>
                router.push({ pathname: '/doctor/book', params: { id: doctor.id, reschedule: appointment.id } })
              }>
              Reschedule
            </Button>
            <Button
              mode="outlined"
              icon="close-circle-outline"
              disabled={!changeable}
              textColor={colors.error}
              style={[styles.flex, changeable && { borderColor: colors.error }]}
              onPress={() => setCancelOpen(true)}>
              Cancel
            </Button>
          </View>
          <Text variant="bodySmall" style={[styles.center, { color: colors.onSurfaceVariant }]}>
            {changeable
              ? `Free to reschedule or cancel until ${formatTime(new Date(start - CHANGE_CUTOFF_HOURS * 3_600_000).toISOString())}, ${relativeDay(new Date(start - CHANGE_CUTOFF_HOURS * 3_600_000).toISOString()).replace(/^(Today|Tomorrow)$/, (d) => d.toLowerCase())}.`
              : `Changes close ${CHANGE_CUTOFF_HOURS} hours before the start. For help, contact support from Profile.`}
          </Text>
        </View>
      ) : null}

      <Portal>
        <Dialog visible={cancelOpen} onDismiss={() => setCancelOpen(false)}>
          <Dialog.Icon icon="calendar-remove-outline" color={colors.error} />
          <Dialog.Title style={styles.center}>Cancel this appointment?</Dialog.Title>
          <Dialog.Content style={styles.dialogBody}>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {doctor.name}, {formatDate(appointment.startsAt)} at {formatTime(appointment.startsAt)}. No fee is charged.
            </Text>
            <Text variant="labelLarge">Why are you cancelling?</Text>
            <RadioButton.Group value={cancelReason} onValueChange={setCancelReason}>
              {CANCEL_REASONS.map((r) => (
                <RadioButton.Item key={r} label={r} value={r} style={styles.radio} labelVariant="bodyMedium" />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCancelOpen(false)}>Keep it</Button>
            <Button textColor={colors.error} onPress={doCancel}>
              Cancel appointment
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={noteOpen} onDismiss={() => setNoteOpen(false)}>
          <Dialog.Title>Note for your doctor</Dialog.Title>
          <Dialog.Content>
            <TextInput
              mode="outlined"
              value={note}
              onChangeText={(t) => setNote(t.slice(0, 300))}
              placeholder="e.g. Headache for 3 days, BP 140/90 this morning"
              multiline
              numberOfLines={4}
              autoFocus
            />
            <Text variant="bodySmall" style={[styles.counter, { color: colors.onSurfaceVariant }]}>
              {note.length}/300
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setNoteOpen(false)}>Cancel</Button>
            <Button onPress={saveNote}>Save</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SubScreen>
  );
}

type Phase = 'upcoming' | 'soon' | 'now' | 'completed' | 'cancelled';

function phaseOf(a: Appointment, now: number): Phase {
  if (a.status === 'cancelled') return 'cancelled';
  const start = new Date(a.startsAt).getTime();
  if (a.status === 'completed' || now >= start + VISIT_MIN * 60_000) return 'completed';
  if (now >= start) return 'now';
  if (start - now <= 60 * 60_000) return 'soon';
  return 'upcoming';
}

const statusView: Record<Phase, { tone: Tone; label: string; icon: IconName }> = {
  upcoming: { tone: 'good', label: 'Confirmed', icon: 'check-circle' },
  soon: { tone: 'warning', label: 'Starting soon', icon: 'clock-alert-outline' },
  now: { tone: 'good', label: 'In progress', icon: 'record-circle-outline' },
  completed: { tone: 'neutral', label: 'Completed', icon: 'check-all' },
  cancelled: { tone: 'critical', label: 'Cancelled', icon: 'close-circle' },
};

/** "2 days 3 h", "3 h 20 min" or "12 min" */
function countdown(ms: number) {
  const min = Math.max(1, Math.round(ms / 60_000));
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (d) return `${d} ${d === 1 ? 'day' : 'days'}${h ? ` ${h} h` : ''}`;
  if (h) return `${h} h${m ? ` ${m} min` : ''}`;
  return `${m} min`;
}

/** re-render every 30 s for the countdown and the Join button */
function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function Row({ icon, title, value }: { icon: IconName; title: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <List.Item
      title={title}
      description={value}
      descriptionNumberOfLines={3}
      titleStyle={{ color: colors.onSurfaceVariant, fontSize: 13 }}
      descriptionStyle={{ color: colors.onSurface, fontSize: 15 }}
      left={(p) => <List.Icon {...p} icon={icon} color={colors.primary} />}
    />
  );
}

function Tip({ icon, text }: { icon: IconName; text: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.tip}>
      <Icon name={icon} size={18} color={colors.primary} />
      <Text variant="bodyMedium" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  center: { textAlign: 'center' },
  missing: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  statusCard: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  doctor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  tips: { padding: spacing.lg, gap: spacing.md },
  tip: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  manage: { gap: spacing.sm },
  manageRow: { flexDirection: 'row', gap: spacing.sm },
  dialogBody: { gap: spacing.sm },
  radio: { paddingHorizontal: 0, paddingVertical: 2 },
  counter: { textAlign: 'right', marginTop: spacing.xs },
});
