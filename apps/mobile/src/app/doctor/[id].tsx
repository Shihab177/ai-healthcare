import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Avatar, Button, Chip, Dialog, Divider, List, Portal, Text } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { StatusPill } from '@/components/status-pill';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { bookingDays, feeFor, formatDate, formatTime, slotsFor, useAppointments } from '@/lib/appointments-store';
import { doctors } from '@/lib/mock-data';
import { radius, spacing } from '@/theme';

export default function DoctorProfileScreen() {
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const doctor = doctors.find((d) => d.id === id);
  const [verifiedOpen, setVerifiedOpen] = useState(false);
  // re-read slots after a booking so a just-booked time disappears
  const { appointments } = useAppointments();

  const nextSlots = useMemo(() => {
    if (!doctor) return [];
    return bookingDays()
      .flatMap((day) => slotsFor(doctor.id, day))
      .filter((s) => s.available)
      .slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor, appointments]);

  if (!doctor) {
    return (
      <SubScreen>
        <View style={styles.missing}>
          <Icon name="account-question-outline" size={44} color={colors.onSurfaceVariant} />
          <Text variant="titleMedium">Doctor not found</Text>
          <Button mode="contained" onPress={() => router.back()}>
            Go back
          </Button>
        </View>
      </SubScreen>
    );
  }

  const book = (slotId?: string) =>
    router.push({ pathname: '/doctor/book', params: slotId ? { id: doctor.id, slot: slotId } : { id: doctor.id } });

  return (
    <SubScreen
      footer={
        <View style={styles.footer}>
          <View>
            <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
              Consultation fee
            </Text>
            <Text variant="titleMedium" style={styles.bold}>
              {doctor.video && doctor.videoFee ? `৳${doctor.videoFee} – ৳${doctor.fee}` : `৳${doctor.fee}`}
            </Text>
          </View>
          <Button mode="contained" icon="calendar-plus" onPress={() => book()} style={styles.flex}>
            Book appointment
          </Button>
        </View>
      }>
      <Stack.Screen options={{ title: doctor.name }} />

      {/* header */}
      <View style={styles.hero}>
        <Avatar.Text
          size={84}
          label={doctor.initials}
          style={{ backgroundColor: colors.primaryContainer }}
          color={colors.onPrimaryContainer}
        />
        <View style={styles.heroText}>
          <Text variant="headlineSmall" style={styles.bold} accessibilityRole="header">
            {doctor.name}
          </Text>
          <Text variant="titleSmall" style={{ color: colors.primary }}>
            {doctor.specialty}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
            {doctor.qualifications.join(' · ')}
          </Text>
        </View>
        <Pressable
          onPress={() => setVerifiedOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Verified doctor. What does this mean?"
          hitSlop={8}>
          <StatusPill tone="good" icon="check-decagram" label={`BMDC verified · ${doctor.bmdc}`} />
        </Pressable>
      </View>

      {/* stats */}
      <View style={[styles.stats, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
        <Stat icon="star" value={String(doctor.rating)} label={`${doctor.reviews} reviews`} />
        <View style={[styles.statDivider, { backgroundColor: colors.outlineVariant }]} />
        <Stat icon="briefcase-outline" value={`${doctor.experienceYears} yrs`} label="Experience" />
        <View style={[styles.statDivider, { backgroundColor: colors.outlineVariant }]} />
        <Stat
          icon={doctor.video ? 'video-outline' : 'hospital-building'}
          value={doctor.video ? 'Yes' : 'No'}
          label="Video calls"
        />
      </View>

      <Section title="About">
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {doctor.about}
        </Text>
      </Section>

      <Section title="Next available">
        {nextSlots.length ? (
          <View style={styles.wrap}>
            {nextSlots.map((s) => (
              <Chip
                key={s.id}
                icon="clock-outline"
                mode="outlined"
                onPress={() => book(s.id)}
                style={{ backgroundColor: colors.surface }}
                accessibilityLabel={`Book ${formatDate(s.startsAt)} at ${formatTime(s.startsAt)}`}>
                {`${formatDate(s.startsAt).replace(/ \d{4}$/, '')} · ${formatTime(s.startsAt)}`}
              </Chip>
            ))}
          </View>
        ) : (
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            No free slots this week.
          </Text>
        )}
      </Section>

      <Group label="Consultation types">
        {doctor.video ? (
          <List.Item
            title="Video consultation"
            description="From home, via secure video call"
            left={(p) => <List.Icon {...p} icon="video-outline" color={colors.primary} />}
            right={() => <Fee amount={feeFor(doctor, 'video')} />}
          />
        ) : null}
        {doctor.video ? <Divider /> : null}
        <List.Item
          title="In-person visit"
          description={doctor.hospital}
          descriptionNumberOfLines={2}
          left={(p) => <List.Icon {...p} icon="hospital-building" color={colors.primary} />}
          right={() => <Fee amount={feeFor(doctor, 'in_person')} />}
        />
      </Group>

      <Section title="Services">
        <View style={styles.wrap}>
          {doctor.services.map((s) => (
            <Chip key={s} compact style={{ backgroundColor: colors.secondaryContainer }} textStyle={{ color: colors.onSecondaryContainer }}>
              {s}
            </Chip>
          ))}
        </View>
      </Section>

      <Group label="Details">
        <List.Item
          title="Languages"
          description={doctor.languages.join(', ')}
          left={(p) => <List.Icon {...p} icon="translate" color={colors.primary} />}
        />
        <Divider />
        <List.Item
          title="Chamber"
          description={doctor.hospital}
          left={(p) => <List.Icon {...p} icon="map-marker-outline" color={colors.primary} />}
        />
      </Group>

      <Text variant="bodySmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
        Reviews come only from patients who completed a consultation with this doctor.
      </Text>

      <Portal>
        <Dialog visible={verifiedOpen} onDismiss={() => setVerifiedOpen(false)}>
          <Dialog.Icon icon="check-decagram" color={colors.good} />
          <Dialog.Title style={styles.center}>Verified doctor</Dialog.Title>
          <Dialog.Content style={styles.dialogBody}>
            <Text variant="bodyMedium">
              We checked this doctor&apos;s registration ({doctor.bmdc}) with the Bangladesh Medical & Dental Council
              (BMDC), plus their degree certificates and chamber details.
            </Text>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              Verification is renewed every year. It confirms identity and licence, not the outcome of any treatment.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setVerifiedOpen(false)}>Got it</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SubScreen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="titleMedium" style={styles.bold} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Stat({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.stat}>
      <View style={styles.statValue}>
        <Icon name={icon} size={16} color={icon === 'star' ? colors.warning : colors.primary} />
        <Text variant="titleMedium" style={styles.bold}>
          {value}
        </Text>
      </View>
      <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
        {label}
      </Text>
    </View>
  );
}

function Fee({ amount }: { amount: number }) {
  return (
    <Text variant="titleSmall" style={[styles.bold, styles.fee]}>
      ৳{amount}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '600' },
  center: { textAlign: 'center' },
  missing: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  hero: { alignItems: 'center', gap: spacing.md },
  heroText: { alignItems: 'center', gap: spacing.xxs },
  stats: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
  },
  stat: { flex: 1, alignItems: 'center', gap: spacing.xxs },
  statValue: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  statDivider: { width: StyleSheet.hairlineWidth, marginVertical: spacing.xs },
  section: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fee: { alignSelf: 'center' },
  note: { marginTop: -spacing.sm },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  dialogBody: { gap: spacing.md },
});
