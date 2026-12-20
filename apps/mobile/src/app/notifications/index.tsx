import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, IconButton, Menu, Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  dayGroup,
  notificationsStore,
  timeAgo,
  typeMeta,
  useNotifications,
  type AppNotification,
  type NotificationType,
} from '@/lib/notifications-store';
import { radius, spacing } from '@/theme';

type Filter = 'all' | 'unread' | 'appointment' | 'medication' | 'report' | 'other';

const filters: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'appointment', label: 'Appointments' },
  { key: 'medication', label: 'Medicines' },
  { key: 'report', label: 'Reports' },
  { key: 'other', label: 'Other' },
];

const otherTypes: NotificationType[] = ['doctor', 'follow_up', 'security'];

function matches(n: AppNotification, f: Filter) {
  if (f === 'all') return true;
  if (f === 'unread') return !n.readAt;
  if (f === 'other') return otherTypes.includes(n.type);
  return n.type === f;
}

const GROUPS = ['Today', 'Yesterday', 'Earlier'] as const;

export default function NotificationsListScreen() {
  const { colors } = useAppTheme();
  const all = useNotifications();
  const [filter, setFilter] = useState<Filter>('all');
  const [snack, setSnack] = useState<string | null>(null);

  const unread = all.filter((n) => !n.readAt).length;
  const shown = all
    .filter((n) => matches(n, filter))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const now = new Date();
  const sections = GROUPS.map((g) => ({ label: g, items: shown.filter((n) => dayGroup(n.createdAt, now) === g) })).filter(
    (s) => s.items.length,
  );

  const open = (n: AppNotification) => {
    notificationsStore.markRead(n.id);
    if (n.href) router.push(n.href);
  };

  return (
    <SubScreen snackbar={snack} onDismissSnackbar={() => setSnack(null)}>
      <View style={styles.top}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {filters.map((f) => {
            const selected = filter === f.key;
            return (
              <Chip
                key={f.key}
                selected={selected}
                showSelectedCheck={false}
                mode={selected ? 'flat' : 'outlined'}
                onPress={() => setFilter(f.key)}
                style={selected ? { backgroundColor: colors.primaryContainer } : { backgroundColor: colors.surface }}
                textStyle={selected ? { color: colors.onPrimaryContainer } : undefined}
                accessibilityState={{ selected }}>
                {f.key === 'unread' && unread ? `Unread (${unread})` : f.label}
              </Chip>
            );
          })}
        </ScrollView>

        <View style={styles.summary}>
          <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
            {unread ? `${unread} unread` : 'You are all caught up'}
          </Text>
          <Button
            compact
            icon="check-all"
            disabled={!unread}
            onPress={() => {
              notificationsStore.markAllRead();
              setSnack('All notifications marked as read');
            }}>
            Mark all as read
          </Button>
        </View>
      </View>

      {sections.length ? (
        sections.map((s) => (
          <Group key={s.label} label={s.label}>
            {s.items.map((n, i) => (
              <View key={n.id}>
                {i > 0 ? <Divider /> : null}
                <NotificationRow
                  notification={n}
                  onOpen={() => open(n)}
                  onRemove={() => {
                    notificationsStore.remove(n.id);
                    setSnack('Notification removed');
                  }}
                />
              </View>
            ))}
          </Group>
        ))
      ) : (
        <View style={styles.empty}>
          <Icon name="bell-check-outline" size={48} color={colors.onSurfaceVariant} />
          <Text variant="titleMedium">{filter === 'unread' ? 'No unread notifications' : 'Nothing here yet'}</Text>
          <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>
            Appointment reminders, medicine alerts and report updates will show up here.
          </Text>
          {filter !== 'all' ? (
            <Button mode="outlined" onPress={() => setFilter('all')}>
              Show all
            </Button>
          ) : null}
        </View>
      )}

      <Text variant="bodySmall" style={[styles.center, { color: colors.onSurfaceVariant }]}>
        Lock-screen alerts never show diagnoses or medicine names. Change what you get in settings.
      </Text>
    </SubScreen>
  );
}

function NotificationRow({
  notification: n,
  onOpen,
  onRemove,
}: {
  notification: AppNotification;
  onOpen: () => void;
  onRemove: () => void;
}) {
  const { colors } = useAppTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const meta = typeMeta[n.type];
  const isUnread = !n.readAt;
  const tint =
    n.type === 'security'
      ? { bg: colors.warningContainer, fg: colors.onWarning }
      : n.type === 'medication'
        ? { bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer }
        : { bg: colors.primaryContainer, fg: colors.onPrimaryContainer };

  return (
    <View style={styles.row}>
      <Pressable
        onPress={onOpen}
        style={styles.rowMain}
        accessibilityRole="button"
        accessibilityLabel={`${isUnread ? 'Unread. ' : ''}${meta.label}: ${n.title}. ${n.body}. ${timeAgo(n.createdAt)}`}>
        <View style={[styles.iconWrap, { backgroundColor: tint.bg }]}>
          <Icon name={meta.icon} size={22} color={tint.fg} />
        </View>
        <View style={styles.flex}>
          <View style={styles.titleRow}>
            <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
              {meta.label} · {timeAgo(n.createdAt)}
            </Text>
            {isUnread ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
          </View>
          <Text variant="titleSmall" style={isUnread ? styles.bold : styles.regular} numberOfLines={2}>
            {n.title}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }} numberOfLines={2}>
            {n.body}
          </Text>
        </View>
      </Pressable>
      <Menu
        visible={menuOpen}
        onDismiss={() => setMenuOpen(false)}
        anchor={
          <IconButton
            icon="dots-vertical"
            size={20}
            accessibilityLabel={`More options for ${n.title}`}
            onPress={() => setMenuOpen(true)}
            style={styles.more}
          />
        }>
        {isUnread ? (
          <Menu.Item
            leadingIcon="email-open-outline"
            title="Mark as read"
            onPress={() => {
              setMenuOpen(false);
              notificationsStore.markRead(n.id);
            }}
          />
        ) : null}
        <Menu.Item
          leadingIcon="delete-outline"
          title="Remove"
          onPress={() => {
            setMenuOpen(false);
            onRemove();
          }}
        />
      </Menu>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { gap: spacing.sm },
  chips: { gap: spacing.sm },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  rowMain: { flex: 1, flexDirection: 'row', gap: spacing.md, padding: spacing.md, paddingRight: 0 },
  iconWrap: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bold: { fontWeight: '700' },
  regular: { fontWeight: '400' },
  more: { margin: spacing.xs },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl },
  center: { textAlign: 'center' },
});
