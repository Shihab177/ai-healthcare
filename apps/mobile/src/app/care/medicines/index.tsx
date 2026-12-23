import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Divider, List, Searchbar, Text } from 'react-native-paper';

import { EmptyState, ErrorNotice } from '@/components/request-state';
import { Group, SubScreen } from '@/components/sub-screen';
import { useAppTheme } from '@/hooks/use-app-theme';
import { api } from '@/lib/api/endpoints';
import { useRequest } from '@/lib/use-request';
import { spacing } from '@/theme';

export default function MedicineSearchScreen() {
  const { colors } = useAppTheme();
  const [query, setQuery] = useState('');
  const search = useRequest(api.searchMedicines);
  const runSearch = search.run;
  const q = query.trim();

  // search as the user types, after a short pause
  useEffect(() => {
    if (q.length < 2) return;
    const timer = setTimeout(() => void runSearch(q), 300);
    return () => clearTimeout(timer);
  }, [q, runSearch]);

  const open = (id: string, brand?: string) =>
    router.push({ pathname: '/care/medicines/[id]', params: brand ? { id, brand } : { id } });
  const data = q.length >= 2 ? search.data : null;
  const empty = data && data.brands.length === 0 && data.generics.length === 0;

  return (
    <SubScreen>
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        Search a medicine by brand (e.g. Napa) or generic name (e.g. Paracetamol) to read what it is for and how to take
        it safely, in simple words.
      </Text>
      <Searchbar
        placeholder="Medicine name"
        value={query}
        onChangeText={setQuery}
        loading={search.loading}
        autoFocus
        style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant }}
        elevation={0}
      />

      {search.error ? <ErrorNotice message={search.error} onRetry={() => search.run(q)} /> : null}

      {data?.brands.length ? (
        <Group label="Brands">
          {data.brands.map((b, i) => (
            <View key={b.id}>
              {i ? <Divider /> : null}
              <List.Item
                title={`${b.brandName}${b.strength ? ` ${b.strength}` : ''}`}
                description={[b.generic.name, b.dosageForm, b.manufacturer].filter(Boolean).join(' · ')}
                left={(p) => <List.Icon {...p} icon="pill" color={colors.primary} />}
                right={(p) => <List.Icon {...p} icon="chevron-right" />}
                onPress={() => open(b.generic.id, b.id)}
              />
            </View>
          ))}
        </Group>
      ) : null}

      {data?.generics.length ? (
        <Group label="Generic names">
          {data.generics.map((g, i) => (
            <View key={g.id}>
              {i ? <Divider /> : null}
              <List.Item
                title={g.name}
                description={g.drugClass ?? undefined}
                left={(p) => <List.Icon {...p} icon="flask-outline" color={colors.primary} />}
                right={(p) => <List.Icon {...p} icon="chevron-right" />}
                onPress={() => open(g.id)}
              />
            </View>
          ))}
        </Group>
      ) : null}

      {empty ? (
        <EmptyState icon="pill-off" title="No medicine found" body="Check the spelling, or try the generic name." />
      ) : null}
      {q.length < 2 ? (
        <View style={styles.hint}>
          <EmptyState icon="pill" title="Type at least 2 letters" />
        </View>
      ) : null}
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: -spacing.lg },
});
