import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Chip, IconButton, Text, TextInput } from 'react-native-paper';

import { DisclaimerBanner } from '@/components/disclaimer-banner';
import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { sampleChat, suggestedPrompts, type ChatMessage } from '@/lib/mock-data';
import { radius, spacing } from '@/theme';

export default function AssistantScreen() {
  const { colors } = useAppTheme();
  const [messages, setMessages] = useState<ChatMessage[]>(sampleChat);
  const [draft, setDraft] = useState('');

  const send = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setMessages((m) => [
      ...m,
      { id: `u${m.length}`, role: 'user', text: t },
      {
        id: `a${m.length}`,
        role: 'assistant',
        text: 'Thanks. The AI service is not connected yet, so this is a placeholder reply. Your real answer will appear here with its sources.',
      },
    ]);
    setDraft('');
  };

  return (
    <Screen
      scroll={false}
      title="AI Assistant"
      subtitle="Health information, not a diagnosis"
      headerRight={<IconButton icon="history" mode="contained-tonal" accessibilityLabel="Conversation history" onPress={() => {}} />}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.thread} style={styles.flex}>
          <DisclaimerBanner />

          {messages.map((m) =>
            m.role === 'user' ? (
              <View key={m.id} style={[styles.bubble, styles.user, { backgroundColor: colors.primary }]}>
                <Text variant="bodyMedium" style={{ color: colors.onPrimary }}>
                  {m.text}
                </Text>
              </View>
            ) : (
              <View key={m.id} style={styles.assistantRow}>
                <View style={[styles.botAvatar, { backgroundColor: colors.primaryContainer }]}>
                  <Icon name="robot-outline" size={18} color={colors.onPrimaryContainer} />
                </View>
                <View
                  style={[
                    styles.bubble,
                    styles.assistant,
                    { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
                  ]}>
                  <Text variant="bodyMedium">{m.text}</Text>
                  {m.sources?.length ? (
                    <View style={[styles.sources, { borderTopColor: colors.outlineVariant }]}>
                      <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
                        Sources
                      </Text>
                      {m.sources.map((s) => (
                        <View key={s} style={styles.sourceRow}>
                          <Icon name="book-open-variant" size={14} color={colors.primary} />
                          <Text variant="bodySmall" style={{ color: colors.primary }}>
                            {s}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            ),
          )}

          <View style={styles.prompts}>
            {suggestedPrompts.map((p) => (
              <Chip key={p} mode="outlined" onPress={() => send(p)} style={{ backgroundColor: colors.surface }}>
                {p}
              </Chip>
            ))}
          </View>
        </ScrollView>

        <View style={[styles.composer, { backgroundColor: colors.background, borderTopColor: colors.outlineVariant }]}>
          <TextInput
            mode="outlined"
            placeholder="Ask a health question…"
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => send(draft)}
            style={[styles.flex, { backgroundColor: colors.surface }]}
            outlineStyle={{ borderRadius: radius.xl }}
            dense
            right={<TextInput.Icon icon="microphone-outline" accessibilityLabel="Voice input" />}
          />
          <IconButton
            icon="send"
            mode="contained"
            containerColor={colors.primary}
            iconColor={colors.onPrimary}
            disabled={!draft.trim()}
            onPress={() => send(draft)}
            accessibilityLabel="Send"
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  thread: { padding: spacing.lg, gap: spacing.md },
  bubble: { padding: spacing.md, borderRadius: radius.lg, maxWidth: '85%' },
  user: { alignSelf: 'flex-end', borderBottomRightRadius: radius.sm },
  assistantRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  assistant: { flexShrink: 1, borderWidth: 1, borderTopLeftRadius: radius.sm, gap: spacing.sm },
  botAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sources: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm, gap: spacing.xs },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  prompts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
