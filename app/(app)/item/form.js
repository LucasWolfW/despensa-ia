import React, { useLayoutEffect, useState } from 'react';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { pegar } from '../../../src/services/handoff';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { usePantry } from '../../../src/context/PantryContext';
import { Button, Chips, Field, styles as ui } from '../../../src/components/ui';
import { CATEGORIES, LOCATIONS, UNITS, sanitizeItem } from '../../../src/utils/items';
import { addDays, brToISO, isoToBR, todayISO } from '../../../src/utils/dates';
import { colors } from '../../../src/theme';

// Usada para CRIAR (sem id), EDITAR (params.id) e para completar um item
// vindo do código de barras (params.chave, ver src/services/handoff.js).
export default function ItemFormScreen() {
  const { id, chave } = useLocalSearchParams();
  const prefill = pegar(chave);
  const router = useRouter();
  const navigation = useNavigation();
  const { getItem, saveItem } = usePantry();
  const existing = id ? getItem(id) : null;
  const base = existing || prefill || {};

  const [form, setForm] = useState({
    name: base.name || '',
    quantity: String(base.quantity ?? 1),
    unit: base.unit || 'un',
    location: base.location || 'geladeira',
    category: base.category || 'Outros',
    expiry: isoToBR(base.expiresAt || addDays(todayISO(), 7)),
    notes: base.notes || '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useLayoutEffect(() => {
    navigation.setOptions({ title: existing ? 'Editar item' : 'Novo item' });
  }, [navigation, existing]);

  async function onSave() {
    const { item, errors: e } = sanitizeItem({
      ...base,
      ...form,
      expiresAt: brToISO(form.expiry) || '',
      source: base.source || 'manual',
    });
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true); setSaveError('');
    try {
      await saveItem({ ...item, id: existing?.id, createdAt: existing?.createdAt, estimated: false });
      router.back();
    } catch {
      setSaveError('Não foi possível salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Field label="Nome" value={form.name} onChangeText={set('name')} error={errors.name} placeholder="Ex.: Leite integral" />
        <Field label="Quantidade" value={form.quantity} onChangeText={set('quantity')} error={errors.quantity} keyboardType="decimal-pad" />
        <Text style={ui.label}>Unidade</Text>
        <Chips options={UNITS} value={form.unit} onChange={set('unit')} />
        <Text style={[ui.label, { marginTop: 14 }]}>Onde está guardado</Text>
        <Chips options={LOCATIONS} value={form.location} onChange={set('location')} />
        <Field
          style={{ marginTop: 14 }}
          label="Validade (dd/mm/aaaa)"
          value={form.expiry}
          onChangeText={set('expiry')}
          error={errors.expiresAt}
          keyboardType="numbers-and-punctuation"
          placeholder="31/12/2026"
        />
        <Text style={ui.label}>Categoria</Text>
        <Chips options={CATEGORIES} value={form.category} onChange={set('category')} />
        <Field style={{ marginTop: 14 }} label="Observações" value={form.notes} onChangeText={set('notes')} multiline />
        {saveError ? <Text style={{ color: colors.danger, marginBottom: 8 }}>{saveError}</Text> : null}
        <Button title="Salvar" onPress={onSave} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
