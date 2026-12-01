import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { usePantry } from '../../src/context/PantryContext';
import { extractItems, naiveParse, AiError } from '../../src/services/gemini';
import { Banner, Button, Chips, DateField, EmptyState, Field, Loading, styles as ui } from '../../src/components/ui';
import { useToast } from '../../src/components/Toast';
import { isoToBR } from '../../src/utils/dates';
import { LOCATIONS, UNITS, fmtQty } from '../../src/utils/items';
import { colors } from '../../src/theme';
import { pegar } from '../../src/services/handoff';
import { useLocalSearchParams, useRouter } from 'expo-router';

// A IA PROPÕE, o usuário DECIDE: nada é salvo sem revisão (ver ADR-03).
export default function AiReviewScreen() {
  const { chave } = useLocalSearchParams();
  const { imageBase64, imageUri, text } = pegar(chave) || {};
  const router = useRouter();
  const { saveMany } = usePantry();
  const [state, setState] = useState('loading'); // loading | ready | error
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState({});
  const [warning, setWarning] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null); // { index, draft }
  const toast = useToast();

  const run = useCallback(async () => {
    setState('loading'); setWarning('');
    try {
      const result = await extractItems({ imageBase64, text });
      setItems(result);
      setSelected(Object.fromEntries(result.map((_, i) => [i, true])));
      setState('ready');
    } catch (e) {
      const msg = e instanceof AiError ? e.message : 'Erro inesperado na IA.';
      // Fallback: texto livre ainda pode ser separado por vírgulas sem IA.
      if (text) {
        const basic = naiveParse(text);
        setItems(basic);
        setSelected(Object.fromEntries(basic.map((_, i) => [i, true])));
        setWarning(`${msg} Separei sua lista sem IA — confira quantidades e validades.`);
        setState('ready');
      } else {
        setWarning(msg);
        setState('error');
      }
    }
  }, [imageBase64, text]);

  useEffect(() => { run(); }, [run]);

  async function onSave() {
    const chosen = items.filter((_, i) => selected[i]);
    if (!chosen.length) return;
    setSaving(true);
    try {
      const { merged } = await saveMany(chosen);
      toast.show(merged ? `Itens salvos. ${merged} repetido(s) somado(s) a itens que já existiam.` : 'Itens salvos na despensa.');
      router.dismissTo('/');
    } finally {
      setSaving(false);
    }
  }

  if (state === 'loading') return <Loading text={imageBase64 ? 'A IA está analisando a foto…' : 'A IA está interpretando sua lista…'} />;
  if (state === 'error') {
    return (
      <EmptyState
        icon="cloud-offline-outline"
        title="Não consegui analisar"
        text={`${warning}\nVocê pode tentar de novo ou cadastrar manualmente.`}
        action={(
          <View style={{ gap: 10, alignSelf: 'stretch' }}>
            <Button title="Tentar novamente" onPress={run} />
            <Button title="Cadastrar manualmente" variant="outline" onPress={() => router.replace('/item/form')} />
          </View>
        )}
      />
    );
  }

  const count = Object.values(selected).filter(Boolean).length;

  return (
    <View style={[ui.screen, { padding: 16 }]}>
      {warning ? <Banner text={warning} /> : null}
      {imageUri ? <Image source={{ uri: imageUri }} style={{ height: 120, borderRadius: 12, marginBottom: 12 }} resizeMode="cover" /> : null}
      <Text style={ui.h2}>Encontrei {items.length} item(ns). Revise antes de salvar:</Text>
      <FlatList
        data={items}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={!items.length ? { flexGrow: 1 } : { paddingBottom: 12 }}
        ListEmptyComponent={<EmptyState icon="help-circle-outline" title="Nenhum alimento identificado" text="Tente outra foto, com mais luz e os rótulos visíveis." />}
        renderItem={({ item, index }) => {
          const on = !!selected[index];
          return (
            <View style={[ui.card, { marginBottom: 8, flexDirection: 'row', alignItems: 'center', opacity: on ? 1 : 0.5 }]}>
              <Pressable
                onPress={() => setSelected((s) => ({ ...s, [index]: !on }))}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={{ width: 28, height: 28, borderRadius: 6, borderWidth: 2, borderColor: colors.primary, marginRight: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : 'transparent', borderColor: colors.accent }}
              >
                {on ? <Text style={{ color: colors.onAccent, fontWeight: '900' }}>✓</Text> : null}
              </Pressable>
              <Pressable
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
                onPress={() => setEditing({ index, draft: { ...item, quantity: String(item.quantity) } })}
                accessibilityRole="button"
                accessibilityLabel={`Editar ${item.name}`}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', fontSize: 16, color: colors.text }}>{item.name}</Text>
                  <Text style={ui.muted}>
                    {fmtQty(item.quantity)} {item.unit} · {LOCATIONS.find((l) => l.key === item.location)?.label} · vence {isoToBR(item.expiresAt)}{item.estimated ? ' (estimado)' : item.confirmed ? '' : ' (lida na foto, confira)'}
                  </Text>
                </View>
                <Ionicons name="create-outline" size={22} color={colors.accent} style={{ marginLeft: 8 }} />
              </Pressable>
            </View>
          );
        }}
      />
      <Text style={[ui.muted, { fontSize: 12, marginBottom: 8 }]}>
        Toque em um item para corrigir nome, quantidade, local ou validade antes de salvar.
      </Text>
      <Button title={`Salvar ${count} item(ns)`} onPress={onSave} loading={saving} disabled={!count} />
      <EditSheet
        editing={editing}
        onClose={() => setEditing(null)}
        onChange={(draft) => setEditing((e) => ({ ...e, draft }))}
        onSave={() => {
          const { index, draft } = editing;
          const q = Number(String(draft.quantity).replace(',', '.'));
          if (!draft.name.trim() || !Number.isFinite(q) || q <= 0) return;
          const original = items[index];
          setItems((list) => list.map((it, i) => (i === index ? {
            ...draft,
            name: draft.name.trim(),
            quantity: q,
            // data mexida pelo usuário deixa de ser "estimada" ou "a conferir"
            estimated: draft.expiresAt === original.expiresAt ? original.estimated : false,
            confirmed: true,
          } : it)));
          setEditing(null);
        }}
      />
    </View>
  );
}

// Editor de um item da revisão, em uma folha que sobe da parte de baixo.
function EditSheet({ editing, onClose, onChange, onSave }) {
  const d = editing?.draft;
  const set = (k) => (v) => onChange({ ...d, [k]: v });
  return (
    <Modal visible={!!editing} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(10,22,14,0.6)' }} onPress={onClose} accessibilityLabel="Fechar" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ backgroundColor: colors.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: colors.border, maxHeight: 600 }}>
          {d ? (
            <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
              <Text style={[ui.h2, { marginBottom: 12 }]}>Editar item</Text>
              <Field label="Nome" value={d.name} onChangeText={set('name')} />
              <Field label="Quantidade" value={d.quantity} onChangeText={set('quantity')} keyboardType="decimal-pad" />
              <Chips options={UNITS} value={d.unit} onChange={set('unit')} />
              <Text style={[ui.label, { marginTop: 14 }]}>Onde guardar</Text>
              <Chips options={LOCATIONS} value={d.location} onChange={set('location')} />
              <DateField style={{ marginTop: 14 }} label="Validade" value={d.expiresAt} onChange={set('expiresAt')} />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                <Button title="Cancelar" variant="outline" onPress={onClose} style={{ flex: 1 }} />
                <Button title="Aplicar" onPress={onSave} style={{ flex: 1 }} />
              </View>
            </ScrollView>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
