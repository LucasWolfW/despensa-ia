import React, { useLayoutEffect, useState } from 'react';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { usePantry } from '../../../src/context/PantryContext';
import { Button, EmptyState, styles as ui } from '../../../src/components/ui';
import { colors } from '../../../src/theme';
import { useToast } from '../../../src/components/Toast';
import { useDialog } from '../../../src/components/Dialog';
import { expiryStatus, isoToBR } from '../../../src/utils/dates';
import { LOCATIONS, fmtQty } from '../../../src/utils/items';

function Row({ label, value }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
      <Text style={ui.muted}>{label}</Text>
      <Text style={{ fontWeight: '600', flexShrink: 1, textAlign: 'right', color: colors.text }}>{value}</Text>
    </View>
  );
}

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams(); // parâmetro da rota /item/[id]
  const router = useRouter();
  const navigation = useNavigation();
  const { getItem, deleteItem, consume, discard } = usePantry();
  const item = getItem(id);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState(null);
  const toast = useToast();
  const dialog = useDialog();

  useLayoutEffect(() => {
    if (item) navigation.setOptions({ title: item.name });
  }, [navigation, item]);

  if (!item) return <EmptyState icon="trash-outline" title="Item não encontrado" text="Ele pode ter sido excluído." />;

  const st = expiryStatus(item.expiresAt);
  const sourceLabel = { manual: 'Manual', ia: 'IA (foto/texto)', barcode: 'Código de barras' }[item.source];

  // Passo do seletor: 1 para unidades e pacotes; 100 para g/ml; 0,5 para kg/L.
  const step = ['g', 'ml'].includes(item.unit) ? 100 : ['kg', 'L'].includes(item.unit) ? 0.5 : 1;
  const qty = Number(item.quantity);
  const amt = Math.min(amount ?? step, qty);

  async function use(n) {
    setBusy(true);
    try {
      const res = await consume(item, n);
      if (res.finished) {
        toast.show(`${item.name} acabou e foi para a lista de compras.`);
        router.back();
      } else {
        toast.show(`Usou ${fmtQty(n)} ${item.unit}. Restam ${fmtQty(res.left)} ${item.unit}.`);
        setAmount(null);
      }
    } finally {
      setBusy(false);
    }
  }

  async function confirmDiscard() {
    const ok = await dialog.confirm({
      title: 'Jogar fora?',
      message: `"${item.name}" estragou ou venceu? Ele sai da despensa e conta como desperdício no painel.`,
      confirmText: 'Jogar fora', destructive: true, icon: 'leaf-outline',
    });
    if (!ok) return;
    await discard(item);
    toast.show('Registrado como desperdício.', { tone: 'info' });
    router.back();
  }

  async function confirmDelete() {
    const ok = await dialog.confirm({
      title: 'Excluir item?',
      message: `"${item.name}" sai da despensa sem contar no painel. Use para corrigir um cadastro errado.`,
      confirmText: 'Excluir', destructive: true,
    });
    if (!ok) return;
    await deleteItem(item.id);
    router.back();
  }


  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ padding: 16 }}>
      <View style={[ui.card, { borderLeftWidth: 6, borderLeftColor: st.color }]}>
        <Text style={ui.h1}>{item.name}</Text>
        <Text style={{ color: st.color, fontWeight: '700', marginTop: 4 }}>{st.label}</Text>
        <View style={{ height: 12 }} />
        <Row label="Quantidade" value={`${fmtQty(item.quantity)} ${item.unit}`} />
        <Row label="Validade" value={`${isoToBR(item.expiresAt)}${item.estimated ? ' (estimada)' : ''}`} />
        <Row label="Local" value={LOCATIONS.find((l) => l.key === item.location)?.label} />
        <Row label="Categoria" value={item.category} />
        <Row label="Cadastrado por" value={sourceLabel} />
        {item.barcode ? <Row label="Código de barras" value={item.barcode} /> : null}
        {item.notes ? <Row label="Observações" value={item.notes} /> : null}
      </View>
      <View style={{ gap: 10, marginTop: 16 }}>
        <View style={[ui.card, { gap: 12 }]}>
          <Text style={ui.label}>Quanto você usou?</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
            <Stepper icon="remove" onPress={() => setAmount(Math.max(step, +(amt - step).toFixed(3)))} disabled={amt <= step} />
            <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text, minWidth: 110, textAlign: 'center' }}>{fmtQty(amt)} {item.unit}</Text>
            <Stepper icon="add" onPress={() => setAmount(Math.min(qty, +(amt + step).toFixed(3)))} disabled={amt >= qty} />
          </View>
          <Button title={`Usei ${fmtQty(amt)} ${item.unit}`} onPress={() => use(amt)} loading={busy} />
          <Button title="Acabou (usei tudo)" variant="outline" onPress={() => use(qty)} disabled={busy} />
        </View>
        <Button title="Joguei fora" variant="outline" onPress={confirmDiscard} disabled={busy} />
        <Button title="Editar" variant="outline" onPress={() => router.push({ pathname: '/item/form', params: { id: item.id } })} />
        <Button title="Excluir" variant="danger" onPress={confirmDelete} />
      </View>
    </ScrollView>
  );
}

function Stepper({ icon, onPress, disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={icon === 'add' ? 'Aumentar' : 'Diminuir'}
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }}
    >
      <Ionicons name={icon} size={26} color={colors.onAccent} />
    </Pressable>
  );
}
