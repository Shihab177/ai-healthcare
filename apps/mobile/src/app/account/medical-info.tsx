import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, HelperText, IconButton, Text, TextInput } from 'react-native-paper';

import { BloodGroupPicker } from '@/components/blood-group-picker';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, formatBdPhone, normalizeBdPhone, useCurrentUser } from '@/lib/auth-store';
import { spacing } from '@/theme';

function TagEditor({
  items,
  onChange,
  placeholder,
}: {
  items: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (v && !items.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...items, v]);
    setDraft('');
  };
  return (
    <Card.Content style={styles.tagBox}>
      <View style={styles.tags}>
        {items.length === 0 ? <Text variant="bodySmall">None added</Text> : null}
        {items.map((t) => (
          <Chip key={t} onClose={() => onChange(items.filter((x) => x !== t))} closeIcon="close" accessibilityLabel={`${t}, remove`}>
            {t}
          </Chip>
        ))}
      </View>
      <View style={styles.addRow}>
        <TextInput
          mode="outlined"
          dense
          placeholder={placeholder}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={add}
          returnKeyType="done"
          style={styles.flex}
        />
        <IconButton icon="plus" mode="contained-tonal" onPress={add} disabled={!draft.trim()} accessibilityLabel={`Add ${placeholder}`} />
      </View>
    </Card.Content>
  );
}

/** "" -> null, otherwise a number within [min, max] or NaN */
function parseMeasure(text: string, min: number, max: number) {
  const t = text.trim();
  if (!t) return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) && n >= min && n <= max ? n : NaN;
}

export default function MedicalInfoScreen() {
  const { colors } = useAppTheme();
  const user = useCurrentUser();
  const saved = user.medical;
  const [blood, setBlood] = useState<string | null>(user.bloodGroup);
  const [allergies, setAllergies] = useState(saved.allergies);
  const [conditions, setConditions] = useState(saved.conditions);
  const [height, setHeight] = useState(saved.heightCm?.toString() ?? '');
  const [weight, setWeight] = useState(user.weightKg?.toString() ?? '');
  const [contactName, setContactName] = useState(saved.emergencyContact?.name ?? '');
  const [contactRelation, setContactRelation] = useState(saved.emergencyContact?.relation ?? '');
  const [contactPhone, setContactPhone] = useState(saved.emergencyContact ? formatBdPhone(saved.emergencyContact.phone) : '');
  const [tried, setTried] = useState(false);

  const heightCm = parseMeasure(height, 30, 250);
  const weightKg = parseMeasure(weight, 1, 300);
  const heightError = Number.isNaN(heightCm);
  const weightError = Number.isNaN(weightKg);

  // emergency contact is optional, but if any field is filled, name and a valid phone are needed
  const contactStarted = !!(contactName.trim() || contactRelation.trim() || contactPhone.trim());
  const contactPhoneE164 = normalizeBdPhone(contactPhone);
  const contactNameError = contactStarted && !contactName.trim();
  const contactPhoneError = contactStarted && !contactPhoneE164;
  const ownNumber = !!contactPhoneE164 && formatBdPhone(contactPhoneE164) === user.phone;

  const invalid = heightError || weightError || contactNameError || contactPhoneError || ownNumber;

  const save = () => {
    setTried(true);
    if (invalid) return;
    authStore.updateProfile({
      bloodGroup: blood,
      medical: {
        allergies,
        conditions,
        heightCm,
        emergencyContact: contactStarted
          ? { name: contactName.trim(), relation: contactRelation.trim(), phone: contactPhoneE164! }
          : null,
      },
    });
    // weight is kept as readings: a changed value becomes today's reading (shows on Home and in Trends)
    if (weightKg !== null && weightKg !== user.weightKg) {
      authStore.addReading({ kind: 'weight', kg: weightKg, at: new Date().toISOString() });
    }
    router.back();
  };

  return (
    <SubScreen
      footer={
        <Button mode="contained" onPress={save}>
          Save
        </Button>
      }>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        Doctors you give consent to will see this before your consultation.
      </Text>

      <Group label="Blood group">
        <Card.Content>
          <BloodGroupPicker value={blood} onChange={setBlood} />
        </Card.Content>
      </Group>

      <Group label="Allergies">
        <TagEditor items={allergies} onChange={setAllergies} placeholder="e.g. Penicillin" />
      </Group>
      <Text variant="bodySmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
        The medicine checker warns you when a medicine matches one of your allergies.
      </Text>

      <Group label="Long-term conditions">
        <TagEditor items={conditions} onChange={setConditions} placeholder="e.g. Asthma" />
      </Group>

      <Group label="Body measurements">
        <Card.Content style={styles.row}>
          <View style={styles.flex}>
            <TextInput
              mode="outlined"
              label="Height"
              value={height}
              onChangeText={setHeight}
              keyboardType="decimal-pad"
              error={heightError}
              right={<TextInput.Affix text="cm" />}
            />
            <HelperText type="error" visible={heightError}>
              30–250 cm
            </HelperText>
          </View>
          <View style={styles.flex}>
            <TextInput
              mode="outlined"
              label="Weight"
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              error={weightError}
              right={<TextInput.Affix text="kg" />}
            />
            <HelperText type={weightError ? 'error' : 'info'} visible>
              {weightError ? '1–300 kg' : 'Latest reading'}
            </HelperText>
          </View>
        </Card.Content>
      </Group>
      <Text variant="bodySmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
        A new weight is saved as today&apos;s reading, so it also shows on Home and in Trends.
      </Text>

      <Group label="Emergency contact (optional)">
        <Card.Content style={styles.col}>
          <View>
            <TextInput mode="outlined" label="Name" value={contactName} onChangeText={setContactName} error={tried && contactNameError} />
            <HelperText type="error" visible={tried && contactNameError}>
              Enter the contact&apos;s name
            </HelperText>
          </View>
          <TextInput mode="outlined" label="Relation (e.g. Mother)" value={contactRelation} onChangeText={setContactRelation} />
          <View>
            <TextInput
              mode="outlined"
              label="Phone"
              placeholder="01XXXXXXXXX"
              value={contactPhone}
              onChangeText={(t) => setContactPhone(t.replace(/[^\d+ -]/g, ''))}
              keyboardType="phone-pad"
              maxLength={16}
              error={(tried && contactPhoneError) || ownNumber}
            />
            <HelperText type="error" visible={(tried && contactPhoneError) || ownNumber}>
              {ownNumber ? 'Use someone else’s number, not your own' : 'Enter a valid Bangladeshi mobile number'}
            </HelperText>
          </View>
        </Card.Content>
      </Group>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tagBox: { gap: spacing.md },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.md },
  col: { gap: spacing.xs },
  note: { marginTop: -spacing.md, marginHorizontal: spacing.xs },
});
