import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Avatar, Button, Text } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatTime, relativeDay, type Appointment } from '@/lib/appointments-store';
import { doctors, patient } from '@/lib/mock-data';
import { radius, spacing } from '@/theme';

/** the Join button opens this many minutes before a video consultation */
export const JOIN_OPENS_MIN = 10;

/** Highlighted "next appointment" card on the patient home. */
export function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const { colors } = useAppTheme();
  const doctor = doctors.find((d) => d.id === appointment.doctorId);
  const now = useNow();
  if (!doctor) return null;

  const video = appointment.type === 'video';
  const start = new Date(appointment.startsAt).getTime();
  const joinOpensAt = start - JOIN_OPENS_MIN * 60_000;
  const canJoin = video && now >= joinOpensAt;
  const forSomeoneElse = appointment.patientName !== patient.fullName;
  const subtitle = [doctor.specialty, forSomeoneElse ? `for ${appointment.patientName.split(' ')[0]}` : appointment.reason]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={[styles.card, { backgroundColor: colors.primary }]}>
      <View style={styles.top}>
        <Avatar.Text size={44} label={doctor.initials} style={{ backgroundColor: colors.onPrimary }} color={colors.primary} />
        <View style={styles.flex}>
          <Text variant="titleMedium" style={[styles.bold, { color: colors.onPrimary }]}>
            {doctor.name}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onPrimary, opacity: 0.85 }} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </View>

      <View style={[styles.when, { backgroundColor: 'rgba(255,255,255,0.16)' }]}>
        <Row icon="calendar-blank-outline" text={relativeDay(appointment.startsAt)} color={colors.onPrimary} />
        <Row icon="clock-outline" text={formatTime(appointment.startsAt)} color={colors.onPrimary} />
        <Row icon={video ? 'video-outline' : 'hospital-building'} text={video ? 'Video' : 'Clinic'} color={colors.onPrimary} />
      </View>

      <View style={styles.actions}>
        {canJoin ? (
          <Button mode="contained" buttonColor={colors.onPrimary} textColor={colors.primary} icon="video" style={styles.flex}>
            Join call
          </Button>
        ) : video ? (
          <View
            style={[styles.locked, { backgroundColor: 'rgba(255,255,255,0.16)' }]}
            accessible
            accessibilityLabel={`Join call opens at ${formatTime(new Date(joinOpensAt).toISOString())}`}>
            <Icon name="clock-time-four-outline" size={16} color={colors.onPrimary} />
            <Text variant="labelLarge" style={{ color: colors.onPrimary }}>
              Join at {formatTime(new Date(joinOpensAt).toISOString())}
            </Text>
          </View>
        ) : null}
        <Button
          mode="outlined"
          textColor={colors.onPrimary}
          style={[styles.flex, { borderColor: colors.onPrimary }]}
          onPress={() => router.push({ pathname: '/appointment/[id]', params: { id: appointment.id } })}>
          Details
        </Button>
      </View>
      {!video ? (
        <Text variant="labelSmall" style={[styles.caption, { color: colors.onPrimary }]} numberOfLines={1}>
          {doctor.hospital} · arrive 15 minutes early
        </Text>
      ) : null}
    </View>
  );
}

/** Small row for the other upcoming appointments under the main card. */
export function UpcomingRow({ appointment }: { appointment: Appointment }) {
  const { colors } = useAppTheme();
  const doctor = doctors.find((d) => d.id === appointment.doctorId);
  if (!doctor) return null;
  const video = appointment.type === 'video';

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/appointment/[id]', params: { id: appointment.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${doctor.name}, ${relativeDay(appointment.startsAt)} at ${formatTime(appointment.startsAt)}. Open details`}
      style={({ pressed }) => [
        styles.row2,
        { backgroundColor: colors.surface, borderColor: colors.outlineVariant, opacity: pressed ? 0.7 : 1 },
      ]}>
      <View style={[styles.dateBox, { backgroundColor: colors.primaryContainer }]}>
        <Icon name={video ? 'video-outline' : 'hospital-building'} size={18} color={colors.onPrimaryContainer} />
      </View>
      <View style={styles.flex}>
        <Text variant="titleSmall" style={styles.bold} numberOfLines={1}>
          {doctor.name}
        </Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }} numberOfLines={1}>
          {relativeDay(appointment.startsAt)} · {formatTime(appointment.startsAt)}
          {appointment.patientName !== patient.fullName ? ` · for ${appointment.patientName.split(' ')[0]}` : ''}
        </Text>
      </View>
      <Text variant="labelMedium" style={{ color: colors.primary }}>
        {video ? 'Video' : 'Clinic'}
      </Text>
      <Icon name="chevron-right" size={20} color={colors.onSurfaceVariant} />
    </Pressable>
  );
}

/** Empty state when nothing is booked. */
export function NoAppointmentCard() {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
      <Icon name="calendar-blank-outline" size={32} color={colors.primary} />
      <View style={styles.flex}>
        <Text variant="titleSmall" style={styles.bold}>
          No upcoming appointments
        </Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          Book a verified doctor for a video call or a clinic visit.
        </Text>
      </View>
      <Button mode="contained" compact onPress={() => router.navigate('/doctors')}>
        Book
      </Button>
    </View>
  );
}

/** re-render every 30 s so the Join button opens on time */
function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function Row({ icon, text, color }: { icon: IconName; text: string; color: string }) {
  return (
    <View style={styles.row}>
      <Icon name={icon} size={16} color={color} />
      <Text variant="labelLarge" style={{ color }}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  bold: { fontWeight: '600' },
  locked: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.pill,
    minHeight: 40,
  },
  when: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  caption: { opacity: 0.85, textAlign: 'center', marginTop: -spacing.xs },
  row2: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  dateBox: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
});
