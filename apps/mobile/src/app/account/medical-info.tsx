import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, IconButton, Text, TextInput } from 'react-native-paper';

import { BloodGroupPicker } from '@/components/blood-group-picker';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, useCurrentUser } from '@/lib/auth-store';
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
    if (v && !items.includes(v)) onChange([...items, v]);
    setDraft('');
  };
  return (
    <Card.Content style={styles.tagBox}>
      <View style={styles.tags}>
        {items.length === 0 ? <Text variant="bodySmall">None added</Text> : null}
        {items.map((t) => (
          <Chip key={t} onClose={() => onChange(items.filter((x) => x !== t))} closeIcon="close">
            {t}
          </Chip>
        ))}
      </View>
      <View style={styles.addRow}>
        <TextInput mode="outlined" dense placeholder={placeholder} value={draft} onChangeText={setDraft} onSubmitEditing={add} style={styles.flex} />
        <IconButton icon="plus" mode="contained-tonal" onPress={add} accessibilityLabel={`Add ${placeholder}`} />
      </View>
    </Card.Content>
  );
}

export default function MedicalInfoScreen() {
  const { colors } = useAppTheme();
  const user = useCurrentUser();
  const [blood, setBlood] = useState<string | null>(user.bloodGroup);
  const [allergies, setAllergies] = useState(['Penicillin', 'Dust']);
  const [conditions, setConditions] = useState(['High blood pressure', 'Type 2 diabetes']);
  const [height, setHeight] = useState('172');
  const [weight, setWeight] = useState('74.2');
  const [contactName, setContactName] = useState('Nasrin Ahmed');
  const [contactRelation, setContactRelation] = useState('Wife');
  const [contactPhone, setContactPhone] = useState('+880 1811-223344');
  const [snack, setSnack] = useState<string | null>(null);

  return (
    <SubScreen
      snackbar={snack}
      onDismissSnackbar={() => setSnack(null)}
      footer={
        <Button
          mode="contained"
          onPress={() => {
            authStore.updateProfile({ bloodGroup: blood });
            setSnack('Medical info saved');
          }}>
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
        <TagEditor items={allergies} onChange={setAllergies} placeholder="e.g. Sulfa drugs" />
      </Group>

      <Group label="Long-term conditions">
        <TagEditor items={conditions} onChange={setConditions} placeholder="e.g. Asthma" />
      </Group>

      <Group label="Body measurements">
        <Card.Content style={styles.row}>
          <TextInput mode="outlined" label="Height" value={height} onChangeText={setHeight} keyboardType="decimal-pad" right={<TextInput.Affix text="cm" />} style={styles.flex} />
          <TextInput mode="outlined" label="Weight" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" right={<TextInput.Affix text="kg" />} style={styles.flex} />
        </Card.Content>
      </Group>

      <Group label="Emergency contact">
        <Card.Content style={styles.col}>
          <TextInput mode="outlined" label="Name" value={contactName} onChangeText={setContactName} />
          <TextInput mode="outlined" label="Relation" value={contactRelation} onChangeText={setContactRelation} />
          <TextInput mode="outlined" label="Phone" value={contactPhone} onChangeText={setContactPhone} keyboardType="phone-pad" />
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
  col: { gap: spacing.sm },
});
