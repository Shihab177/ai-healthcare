import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Dialog, Divider, IconButton, List, Portal, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { spacing } from '@/theme';

type Member = { id: string; name: string; relation: string; age: number };

const initials = (n: string) =>
  n
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export default function FamilyScreen() {
  const { colors } = useAppTheme();
  const [members, setMembers] = useState<Member[]>([
    { id: 'f1', name: 'Nasrin Ahmed', relation: 'Wife', age: 31 },
    { id: 'f2', name: 'Ayaan Ahmed', relation: 'Son', age: 6 },
    { id: 'f3', name: 'Rahima Begum', relation: 'Mother', age: 62 },
  ]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('Child');
  const [age, setAge] = useState('');
  const [snack, setSnack] = useState<string | null>(null);

  const add = () => {
    setMembers((m) => [...m, { id: `f${Date.now()}`, name: name.trim(), relation, age: Number(age) || 0 }]);
    setSnack(`${name.trim()} added`);
    setName('');
    setAge('');
    setOpen(false);
  };

  return (
    <SubScreen
      snackbar={snack}
      onDismissSnackbar={() => setSnack(null)}
      footer={
        <Button mode="contained" icon="account-plus-outline" onPress={() => setOpen(true)}>
          Add family member
        </Button>
      }>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        Book appointments and keep records for family members from your account.
      </Text>

      {members.length === 0 ? (
        <View style={styles.empty}>
          <Icon name="account-group-outline" size={40} color={colors.onSurfaceVariant} />
          <Text variant="titleSmall">No family members yet</Text>
        </View>
      ) : (
        <Group>
          {members.map((m, i) => (
            <View key={m.id}>
              {i > 0 ? <Divider /> : null}
              <List.Item
                title={m.name}
                description={`${m.relation} · ${m.age} yrs`}
                left={() => (
                  <Avatar.Text size={40} label={initials(m.name)} style={[styles.avatar, { backgroundColor: colors.secondaryContainer }]} color={colors.onSecondaryContainer} />
                )}
                right={() => (
                  <IconButton
                    icon="trash-can-outline"
                    accessibilityLabel={`Remove ${m.name}`}
                    onPress={() => {
                      setMembers((all) => all.filter((x) => x.id !== m.id));
                      setSnack(`${m.name} removed`);
                    }}
                  />
                )}
              />
            </View>
          ))}
        </Group>
      )}

      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Title>Add family member</Dialog.Title>
          <Dialog.Content style={styles.dialog}>
            <TextInput mode="outlined" label="Full name" value={name} onChangeText={setName} />
            <TextInput mode="outlined" label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" />
            <SegmentedButtons
              value={relation}
              onValueChange={setRelation}
              buttons={[
                { value: 'Child', label: 'Child' },
                { value: 'Spouse', label: 'Spouse' },
                { value: 'Parent', label: 'Parent' },
              ]}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!name.trim()} onPress={add}>
              Add
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  avatar: { marginLeft: spacing.sm },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl },
  dialog: { gap: spacing.md },
});
