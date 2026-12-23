import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card, Snackbar, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/use-app-theme';
import { spacing } from '@/theme';

/** Scroll container for screens pushed on top of the tabs (header comes from the Stack). */
export function SubScreen({
  children,
  footer,
  snackbar,
  onDismissSnackbar,
}: {
  children: ReactNode;
  /** sticky bottom area, e.g. a Save button */
  footer?: ReactNode;
  snackbar?: string | null;
  onDismissSnackbar?: () => void;
}) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, !footer && { paddingBottom: insets.bottom + spacing.xxl }]}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={[
            styles.footer,
            { paddingBottom: insets.bottom + spacing.md, borderTopColor: colors.outlineVariant, backgroundColor: colors.background },
          ]}>
          {footer}
        </View>
      ) : null}
      <Snackbar visible={!!snackbar} onDismiss={() => onDismissSnackbar?.()} duration={2500}>
        {snackbar ?? ''}
      </Snackbar>
    </View>
  );
}

/** Outlined card with an optional small label above it. */
export function Group({ label, children }: { label?: string; children: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View>
      {label ? (
        <Text variant="labelLarge" style={[styles.label, { color: colors.onSurfaceVariant }]}>
          {label}
        </Text>
      ) : null}
      <Card mode="outlined" style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
        {children}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
  label: { marginBottom: spacing.sm, marginLeft: spacing.xs },
});
