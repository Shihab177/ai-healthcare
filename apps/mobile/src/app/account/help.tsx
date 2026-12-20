import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Button, Divider, List, Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

const faqs = [
  { q: 'How do I book an appointment?', a: 'Open the Doctors tab, pick a doctor and tap Book. Choose a time slot and confirm. You will get an SMS and an in-app reminder.' },
  { q: 'Is the AI assistant a doctor?', a: 'No. It gives general health information from approved sources. It cannot diagnose or prescribe. Always follow your doctor’s advice.' },
  { q: 'Who can see my medical records?', a: 'Only you, and doctors you give consent to. Manage this in Profile → Consent management.' },
  { q: 'How do I get a refund for a cancelled appointment?', a: 'If the doctor cancels, the fee is refunded automatically within 3–5 working days to your original payment method.' },
];

export default function HelpScreen() {
  const { colors } = useAppTheme();
  const [snack, setSnack] = useState<string | null>(null);

  return (
    <SubScreen snackbar={snack} onDismissSnackbar={() => setSnack(null)}>
      <View style={[styles.emergency, { backgroundColor: colors.criticalContainer }]}>
        <Icon name="alert-octagon" size={22} color={colors.onCritical} />
        <View style={styles.flex}>
          <Text variant="titleSmall" style={{ color: colors.onCritical }}>
            Medical emergency?
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onCritical }}>
            Don’t wait for support. Call the national emergency number.
          </Text>
        </View>
        <Button mode="contained" buttonColor={colors.critical}
          textColor="#ffffff" icon="phone" compact onPress={() => Linking.openURL('tel:999')}>
          999
        </Button>
      </View>

      <Group label="Frequently asked questions">
        {faqs.map((f, i) => (
          <View key={f.q}>
            {i > 0 ? <Divider /> : null}
            <List.Accordion title={f.q} titleNumberOfLines={2} left={(p) => <List.Icon {...p} icon="help-circle-outline" />}>
              <Text variant="bodyMedium" style={[styles.answer, { color: colors.onSurfaceVariant }]}>
                {f.a}
              </Text>
            </List.Accordion>
          </View>
        ))}
      </Group>

      <Group label="Contact us">
        <List.Item
          title="Chat with support"
          description="Usually replies in 5 minutes, 8 AM – 11 PM"
          left={(p) => <List.Icon {...p} icon="chat-processing-outline" color={colors.primary} />}
          onPress={() => setSnack('Support chat will open here')}
        />
        <Divider />
        <List.Item
          title="Call helpline"
          description="16xxx (placeholder)"
          left={(p) => <List.Icon {...p} icon="phone-outline" color={colors.primary} />}
          onPress={() => setSnack('Helpline number not set yet')}
        />
        <Divider />
        <List.Item
          title="Report a problem"
          left={(p) => <List.Icon {...p} icon="bug-outline" color={colors.primary} />}
          onPress={() => setSnack('Thanks! A report form will open here')}
        />
      </Group>

      <Text variant="bodySmall" style={[styles.version, { color: colors.onSurfaceVariant }]}>
        AI Healthcare · version 1.0.0 (demo)
      </Text>
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  emergency: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  answer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  version: { textAlign: 'center' },
});
