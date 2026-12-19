import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { patient } from '@/lib/mock-data';
import { spacing } from '@/theme';

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export default function EditProfileScreen() {
  const { colors } = useAppTheme();
  const [name, setName] = useState(patient.fullName);
  const [phone, setPhone] = useState(patient.phone);
  const [email, setEmail] = useState('');
  const [dob, setDob] = useState('12/03/1992');
  const [gender, setGender] = useState('male');
  const [blood, setBlood] = useState(patient.bloodGroup);
  const [snack, setSnack] = useState<string | null>(null);

  const nameError = name.trim().length < 2;
  const emailError = email.length > 0 && !/^\S+@\S+\.\S+$/.test(email);

  return (
    <SubScreen
      snackbar={snack}
      onDismissSnackbar={() => setSnack(null)}
      footer={
        <Button mode="contained" disabled={nameError || emailError} onPress={() => setSnack('Profile saved')}>
          Save changes
        </Button>
      }>
      <View style={styles.avatarBox}>
        <Avatar.Text size={88} label="RA" style={{ backgroundColor: colors.primaryContainer }} color={colors.onPrimaryContainer} />
        <Button mode="text" icon="camera-outline" onPress={() => setSnack('Photo upload will use the camera or gallery')}>
          Change photo
        </Button>
      </View>

      <View style={styles.form}>
        <View>
          <TextInput mode="outlined" label="Full name" value={name} onChangeText={setName} error={nameError} />
          <HelperText type="error" visible={nameError}>
            Please enter your name
          </HelperText>
        </View>
        <TextInput mode="outlined" label="Mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" left={<TextInput.Icon icon="phone-outline" />} />
        <View>
          <TextInput
            mode="outlined"
            label="Email (optional)"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={emailError}
            left={<TextInput.Icon icon="email-outline" />}
          />
          <HelperText type="error" visible={emailError}>
            Enter a valid email address
          </HelperText>
        </View>
        <TextInput mode="outlined" label="Date of birth (DD/MM/YYYY)" value={dob} onChangeText={setDob} left={<TextInput.Icon icon="calendar-outline" />} />

        <View style={styles.field}>
          <Text variant="labelLarge">Gender</Text>
          <SegmentedButtons
            value={gender}
            onValueChange={setGender}
            buttons={[
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
              { value: 'other', label: 'Other' },
            ]}
          />
        </View>

        <View style={styles.field}>
          <Text variant="labelLarge">Blood group</Text>
          <View style={styles.bloodGrid}>
            {bloodGroups.map((b) => (
              <Button
                key={b}
                mode={blood === b ? 'contained' : 'outlined'}
                compact
                onPress={() => setBlood(b)}
                style={styles.bloodBtn}
                accessibilityState={{ selected: blood === b }}>
                {b}
              </Button>
            ))}
          </View>
        </View>
      </View>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  avatarBox: { alignItems: 'center', gap: spacing.xs },
  form: { gap: spacing.sm },
  field: { gap: spacing.sm, marginTop: spacing.sm },
  bloodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  bloodBtn: { minWidth: 64 },
});
