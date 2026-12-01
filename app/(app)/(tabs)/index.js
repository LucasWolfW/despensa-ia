import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, View, Pressable } from 'react-native';
import { usePantry } from '../../../src/context/PantryContext';
import ItemCard from '../../../src/components/ItemCard';
import AddFab from '../../../src/components/AddFab';
import { Banner, Button, Chips, EmptyState, ErrorState, Field, Loading, styles as ui } from '../../../src/components/ui';
import { expiryStatus } from '../../../src/utils/dates';
import { colors } from '../../../src/theme';
import { useRouter } from 'expo-router';

const FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'urgent', label: 'Vencendo' },
  { key: 'expired', label: 'Vencidos' },
  { key: 'geladeira', label: 'Geladeira' },
  { key: 'freezer', label: 'Freezer' },
  { key: 'armario', label: 'Armário' },
];

export default function PantryScreen() {
  const router = useRouter();
  const { items, status, error, offline, refresh } = usePantry();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const visible = useMemo(() => items.filter((i) => {
    const st = expiryStatus(i.expiresAt).key;
    if (search && !i.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'urgent') return ['today', 'soon'].includes(st);
    if (filter === 'expired') return st === 'expired';
    if (['geladeira', 'freezer', 'armario'].includes(filter)) return i.location === filter;
    return true;
  }), [items, filter, search]);

  const urgentCount = items.filter((i) => ['today', 'soon'].includes(expiryStatus(i.expiresAt).key)).length;

  async function onRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  if (status === 'loading') return <Loading text="Carregando sua despensa…" />;
  if (status === 'error') return <ErrorState text={error} onRetry={refresh} />;

  return (
    <View style={[ui.screen, { padding: 16 }]}>
      {offline ? <Banner text="Você está offline. As alterações serão sincronizadas quando a conexão voltar." /> : null}
      {urgentCount > 0 ? (
        <Pressable onPress={() => router.push('/refeicoes')}>
          <Banner tone="ok" icon="alarm-outline" text={`${urgentCount} item(ns) vencendo nos próximos 3 dias. Toque para gerar um plano de refeições com eles.`} />
        </Pressable>
      ) : null}
      <Field placeholder="Buscar alimento…" value={search} onChangeText={setSearch} style={{ marginBottom: 8 }} />
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      <FlatList
        style={{ marginTop: 12 }}
        data={visible}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <ItemCard item={item} onPress={() => router.push(`/item/${item.id}`)} />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        contentContainerStyle={visible.length ? { paddingBottom: 90 } : { flexGrow: 1 }}
        ListEmptyComponent={
          items.length ? (
            <EmptyState icon="search-outline" title="Nada encontrado" text="Nenhum item com esse filtro." />
          ) : (
            <EmptyState
              title="Sua despensa está vazia"
              text="Fotografe suas compras e a IA cadastra tudo para você."
              action={<Button title="Adicionar alimentos" onPress={() => router.push('/adicionar')} />}
            />
          )
        }
      />
      <AddFab
        actions={[
          { key: 'foto', label: 'Foto das compras (IA)', icon: 'camera', onPress: () => router.push({ pathname: '/camera', params: { modo: 'foto' } }) },
          { key: 'codigo', label: 'Código de barras', icon: 'barcode-outline', onPress: () => router.push({ pathname: '/camera', params: { modo: 'codigo' } }) },
          { key: 'manual', label: 'Manual', icon: 'create-outline', onPress: () => router.push('/item/form') },
        ]}
      />
    </View>
  );
}
