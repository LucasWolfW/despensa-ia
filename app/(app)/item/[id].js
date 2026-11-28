import React, { useLayoutEffect, useState } from 'react';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { Alert, ScrollView, Text, View } from 'react-native';
import { usePantry } from '../../../src/context/PantryContext';
import { Button, EmptyState, styles as ui } from '../../../src/components/ui';
import { expiryStatus, isoToBR } from '../../../src/utils/dates';
import { LOCATIONS } from '../../../src/utils/items';

function Row({ label, value }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
      <Text style={ui.muted}>{label}</Text>
      <Text style={{ fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
}

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams(); // parâmetro da rota /item/[id]
  const router = useRouter();
  const navigation = useNavigation();
  const { getItem, saveItem, deleteItem } = usePantry();
  const item = getItem(id);
  const [busy, setBusy] = useState(false);

  useLayoutEffect(() => {
    if (item) navigation.setOptions({ title: item.name });
  }, [navigation, item]);

  if (!item) return <EmptyState emoji="🗑️" title="Item não encontrado" text="Ele pode ter sido excluído." />;

  const st = expiryStatus(item.expiresAt);
  const sourceLabel = { manual: 'Manual', ia: 'IA (foto/texto)', barcode: 'Código de barras' }[item.source];

  async function consume(amount) {
    setBusy(true);
    try {
      const q = Math.max(0, +(item.quantity - amount).toFixed(3));
      if (q === 0) {
        await deleteItem(item.id);
        router.back();
      } else {
        await saveItem({ ...item, quantity: q });
      }
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Excluir item', `Excluir "${item.name}" da despensa?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir', style: 'destructive',
        onPress: async () => { await deleteItem(item.id); router.back(); },
      },
    ]);
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ padding: 16 }}>
      <View style={[ui.card, { borderLeftWidth: 6, borderLeftColor: st.color }]}>
        <Text style={ui.h1}>{item.name}</Text>
        <Text style={{ color: st.color, fontWeight: '700', marginTop: 4 }}>{st.label}</Text>
        <View style={{ height: 12 }} />
        <Row label="Quantidade" value={`${item.quantity} ${item.unit}`} />
        <Row label="Validade" value={`${isoToBR(item.expiresAt)}${item.estimated ? ' (estimada)' : ''}`} />
        <Row label="Local" value={LOCATIONS.find((l) => l.key === item.location)?.label} />
        <Row label="Categoria" value={item.category} />
        <Row label="Cadastrado por" value={sourceLabel} />
        {item.barcode ? <Row label="Código de barras" value={item.barcode} /> : null}
        {item.notes ? <Row label="Observações" value={item.notes} /> : null}
      </View>
      <View style={{ gap: 10, marginTop: 16 }}>
        <Button title={`Consumi 1 ${item.unit}`} onPress={() => consume(1)} loading={busy} />
        <Button title="Consumi tudo" variant="outline" onPress={() => consume(item.quantity)} disabled={busy} />
        <Button title="Editar" variant="outline" onPress={() => router.push({ pathname: '/item/form', params: { id: item.id } })} />
        <Button title="Excluir" variant="danger" onPress={confirmDelete} />
      </View>
    </ScrollView>
  );
}
