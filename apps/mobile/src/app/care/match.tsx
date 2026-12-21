import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Text, TextInput } from 'react-native-paper';

import { ChoiceChips } from '@/components/choice-chips';
import { Icon } from '@/components/icon';
import { EmptyState, ErrorNotice, LoadingState } from '@/components/request-state';
import { SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatTime, relativeDay } from '@/lib/appointments-store';
import { api } from '@/lib/api/endpoints';
import type { MatchedDoctor, MatchRequest } from '@/lib/api/types';
import { useLocalize } from '@/lib/localize';
import { useRequest } from '@/lib/use-request';
import { radius, spacing } from '@/theme';

const FEES = [
  { label: 'Up to ৳500', value: 500 },
  { label: 'Up to ৳800', value: 800 },
  { label: 'Up to ৳1000', value: 1000 },
];
const TYPES = [
  { label: 'Video', value: 'ONLINE' as const },
  { label: 'In person', value: 'IN_PERSON' as const },
];

export default function MatchScreen() {
  const { colors } = useAppTheme();
  const { t, language } = useLocalize();
  const params = useLocalSearchParams<{ specialty?: string }>();
  const [need, setNeed] = useState('');
  const [specialty, setSpecialty] = useState<string | undefined>(params.specialty);
  const [type, setType] = useState<MatchRequest['type']>();
  const [maxFee, setMaxFee] = useState<number | undefined>();
  const [district, setDistrict] = useState('');
  const specialties = useRequest(api.specialties, { auto: [] });
  const match = useRequest(api.matchDoctors, params.specialty ? { auto: [{ specialtySlug: params.specialty, language }] } : {});

  const canSearch = !!specialty || need.trim().length >= 3 || district.trim().length > 0;
  const search = () =>
    match.run({
      need: specialty ? undefined : need.trim() || undefined,
      specialtySlug: specialty,
      district: district.trim() || undefined,
      maxFee,
      type,
      language,
    });

  const result = match.data;

  return (
    <SubScreen
      footer={
        <Button mode="contained" icon="account-search" disabled={!canSearch || match.loading} onPress={search}>
          {result ? 'Search again' : 'Find doctors'}
        </Button>
      }>
      <View style={styles.form}>
        {!specialty ? (
          <TextInput
            mode="outlined"
            label="What do you need help with?"
            placeholder="e.g. বাচ্চার ৩ দিন ধরে জ্বর"
            value={need}
            onChangeText={(v) => setNeed(v.slice(0, 300))}
            multiline
          />
        ) : null}

        <View>
          <Text variant="labelLarge" style={styles.label}>
            Specialty {specialty ? '' : '(optional)'}
          </Text>
          <ChoiceChips
            options={(specialties.data ?? []).map((s) => ({ label: t({ bn: s.nameBn, en: s.nameEn }), value: s.slug }))}
            value={specialty}
            onChange={setSpecialty}
          />
        </View>

        <View>
          <Text variant="labelLarge" style={styles.label}>
            Consultation
          </Text>
          <ChoiceChips options={TYPES} value={type} onChange={setType} />
        </View>

        <View>
          <Text variant="labelLarge" style={styles.label}>
            Fee
          </Text>
          <ChoiceChips options={FEES} value={maxFee} onChange={setMaxFee} />
        </View>

        <TextInput mode="outlined" dense label="District (optional)" placeholder="e.g. Dhaka" value={district} onChangeText={setDistrict} />
      </View>

      {match.loading ? <LoadingState label="Finding doctors for you…" /> : null}
      {match.error ? <ErrorNotice message={match.error} onRetry={search} /> : null}

      {result && !match.loading ? (
        <View style={styles.results}>
          {result.specialty ? (
            <View style={[styles.banner, { backgroundColor: colors.primaryContainer }]}>
              <Icon name="doctor" size={20} color={colors.onPrimaryContainer} />
              <Text variant="bodyMedium" style={[styles.flex, { color: colors.onPrimaryContainer }]}>
                {result.specialty.source === 'AI' ? 'Suggested specialty: ' : 'Specialty: '}
                {t({ bn: result.specialty.nameBn, en: result.specialty.nameEn })}
              </Text>
            </View>
          ) : null}
          <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
            {result.results.length} {result.results.length === 1 ? 'doctor' : 'doctors'} found · verified doctors only
          </Text>
          {result.results.map((d) => (
            <MatchCard key={d.doctorId} doctor={d} />
          ))}
          {result.results.length === 0 ? (
            <EmptyState icon="account-search-outline" title="No doctors match" body="Try removing a filter." />
          ) : null}
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            Ranked by availability, location, rating and experience. No paid placement.
          </Text>
        </View>
      ) : null}
    </SubScreen>
  );
}

function MatchCard({ doctor }: { doctor: MatchedDoctor }) {
  const { colors } = useAppTheme();
  const { t } = useLocalize();
  const initials = doctor.name
    .replace(/^Dr\.?\s*/i, '')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('');

  return (
    <Card
      mode="outlined"
      style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}
      onPress={() => router.push({ pathname: '/doctor/[id]', params: { id: doctor.doctorId } })}
      accessibilityLabel={`${doctor.name}. Open profile`}>
      <Card.Content style={styles.card}>
        <View style={styles.cardTop}>
          <Avatar.Text size={48} label={initials} style={{ backgroundColor: colors.primaryContainer }} color={colors.onPrimaryContainer} />
          <View style={styles.flex}>
            <Text variant="titleMedium" style={styles.bold}>
              {doctor.name}
            </Text>
            <Text variant="bodyMedium" style={{ color: colors.primary }}>
              {doctor.specialties.map((s) => t({ bn: s.nameBn, en: s.nameEn })).join(', ')}
            </Text>
            {doctor.hospital ? (
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }} numberOfLines={1}>
                {doctor.hospital}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={[styles.why, { backgroundColor: colors.surfaceVariant }]}>
          <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
            Why suggested
          </Text>
          <Text variant="bodySmall">{doctor.whySuggested.map(t).join(' · ')}</Text>
        </View>

        <View style={styles.cardBottom}>
          <Text variant="bodySmall" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
            {doctor.nextAvailableAt
              ? `Next: ${relativeDay(doctor.nextAvailableAt)}, ${formatTime(doctor.nextAvailableAt)}`
              : 'No slots in the next 2 weeks'}
          </Text>
          <Button
            mode="contained-tonal"
            compact
            disabled={!doctor.nextAvailableAt}
            onPress={() => router.push({ pathname: '/doctor/book', params: { id: doctor.doctorId } })}>
            Book
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  form: { gap: spacing.lg },
  label: { marginBottom: spacing.sm },
  results: { gap: spacing.md },
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  card: { gap: spacing.md },
  cardTop: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  why: { padding: spacing.sm, borderRadius: radius.sm, gap: spacing.xxs },
  cardBottom: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
