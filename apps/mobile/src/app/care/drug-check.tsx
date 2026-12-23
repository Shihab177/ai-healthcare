import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, Divider, IconButton, Switch, Text, TextInput } from 'react-native-paper';

import { Icon, type IconName } from '@/components/icon';
import { ErrorNotice, LoadingState } from '@/components/request-state';
import { StatusPill, type Tone } from '@/components/status-pill';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { api } from '@/lib/api/endpoints';
import type { DrugFinding, FindingSeverity } from '@/lib/api/types';
import { useLocalize } from '@/lib/localize';
import { useCurrentUser } from '@/lib/auth-store';
import { useRequest } from '@/lib/use-request';
import { radius, spacing } from '@/theme';

const severityView: Record<FindingSeverity, { tone: Tone; label: string; icon: IconName }> = {
  CONTRAINDICATED: { tone: 'critical', label: 'Do not combine', icon: 'close-octagon' },
  MAJOR: { tone: 'critical', label: 'Serious', icon: 'alert-octagon' },
  MODERATE: { tone: 'warning', label: 'Use caution', icon: 'alert' },
  MINOR: { tone: 'neutral', label: 'Minor', icon: 'information' },
};

const typeLabel: Record<DrugFinding['type'], string> = {
  INTERACTION: 'Medicine interaction',
  ALLERGY: 'Allergy warning',
  DUPLICATE: 'Same ingredient twice',
};

