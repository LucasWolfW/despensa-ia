import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { savePlan, deletePlan } from '../../src/services/pantryRepository';
import { Banner, Button, EmptyState, SectionTitle, styles as ui } from '../../src/components/ui';
import { useToast } from '../../src/components/Toast';
import { useDialog } from '../../src/components/Dialog';
import { colors } from '../../src/theme';
import { normName, usePantry } from '../../src/context/PantryContext';
import { pegar } from '../../src/services/handoff';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function PlanDetailScreen() {
  const { chave } = useLocalSearchParams();
  const { plan, aiError, unsaved } = pegar(chave) || {};
  const router = useRouter();
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(!unsaved);
  const toast = useToast();
  const dialog = useDialog();
  const { items, consume, addToShopping } = usePantry();
  const [doneMeals, setDoneMeals] = useState({});
  const [busyMeal, setBusyMeal] = useState(null);

  // Acha o item da despensa pelo nome que a IA usou (igual, ou um contém o outro).
  const findItem = (name) => {
    const n = normName(name);
    return items.find((i) => normName(i.name) === n)
      || items.find((i) => normName(i.name).includes(n) || n.includes(normName(i.name)));
  };

  // Desconta os ingredientes da refeição: 1 por unidade/pacote; peso e volume
  // contam como usados por inteiro. O que falta vai para a lista de compras.
  async function cooked(idx, meal) {
    setBusyMeal(idx);
    try {
      const done = [];
      for (const name of meal.uses || []) {
        const it = findItem(name);
        if (!it) continue;
        const n = ['un', 'pct'].includes(it.unit) ? 1 : Number(it.quantity);
        await consume(it, n);
        done.push(['un', 'pct'].includes(it.unit) ? `${it.name} (−1)` : it.name);
      }
      setDoneMeals((d) => ({ ...d, [idx]: true }));
      toast.show(done.length ? `Descontado da despensa: ${done.join(', ')}.` : 'Nenhum ingrediente desta refeição está na despensa.', { tone: done.length ? 'ok' : 'info' });
    } finally {
      setBusyMeal(null);
    }
  }

  function addMissing(meal) {
    addToShopping(meal.missing || []);
    toast.show(`${meal.missing.length} item(ns) na lista de compras.`);
  }

  async function onSave() {
    setSaving(true);
    try {
      await savePlan(user.uid, plan);
      setSaved(true);
      toast.show('Plano salvo.');
    } catch {
      toast.show('Não foi possível salvar o plano. Verifique a conexão.', { tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    const ok = await dialog.confirm({ title: 'Excluir plano?', message: 'O plano salvo será removido.', confirmText: 'Excluir', destructive: true });
    if (!ok) return;
    try { await deletePlan(user.uid, plan.id); router.back(); } catch { toast.show('Não foi possível excluir o plano.', { tone: 'error' }); }
  }


  // O plano vem da memória (handoff). Se o app foi recarregado, ele não está mais lá.
  if (!plan) return <EmptyState icon="book-outline" title="Plano não encontrado" text="Volte e abra o plano de novo." />;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ padding: 16 }}>
      {aiError ? <Banner text={`${aiError} Mostrando as prioridades da sua despensa sem IA.`} /> : null}
      <Text style={ui.h1}>{plan.title}</Text>
      {plan.meals.map((m, idx) => (
        <View key={idx} style={[ui.card, { marginTop: 12 }]}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{m.day}{m.minutes ? ` · ${m.minutes} min` : ''}</Text>
          <Text style={{ fontSize: 17, fontWeight: '700', marginVertical: 4, color: colors.text }}>{m.name}</Text>
          {m.uses?.length ? <Text style={ui.muted}>Usa da despensa: {m.uses.join(', ')}</Text> : null}
          {m.missing?.length ? <Text style={{ color: colors.danger, marginTop: 2 }}>Falta comprar: {m.missing.join(', ')}</Text> : null}
          {m.steps?.map((s, i) => <Text key={i} style={{ marginTop: 6, color: colors.text }}>{i + 1}. {s}</Text>)}
          <View style={{ gap: 8, marginTop: 12 }}>
            {/* Só em plano salvo: antes de salvar o usuário ainda está avaliando o plano. */}
            {saved && m.uses?.length ? (
              <Button
                title={doneMeals[idx] ? 'Feita ✓' : 'Fiz esta refeição'}
                variant={doneMeals[idx] ? 'outline' : 'primary'}
                disabled={!!doneMeals[idx]}
                loading={busyMeal === idx}
                onPress={() => cooked(idx, m)}
              />
            ) : null}
            {m.missing?.length ? <Button title="Faltantes para a lista de compras" variant="outline" onPress={() => addMissing(m)} /> : null}
          </View>
        </View>
      ))}
      {plan.tips?.length ? (
        <View style={[ui.card, { marginTop: 12, backgroundColor: colors.warnBg }]}>
          <SectionTitle icon="bulb-outline">Dicas</SectionTitle>
          {plan.tips.map((t, i) => <Text key={i} style={{ color: colors.text, marginTop: 4 }}>• {t}</Text>)}
        </View>
      ) : null}
      <View style={{ marginTop: 16, gap: 10 }}>
        {!saved ? <Button title="Salvar plano" onPress={onSave} loading={saving} /> : null}
        {saved && plan.id ? <Button title="Excluir plano" variant="danger" onPress={onDelete} /> : null}
        {saved && !plan.id ? <Text style={[ui.muted, { textAlign: 'center' }]}>Plano salvo ✓</Text> : null}
      </View>
    </ScrollView>
  );
}
