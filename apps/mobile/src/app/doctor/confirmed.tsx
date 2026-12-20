import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Divider, List, Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { StatusPill } from '@/components/status-pill';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatDate, formatTime, useAppointments } from '@/lib/appointments-store';
import { doctors } from '@/lib/mock-data';
import { spacing } from '@/theme';

export default function BookingConfirmedScreen() {
  const { colors } = useAppTheme();
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const { appointments } = useAppointments();
  const appointment = appointments.find((a) => a.id === appointmentId);
  const doctor = doctors.find((d) => d.id === appointment?.doctorId);

  const home = () => router.dismissTo('/');

  if (!appointment || !doctor) {
    return (
      <SubScreen>
        <View style={styles.hero}>
          <Icon name="calendar-question" size={44} color={colors.onSurfaceVariant} />
          <Text variant="titleMedium">Booking not found</Text>
          <Button mode="contained" onPress={home}>
            Back to home
          </Button>
        </View>
      </SubScreen>
    );
  }

  const video = appointment.type === 'video';

  return (
    <SubScreen
      footer={
        <View style={styles.actions}>
          <Button mode="contained" onPress={home}>
            Back to home
          </Button>
          <Button mode="text" onPress={() => router.replace({ pathname: '/appointment/[id]', params: { id: appointment.id } })}>
            View appointment
          </Button>
        </View>
      }>
      <View style={styles.hero} accessibilityLiveRegion="polite">
        <View style={[styles.check, { backgroundColor: colors.goodContainer }]}>
          <Icon name="check-circle" size={56} color={colors.good} />
        </View>
        <Text variant="headlineSmall" style={[styles.bold, styles.center]} accessibilityRole="header">
          Appointment booked
        </Text>
        <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>
          {doctor.name} will see {appointment.patientName.split(' ')[0]} on {formatDate(appointment.startsAt)} at{' '}
          {formatTime(appointment.startsAt)}.
        </Text>
        <View style={styles.pillWrap}>
          <StatusPill tone="good" label="Confirmed" />
        </View>
      </View>

      <Group label="Appointment details">
        <List.Item
          title={doctor.name}
          description={doctor.specialty}
          left={() => (
            <Avatar.Text
              size={40}
              label={doctor.initials}
              style={[styles.avatar, { backgroundColor: colors.primaryContainer }]}
              color={colors.onPrimaryContainer}
            />
          )}
        />
        <Divider />
        <Row icon="calendar-blank-outline" title="Date" value={formatDate(appointment.startsAt)} />
        <Row icon="clock-outline" title="Time" value={`${formatTime(appointment.startsAt)} (Bangladesh time)`} />
        <Row
          icon={video ? 'video-outline' : 'hospital-building'}
          title="Type"
          value={video ? 'Video consultation' : `In-person · ${doctor.hospital}`}
        />
        <Row icon="account-outline" title="Patient" value={appointment.patientName} />
        {appointment.reason ? <Row icon="text-box-outline" title="Reason" value={appointment.reason} /> : null}
        <Row icon="cash" title="Fee" value={`৳${appointment.fee} · pay ${video ? 'after the call' : 'at the clinic'}`} />
        <Row icon="pound" title="Booking ID" value={appointment.id.toUpperCase()} />
      </Group>

      <Group label="What happens next">
        <View style={styles.next}>
          <NextStep icon="bell-ring-outline" text="We will remind you 1 day and 30 minutes before." />
          {video ? (
            <NextStep icon="video-outline" text="A Join call button appears on Home 10 minutes before the start." />
          ) : (
            <NextStep icon="map-marker-outline" text={`Arrive 15 minutes early at ${doctor.hospital}.`} />
          )}
          <NextStep icon="file-document-outline" text="Keep recent reports ready. You can share them from Records." />
          <NextStep icon="calendar-refresh" text="Free reschedule or cancel up to 2 hours before." />
        </View>
      </Group>
    </SubScreen>
  );
}

function Row({ icon, title, value }: { icon: React.ComponentProps<typeof Icon>['name']; title: string; value: string }) {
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

function NextStep({ icon, text }: { icon: React.ComponentProps<typeof Icon>['name']; text: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.nextRow}>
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
  hero: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.md },
  check: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  avatar: { marginLeft: spacing.lg },
  next: { padding: spacing.lg, gap: spacing.md },
  nextRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  actions: { gap: spacing.xs },
  pillWrap: { alignItems: 'center' },
});
