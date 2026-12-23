import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { BloodGroupPicker } from '@/components/blood-group-picker';
import { SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { authStore, dobError, maskDob, useCurrentUser, type Gender } from '@/lib/auth-store';
import { spacing } from '@/theme';

export default function EditProfileScreen() {
  const { colors } = useAppTheme();
  const user = useCurrentUser();
  const [name, setName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [dob, setDob] = useState(user.dob);
  const [gender, setGender] = useState<Gender>(user.gender);
  const [blood, setBlood] = useState<string | null>(user.bloodGroup);
  const [snack, setSnack] = useState<string | null>(null);

  const nameError = name.trim().length < 2;
  const emailError = email.length > 0 && !/^\S+@\S+\.\S+$/.test(email);
  const dobMsg = dobError(dob);

  const save = () => {
    authStore.updateProfile({
      fullName: name.trim(),
      email: email.trim(),
      dob,
      gender,
      bloodGroup: blood,
    });
    router.back();
  };

  return (
    <SubScreen
      snackbar={snack}
      onDismissSnackbar={() => setSnack(null)}
      footer={
        <Button mode="contained" disabled={nameError || emailError || !!dobMsg} onPress={save}>
          Save changes
        </Button>
      }>
      <View style={styles.avatarBox}>
        <Avatar.Text size={88} label={user.initials} style={{ backgroundColor: colors.primaryContainer }} color={colors.onPrimaryContainer} />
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
        <View>
          <TextInput mode="outlined" label="Mobile number" value={user.phone} disabled left={<TextInput.Icon icon="phone-outline" />} />
          <HelperText type="info" visible>
            Your number is used to log in, so it can&apos;t be changed here.
          </HelperText>
        </View>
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
        <View>
          <TextInput
            mode="outlined"
            label="Date of birth (DD/MM/YYYY)"
            value={dob}
            onChangeText={(t) => setDob(maskDob(t))}
            keyboardType="number-pad"
            maxLength={10}
            error={!!dobMsg}
            left={<TextInput.Icon icon="calendar-outline" />}
          />
          <HelperText type="error" visible={!!dobMsg}>
            {dobMsg}
          </HelperText>
        </View>

        <View style={styles.field}>
          <Text variant="labelLarge">Gender</Text>
          <SegmentedButtons
            value={gender}
            onValueChange={(v) => setGender(v as Gender)}
            buttons={[
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
              { value: 'other', label: 'Other' },
            ]}
          />
        </View>

        <View style={styles.field}>
          <Text variant="labelLarge">Blood group</Text>
          <BloodGroupPicker value={blood} onChange={setBlood} />
        </View>
      </View>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  avatarBox: { alignItems: 'center', gap: spacing.xs },
  form: { gap: spacing.sm },
  field: { gap: spacing.sm, marginTop: spacing.sm },
});