export default function DrugCheckScreen() {
  const { colors } = useAppTheme();
  const { t, language } = useLocalize();
  const [draft, setDraft] = useState('');
  const [medicines, setMedicines] = useState<string[]>([]);
  const { medications: myMeds, medical } = useCurrentUser();
  const allergies = medical.allergies;
  const [includeMine, setIncludeMine] = useState(true);
  const req = useRequest(api.drugCheck);
  const result = req.data;

  const add = () => {
    const v = draft.trim();
    if (v && !medicines.some((m) => m.toLowerCase() === v.toLowerCase()) && medicines.length < 20) {
      setMedicines([...medicines, v]);
    }
    setDraft('');
  };

  const check = () => req.run({ medicines, includeMyMedications: includeMine && myMeds.length > 0, explain: true, language });
  const canCheck = medicines.length > 0 || (includeMine && myMeds.length > 0);

  if (req.loading) {
    return (
      <SubScreen>
        <LoadingState label="Checking your medicines…" />
      </SubScreen>
    );
  }

  if (result) {
    return (
      <SubScreen
        footer={
          <Button mode="outlined" icon="pencil" onPress={() => req.setData(null)}>
            Change medicines
          </Button>
        }>
        {result.findings.length === 0 ? (
          <View style={[styles.summary, { backgroundColor: colors.goodContainer }]}>
            <Icon name="check-circle" size={26} color={colors.onGood} />
            <Text variant="bodyLarge" style={[styles.flex, { color: colors.onGood }]}>
              {result.couldNotCheck.length
                ? 'No problems found among the medicines we could check.'
                : 'No problems found in our database for these medicines.'}
            </Text>
          </View>
        ) : (
          <View style={[styles.summary, { backgroundColor: colors.criticalContainer }]}>
            <Icon name="alert-octagon" size={26} color={colors.onCritical} />
            <Text variant="bodyLarge" style={[styles.flex, { color: colors.onCritical }]}>
              {result.findings.length === 1 ? '1 thing needs your attention' : `${result.findings.length} things need your attention`}
            </Text>
          </View>
        )}

        {result.couldNotCheck.length ? (
          <View style={[styles.summary, { backgroundColor: colors.warningContainer }]}>
            <Icon name="help-circle-outline" size={24} color={colors.onWarning} />
            <Text variant="bodyMedium" style={[styles.flex, { color: colors.onWarning }]}>
              Could not check: {result.couldNotCheck.join(', ')}. This does not mean they are safe. Ask your pharmacist.
            </Text>
          </View>
        ) : null}

        {result.findings.map((f) => {
          const view = severityView[f.severity];
          return (
            <Card key={f.id} mode="outlined" style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
              <Card.Content style={styles.finding}>
                <View style={styles.findingHead}>
                  <StatusPill tone={view.tone} label={view.label} icon={view.icon} />
                  <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
                    {typeLabel[f.type]}
                  </Text>
                </View>
                <Text variant="titleMedium" style={styles.bold}>
                  {f.medicines.join(' + ')}
                </Text>
                {f.explanation ? <Text variant="bodyMedium">{f.explanation}</Text> : null}
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {f.description}
                </Text>
                <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
                  Source: {f.source}
                </Text>
              </Card.Content>
            </Card>
          );
        })}

        {result.checked.length ? (
          <Group label="Checked">
            {result.checked.map((c, i) => (
              <View key={c.input}>
                {i ? <Divider /> : null}
                <View style={styles.checkedRow}>
                  <Text variant="bodyMedium" style={styles.flex}>
                    {c.input}
                  </Text>
                  <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                    {c.genericName}
                  </Text>
                </View>
              </View>
            ))}
          </Group>
        ) : null}

        <View style={[styles.summary, { backgroundColor: colors.tertiaryContainer }]}>
          <Icon name="account-tie-outline" size={22} color={colors.onTertiaryContainer} />
          <Text variant="bodyMedium" style={[styles.flex, { color: colors.onTertiaryContainer }]}>
            {t(result.advice)}
          </Text>
        </View>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {t(result.disclaimer)}
        </Text>
      </SubScreen>
    );
  }

  return (
    <SubScreen
      footer={
        <Button mode="contained" icon="shield-check-outline" disabled={!canCheck} onPress={check}>
          Check medicines
        </Button>
      }>
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        Add the medicines you want to take, by brand or generic name. We check them against each other, your current
        medicines and your allergies.
      </Text>

      <Group label="Medicines to check">
        <Card.Content style={styles.editor}>
          <View style={styles.tags}>
            {medicines.length === 0 ? (
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                None added yet
              </Text>
            ) : null}
            {medicines.map((m) => (
              <Chip key={m} onClose={() => setMedicines(medicines.filter((x) => x !== m))} closeIcon="close">
                {m}
              </Chip>
            ))}
          </View>
          <View style={styles.addRow}>
            <TextInput
              mode="outlined"
              dense
              placeholder="e.g. Napa, Ecosprin 75"
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={add}
              returnKeyType="done"
              style={styles.flex}
            />
            <IconButton icon="plus" mode="contained-tonal" onPress={add} accessibilityLabel="Add medicine" />
          </View>
        </Card.Content>
      </Group>

      <Group>
        <View style={styles.toggleRow}>
          <View style={styles.flex}>
            <Text variant="bodyLarge">Include my current medicines</Text>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {myMeds.length ? myMeds.map((m) => m.name).join(', ') : 'None added yet'}
            </Text>
          </View>
          <Switch
            value={includeMine && myMeds.length > 0}
            onValueChange={setIncludeMine}
            disabled={myMeds.length === 0}
            accessibilityLabel="Include my current medicines"
          />
        </View>
        <Divider />
        <View style={styles.toggleRow}>
          <Icon name="pill" size={20} color={colors.primary} />
          <Text variant="bodySmall" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
            Add or remove your current medicines.
          </Text>
          <Button compact onPress={() => router.push('/account/medicines')}>
            Manage
          </Button>
        </View>
        <Divider />
        <View style={styles.toggleRow}>
          <Icon name="allergy" size={20} color={colors.primary} />
          <View style={styles.flex}>
            <Text variant="bodyLarge">My allergies</Text>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {allergies.length ? allergies.join(', ') : 'None set'}
            </Text>
          </View>
          <Button
            compact
            onPress={() => router.push('/account/medical-info')}
            accessibilityLabel={allergies.length ? 'Edit allergies' : 'Add allergies'}>
            {allergies.length ? 'Edit' : 'Add'}
          </Button>
        </View>
      </Group>

      {req.error ? <ErrorNotice message={req.error} onRetry={check} /> : null}
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  finding: { gap: spacing.sm },
  findingHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  checkedRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
  editor: { gap: spacing.md },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
