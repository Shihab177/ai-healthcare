import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar, Button, Chip, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  appointmentsStore,
  bookingDays,
  dayLabel,
  dhakaDay,
  feeFor,
  formatDate,
  formatTime,
  HOLD_MINUTES,
  partOfDay,
  slotsFor,
  useAppointments,
  type ConsultationType,
  type Slot,
} from '@/lib/appointments-store';
import { doctors, familyMembers, patient } from '@/lib/mock-data';
import { radius, spacing } from '@/theme';

const REASON_MAX = 300;

export default function BookScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ id: string; slot?: string; reschedule?: string }>();
  // reschedule mode: move this existing appointment instead of booking a new one
  const original = params.reschedule ? appointmentsStore.get().appointments.find((a) => a.id === params.reschedule) : undefined;
  const doctor = doctors.find((d) => d.id === params.id);
  const { hold, appointments } = useAppointments();

  const days = useMemo(() => bookingDays(), []);
  const [day, setDay] = useState(() => (params.slot ? dhakaDay(new Date(params.slot.split('@')[1])) : days[0]));
  const [type, setType] = useState<ConsultationType>(original?.type ?? (doctor?.video ? 'video' : 'in_person'));
  const [forWhom, setForWhom] = useState('self');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [snack, setSnack] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  // slots are re-read after any booking (appointments changes)
  const slots = useMemo(
    () => (doctor ? slotsFor(doctor.id, day) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doctor, day, appointments],
  );
  const groups = useMemo(() => {
    const out: { part: string; slots: Slot[] }[] = [];
    for (const s of slots) {
      const part = partOfDay(s.startsAt);
      const g = out.find((x) => x.part === part);
      if (g) g.slots.push(s);
      else out.push({ part, slots: [s] });
    }
    return out;
  }, [slots]);
  const freeCount = (d: string) => (doctor ? slotsFor(doctor.id, d).filter((s) => s.available).length : 0);

  const selectedId = hold?.slotId.startsWith(`${doctor?.id}@`) ? hold.slotId : null;
  const secondsLeft = hold ? Math.max(0, Math.ceil((hold.expiresAt - now) / 1000)) : 0;

  // pre-select a slot tapped on the profile screen
  useEffect(() => {
    if (params.slot) {
      const err = appointmentsStore.holdSlot(params.slot);
      if (err) setError(err);
    }
    // leaving the screen without booking frees the slot for others
    return () => appointmentsStore.releaseHold();
  }, [params.slot]);

  // countdown for the slot hold
  useEffect(() => {
    if (!hold) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [hold]);

  useEffect(() => {
    if (hold && secondsLeft === 0) {
      appointmentsStore.releaseHold();
      setSnack(`Your ${HOLD_MINUTES}-minute hold expired. Pick a time again.`);
    }
  }, [hold, secondsLeft]);

  if (!doctor) {
    return (
      <SubScreen>
        <Text variant="titleMedium">Doctor not found</Text>
        <Button mode="contained" onPress={() => router.back()}>
          Go back
        </Button>
      </SubScreen>
    );
  }

  const pick = (slot: Slot) => {
    setError(null);
    if (slot.id === selectedId) {
      appointmentsStore.releaseHold();
      return;
    }
    const err = appointmentsStore.holdSlot(slot.id);
    if (err) setError(err);
    else setNow(Date.now());
  };

  const confirm = () => {
    if (!selectedId) {
      setError('Pick a time slot first.');
      return;
    }
    if (original) {
      const moved = appointmentsStore.reschedule(original.id, selectedId, type);
      if (typeof moved === 'string') setError(moved);
      else router.back();
      return;
    }
    const member = familyMembers.find((m) => m.id === forWhom);
    const result = appointmentsStore.book({
      doctorId: doctor.id,
      slotId: selectedId,
      type,
      reason,
      patientName: member ? member.name : patient.fullName,
    });
    if (typeof result === 'string') {
      setError(result);
      return;
    }
    router.replace({ pathname: '/doctor/confirmed', params: { appointmentId: result.id } });
  };

  const fee = feeFor(doctor, type);
  const mm = Math.floor(secondsLeft / 60);
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <SubScreen
      snackbar={snack}
      onDismissSnackbar={() => setSnack(null)}
      footer={
        <View style={styles.footerWrap}>
          {selectedId ? (
            <View style={[styles.hold, { backgroundColor: colors.warningContainer }]} accessibilityLiveRegion="polite">
              <Icon name="timer-sand" size={16} color={colors.onWarning} />
              <Text variant="labelMedium" style={{ color: colors.onWarning, flex: 1 }}>
                {formatDate(selectedId.split('@')[1])} · {formatTime(selectedId.split('@')[1])} held for you
              </Text>
              <Text variant="labelLarge" style={[styles.bold, { color: colors.onWarning }]}>
                {mm}:{ss}
              </Text>
            </View>
          ) : null}
          <View style={styles.footer}>
            <View>
              <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
                Total fee
              </Text>
              <Text variant="titleMedium" style={styles.bold}>
                ৳{fee}
              </Text>
            </View>
            <Button mode="contained" icon="check" onPress={confirm} disabled={!selectedId} style={styles.flex}>
              {original ? 'Confirm new time' : 'Confirm booking'}
            </Button>
          </View>
        </View>
      }>
      {original ? <Stack.Screen options={{ title: 'Reschedule' }} /> : null}
      {original ? (
        <View style={[styles.current, { backgroundColor: colors.surfaceVariant }]}>
          <Icon name="calendar-clock" size={18} color={colors.onSurfaceVariant} />
          <Text variant="bodyMedium" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
            Current time: {formatDate(original.startsAt)}, {formatTime(original.startsAt)} for {original.patientName}. Pick a new time below.
          </Text>
        </View>
      ) : null}

      {/* doctor summary */}
      <View style={styles.doctorRow}>
        <Avatar.Text size={48} label={doctor.initials} style={{ backgroundColor: colors.primaryContainer }} color={colors.onPrimaryContainer} />
        <View style={styles.flex}>
          <Text variant="titleMedium" style={styles.bold}>
            {doctor.name}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {doctor.specialty} · {doctor.hospital}
          </Text>
        </View>
      </View>

      <Step n={1} title="Consultation type">
        <SegmentedButtons
          value={type}
          onValueChange={(v) => setType(v as ConsultationType)}
          buttons={[
            {
              value: 'video',
              label: `Video · ৳${feeFor(doctor, 'video')}`,
              icon: 'video-outline',
              disabled: !doctor.video,
            },
            { value: 'in_person', label: `Clinic · ৳${feeFor(doctor, 'in_person')}`, icon: 'hospital-building' },
          ]}
        />
        {!doctor.video ? (
          <HelperText type="info" style={styles.helper}>
            This doctor sees patients in person only.
          </HelperText>
        ) : null}
      </Step>

      <Step n={2} title="Choose a date">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.days}>
          {days.map((d, i) => {
            const label = dayLabel(d, i);
            const free = freeCount(d);
            const active = d === day;
            return (
              <Pressable
                key={d}
                onPress={() => {
                  setDay(d);
                  setError(null);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${label.weekday} ${label.day} ${label.month}, ${free} slots free`}
                style={[
                  styles.day,
                  active
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
                ]}>
                <Text variant="labelSmall" style={{ color: active ? colors.onPrimary : colors.onSurfaceVariant }}>
                  {label.weekday}
                </Text>
                <Text variant="titleLarge" style={[styles.bold, { color: active ? colors.onPrimary : colors.onSurface }]}>
                  {label.day}
                </Text>
                <Text variant="labelSmall" style={{ color: active ? colors.onPrimary : free ? colors.primary : colors.onSurfaceVariant }}>
                  {free ? `${free} free` : 'Full'}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </Step>

      <Step n={3} title="Pick a time" hint="Bangladesh time (GMT+6)">
        {slots.some((s) => s.available) ? (
          groups.map((g) => (
            <View key={g.part} style={styles.group}>
              <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
                {g.part}
              </Text>
              <View style={styles.slots}>
                {g.slots.map((s) => {
                  const active = s.id === selectedId;
                  return (
                    <Chip
                      key={s.id}
                      mode={active ? 'flat' : 'outlined'}
                      selected={active}
                      showSelectedCheck={false}
                      disabled={!s.available}
                      onPress={() => pick(s)}
                      style={[
                        styles.slot,
                        active ? { backgroundColor: colors.primary } : { backgroundColor: colors.surface },
                      ]}
                      textStyle={[
                        styles.slotText,
                        active ? { color: colors.onPrimary } : null,
                        !s.available ? styles.strike : null,
                      ]}
                      accessibilityLabel={`${formatTime(s.startsAt)}${s.available ? '' : ', booked'}`}
                      accessibilityState={{ selected: active, disabled: !s.available }}>
                      {formatTime(s.startsAt)}
                    </Chip>
                  );
                })}
              </View>
            </View>
          ))
        ) : (
          <View style={[styles.empty, { backgroundColor: colors.surfaceVariant }]}>
            <Icon name="calendar-remove-outline" size={28} color={colors.onSurfaceVariant} />
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
              No free times on this day. Try another date.
            </Text>
          </View>
        )}
        {error ? (
          <HelperText type="error" visible style={styles.helper}>
            {error}
          </HelperText>
        ) : (
          <HelperText type="info" style={styles.helper}>
            {`A time you pick is held for ${HOLD_MINUTES} minutes so no one else can book it.`}
          </HelperText>
        )}
      </Step>

      {original ? null : (
        <>
          <Step n={4} title="Who is this for?">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.days}>
              {[{ id: 'self', name: `Myself (${patient.firstName})` }, ...familyMembers.map((m) => ({ id: m.id, name: `${m.name.split(' ')[0]} · ${m.relation}` }))].map(
                (p) => (
                  <Chip
                    key={p.id}
                    mode={forWhom === p.id ? 'flat' : 'outlined'}
                    selected={forWhom === p.id}
                    onPress={() => setForWhom(p.id)}
                    style={forWhom === p.id ? { backgroundColor: colors.primaryContainer } : { backgroundColor: colors.surface }}
                    textStyle={forWhom === p.id ? { color: colors.onPrimaryContainer } : undefined}>
                    {p.name}
                  </Chip>
                ),
              )}
            </ScrollView>
          </Step>

          <Step n={5} title="Reason for visit" hint="Optional">
            <TextInput
              mode="outlined"
              value={reason}
              onChangeText={(t) => setReason(t.slice(0, REASON_MAX))}
              placeholder="e.g. Follow-up for blood pressure, headache for 3 days"
              multiline
              numberOfLines={3}
              style={styles.reason}
              outlineColor={colors.outlineVariant}
            />
            <HelperText type="info" style={[styles.helper, styles.right]}>
              {`${reason.length}/${REASON_MAX} · Only your doctor sees this`}
            </HelperText>
          </Step>

        </>
      )}

      <Group label="Before you confirm">
        <View style={styles.policy}>
          <PolicyRow icon="cash" text="Pay at the clinic or after the video call. Online payment is coming soon." />
          <PolicyRow icon="calendar-refresh" text="Free reschedule or cancel up to 2 hours before the appointment." />
          <PolicyRow icon="bell-ring-outline" text="We will remind you 1 day and 30 minutes before." />
        </View>
      </Group>
    </SubScreen>
  );
}

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.step}>
      <View style={styles.stepHead}>
        <View style={[styles.stepNum, { backgroundColor: colors.primaryContainer }]}>
          <Text variant="labelMedium" style={[styles.bold, { color: colors.onPrimaryContainer }]}>
            {n}
          </Text>
        </View>
        <Text variant="titleMedium" style={[styles.bold, styles.flex]} accessibilityRole="header">
          {title}
        </Text>
        {hint ? (
          <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
            {hint}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function PolicyRow({ icon, text }: { icon: React.ComponentProps<typeof Icon>['name']; text: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.policyRow}>
      <Icon name={icon} size={18} color={colors.primary} />
      <Text variant="bodySmall" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '600' },
  doctorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  step: { gap: spacing.md },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepNum: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  helper: { paddingHorizontal: 0, marginTop: -spacing.sm },
  right: { textAlign: 'right' },
  bleed: { marginHorizontal: -spacing.lg },
  days: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  day: {
    width: 64,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 2,
  },
  group: { gap: spacing.sm },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: { minWidth: 96 },
  slotText: { textAlign: 'center', flex: 1 },
  strike: { textDecorationLine: 'line-through' },
  empty: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg, borderRadius: radius.md },
  reason: { minHeight: 88 },
  policy: { padding: spacing.lg, gap: spacing.md },
  policyRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  footerWrap: { gap: spacing.sm },
  current: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, alignItems: 'flex-start' },
  hold: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
});
