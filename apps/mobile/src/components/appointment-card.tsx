import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { nextAppointment } from '@/lib/mock-data';
import { radius, spacing } from '@/theme';

/** Highlighted "next appointment" card on the patient home. */
export function AppointmentCard({ appointment }: { appointment: typeof nextAppointment }) {
  const { colors } = useAppTheme();
  const { doctor } = appointment;

  return (
    <View style={[styles.card, { backgroundColor: colors.primary }]}>
      <View style={styles.top}>
        <Avatar.Text
          size={44}
          label={doctor.initials}
          style={{ backgroundColor: colors.onPrimary }}
          color={colors.primary}
        />
        <View style={styles.flex}>
          <Text variant="titleMedium" style={[styles.bold, { color: colors.onPrimary }]}>
            {doctor.name}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onPrimary, opacity: 0.85 }}>
            {doctor.specialty} · {appointment.reason}
          </Text>
        </View>
      </View>

      <View style={[styles.when, { backgroundColor: 'rgba(255,255,255,0.16)' }]}>
        <Row icon="calendar-blank-outline" text={appointment.date} color={colors.onPrimary} />
        <Row icon="clock-outline" text={appointment.time} color={colors.onPrimary} />
        <Row icon="video-outline" text="Video" color={colors.onPrimary} />
      </View>

      <View style={styles.actions}>
        <Button
          mode="contained"
          buttonColor={colors.onPrimary}
          textColor={colors.primary}
          icon="video"
          style={styles.flex}>
          Join call
        </Button>
        <Button mode="outlined" textColor={colors.onPrimary} style={[styles.flex, { borderColor: colors.onPrimary }]}>
          Reschedule
        </Button>
      </View>
    </View>
  );
}

function Row({ icon, text, color }: { icon: React.ComponentProps<typeof Icon>['name']; text: string; color: string }) {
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
  when: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
