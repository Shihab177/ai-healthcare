import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Text } from 'react-native-paper';

import { Icon } from '@/components/icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { Doctor } from '@/lib/mock-data';
import { spacing } from '@/theme';

export function DoctorCard({ doctor, onPress, onBook }: { doctor: Doctor; onPress?: () => void; onBook?: () => void }) {
  const { colors } = useAppTheme();

  return (
    <Card
      mode="outlined"
      onPress={onPress}
      accessibilityLabel={`${doctor.name}, ${doctor.specialty}. Open profile`}
      style={{ borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
      <Card.Content style={styles.content}>
        <View style={styles.top}>
          <Avatar.Text
            size={52}
            label={doctor.initials}
            style={{ backgroundColor: colors.primaryContainer }}
            color={colors.onPrimaryContainer}
          />
          <View style={styles.info}>
            <Text variant="titleMedium" style={styles.name}>
              {doctor.name}
            </Text>
            <Text variant="bodyMedium" style={{ color: colors.primary }}>
              {doctor.specialty}
            </Text>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }} numberOfLines={1}>
              {doctor.hospital}
            </Text>
          </View>
        </View>

        <View style={styles.meta}>
          <Meta icon="star" text={`${doctor.rating} (${doctor.reviews})`} />
          <Meta icon="briefcase-outline" text={`${doctor.experienceYears} yrs`} />
          <Meta icon={doctor.video ? 'video-outline' : 'hospital-building'} text={doctor.video ? 'Video' : 'In-person'} />
        </View>

        <View style={[styles.footer, { borderTopColor: colors.outlineVariant }]}>
          <View>
            <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
              Next available
            </Text>
            <Text variant="labelLarge">{doctor.nextSlot}</Text>
          </View>
          <View style={styles.footerRight}>
            <Text variant="titleSmall">৳{doctor.fee}</Text>
            <Button mode="contained" compact onPress={onBook} accessibilityLabel={`Book ${doctor.name}`}>
              Book
            </Button>
          </View>
        </View>
      </Card.Content>
    </Card>
  );
}

function Meta({ icon, text }: { icon: React.ComponentProps<typeof Icon>['name']; text: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.metaItem}>
      <Icon name={icon} size={15} color={colors.onSurfaceVariant} />
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  top: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  info: { flex: 1, gap: 1 },
  name: { fontWeight: '600' },
  meta: { flexDirection: 'row', gap: spacing.lg },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
  },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
