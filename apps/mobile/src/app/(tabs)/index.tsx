import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Avatar, Badge, Card, Divider, IconButton, List, Text } from 'react-native-paper';

import { AppointmentCard, NoAppointmentCard, UpcomingRow } from '@/components/appointment-card';
import { MedicationRow } from '@/components/medication-row';
import { MetricTile } from '@/components/metric-tile';
import { QuickAction } from '@/components/quick-action';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, useCurrentUser } from '@/lib/auth-store';
import { upcomingAppointments, useAppointments } from '@/lib/appointments-store';
import { formatReading, formatWhen, METRICS, readingsOf, readingStatus } from '@/lib/health';
import { useUnreadCount } from '@/lib/notifications-store';
import { useSettings } from '@/lib/settings-store';
import { spacing } from '@/theme';
import { useThemeMode } from '@/theme/theme-mode';

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const { scheme, toggle } = useThemeMode();
  const user = useCurrentUser();
  const meds = user.medications;
  const { sugarUnit } = useSettings();
  const taken = meds.filter((m) => m.taken).length;
  const { appointments } = useAppointments();
  const [next, ...later] = upcomingAppointments(appointments);
  const unread = useUnreadCount();

  return (
    <Screen>
      {/* greeting */}
      <View style={styles.greeting}>
        <Avatar.Text size={44} label={user.initials} style={{ backgroundColor: colors.primaryContainer }} color={colors.onPrimaryContainer} />
        <View style={styles.flex}>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            Good evening,
          </Text>
          <Text variant="titleLarge" style={styles.bold}>
            {user.firstName}
          </Text>
        </View>
        <IconButton
          icon={scheme === 'dark' ? 'white-balance-sunny' : 'weather-night'}
          mode="contained-tonal"
          accessibilityLabel={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onPress={toggle}
          style={styles.headerIcon}
        />
        <View>
          <IconButton
            icon={unread ? 'bell-badge-outline' : 'bell-outline'}
            mode="contained-tonal"
            accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            onPress={() => router.push('/notifications')}
            style={styles.headerIcon}
          />
          {unread ? (
            <Badge size={18} style={styles.badge} accessibilityElementsHidden importantForAccessibility="no">
              {unread > 9 ? '9+' : unread}
            </Badge>
          ) : null}
        </View>
      </View>

      {/* next appointment */}
      <View>
        <SectionHeader title={later.length ? `Upcoming appointments (${later.length + 1})` : 'Next appointment'} />
        {next ? <AppointmentCard appointment={next} /> : <NoAppointmentCard />}
        {later.length ? (
          <View style={styles.later}>
            {later.slice(0, 3).map((a) => (
              <UpcomingRow key={a.id} appointment={a} />
            ))}
          </View>
        ) : null}
      </View>

      {/* quick actions */}
      <View style={styles.actions}>
        <QuickAction icon="stethoscope" label="Find doctor" onPress={() => router.navigate('/doctors')} />
        <QuickAction icon="robot-outline" label="Ask AI" onPress={() => router.navigate('/assistant')} />
        <QuickAction icon="file-upload-outline" label="Upload report" onPress={() => router.navigate('/records')} />
        <QuickAction icon="pill" label="Medicines" onPress={() => router.push('/care/medicines')} />
      </View>

      {/* AI health tools (readme §4.8–4.10) */}
      <View>
        <SectionHeader title="Health tools" />
        <Card mode="outlined" style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
          <List.Item
            title="Symptom check"
            description="Find out which doctor to see, and how soon"
            left={(p) => <List.Icon {...p} icon="stethoscope" color={colors.primary} />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => router.push('/care/triage')}
          />
          <Divider />
          <List.Item
            title="Medicine safety check"
            description="Interactions, double doses and allergies"
            left={(p) => <List.Icon {...p} icon="shield-check-outline" color={colors.primary} />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => router.push('/care/drug-check')}
          />
          <Divider />
          <List.Item
            title="Medicine guide"
            description="What a medicine is for, in simple words"
            left={(p) => <List.Icon {...p} icon="book-open-variant" color={colors.primary} />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => router.push('/care/medicines')}
          />
        </Card>
      </View>

      {/* medications */}
      <View>
        <SectionHeader
          title="Today's medicines"
          actionLabel={meds.length ? `${taken}/${meds.length} taken` : 'Add'}
          onAction={meds.length ? undefined : () => router.push('/account/medicines')}
        />
        <Card mode="outlined" style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
          {meds.length ? (
            <Card.Content>
              {meds.map((m) => (
                <MedicationRow
                  key={m.id}
                  med={m}
                  onToggle={() => authStore.setMedications(meds.map((x) => (x.id === m.id ? { ...x, taken: !x.taken } : x)))}
                />
              ))}
            </Card.Content>
          ) : (
            <List.Item
              title="No medicines added"
              description="Add the medicines you take to track them here"
              left={(p) => <List.Icon {...p} icon="pill" color={colors.primary} />}
              right={(p) => <List.Icon {...p} icon="chevron-right" />}
              onPress={() => router.push('/account/medicines')}
            />
          )}
        </Card>
      </View>

      {/* metrics */}
      <View>
        <SectionHeader
          title="Health overview"
          actionLabel="Trends"
          onAction={() => router.push({ pathname: '/health', params: { metric: 'bp' } })}
        />
        <View style={styles.grid}>
          {METRICS.map((m) => {
            const latest = readingsOf(user.readings, m.kind)[0];
            return (
              <MetricTile
                key={m.kind}
                label={m.label}
                icon={m.icon}
                reading={
                  latest
                    ? {
                        ...formatReading(latest, sugarUnit),
                        status: readingStatus(latest, user.medical.heightCm),
                        when: formatWhen(latest.at),
                      }
                    : null
                }
                onPress={() =>
                  latest
                    ? router.push({ pathname: '/health', params: { metric: m.kind } })
                    : router.push({ pathname: '/health/add', params: { metric: m.kind } })
                }
              />
            );
          })}
        </View>
        <Text variant="bodySmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
          Readings are self-reported. Talk to your doctor before changing any treatment.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  headerIcon: { margin: 0 },
  badge: { position: 'absolute', top: -4, right: -4 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  note: { marginTop: spacing.md },
  later: { gap: spacing.sm, marginTop: spacing.sm },
});
