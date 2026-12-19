import { Fragment, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Divider, RadioButton, Text } from 'react-native-paper';

import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { languageNames, settingsStore, useSettings, type Language } from '@/lib/settings-store';
import { spacing } from '@/theme';

export default function LanguageScreen() {
  const { colors } = useAppTheme();
  const { language } = useSettings();
  const [snack, setSnack] = useState<string | null>(null);

  return (
    <SubScreen snackbar={snack} onDismissSnackbar={() => setSnack(null)}>
      <Group label="App language">
        <RadioButton.Group
          value={language}
          onValueChange={(v) => {
            settingsStore.set({ language: v as Language });
            setSnack(`Language set to ${languageNames[v as Language]}`);
          }}>
          {(Object.keys(languageNames) as Language[]).map((l, i) => (
            <Fragment key={l}>
              {i > 0 ? <Divider /> : null}
              <RadioButton.Item label={languageNames[l]} value={l} position="leading" labelStyle={styles.label} />
            </Fragment>
          ))}
        </RadioButton.Group>
      </Group>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        Bangla translations are being added. Some screens may still show English.
      </Text>
    </SubScreen>
  );
}

const styles = StyleSheet.create({ label: { textAlign: 'left', marginLeft: spacing.sm } });
