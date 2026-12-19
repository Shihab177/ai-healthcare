import { useState } from 'react';
import { View } from 'react-native';
import { Divider, List, Switch } from 'react-native-paper';

import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';

type Key = 'appointments' | 'medicines' | 'reports' | 'messages' | 'tips' | 'sms' | 'email';

const groups: { label: string; items: { key: Key; title: string; description: string; icon: string }[] }[] = [
  {
    label: 'Notify me about',
    items: [
      { key: 'appointments', title: 'Appointments', description: 'Reminders 1 hour and 1 day before', icon: 'calendar-clock' },
      { key: 'medicines', title: 'Medicine reminders', description: 'At each dose time', icon: 'pill' },
      { key: 'reports', title: 'Reports & results', description: 'When a lab report or AI explanation is ready', icon: 'file-document-outline' },
      { key: 'messages', title: 'Doctor messages', description: 'Replies and follow-up notes', icon: 'message-text-outline' },
      { key: 'tips', title: 'Health tips', description: 'Occasional tips, at most once a week', icon: 'lightbulb-on-outline' },
    ],
  },
  {
    label: 'Also send by',
    items: [
      { key: 'sms', title: 'SMS', description: 'Appointment reminders only', icon: 'message-processing-outline' },
      { key: 'email', title: 'Email', description: 'Receipts and monthly summary', icon: 'email-outline' },
    ],
  },
];

export default function NotificationsScreen() {
  const { colors } = useAppTheme();
  const [on, setOn] = useState<Record<Key, boolean>>({
    appointments: true,
    medicines: true,
    reports: true,
    messages: true,
    tips: false,
    sms: true,
    email: false,
  });

  return (
    <SubScreen>
      {groups.map((g) => (
        <Group key={g.label} label={g.label}>
          {g.items.map((it, i) => (
            <View key={it.key}>
              {i > 0 ? <Divider /> : null}
              <List.Item
                title={it.title}
                description={it.description}
                left={(p) => <List.Icon {...p} icon={it.icon} color={colors.primary} />}
                right={() => (
                  <Switch value={on[it.key]} onValueChange={(v) => setOn((s) => ({ ...s, [it.key]: v }))} accessibilityLabel={it.title} />
                )}
              />
            </View>
          ))}
        </Group>
      ))}
    </SubScreen>
  );
}
