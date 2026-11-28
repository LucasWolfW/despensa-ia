import React, { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { savePlan, deletePlan } from '../../src/services/pantryRepository';
import { Banner, Button, EmptyState, styles as ui } from '../../src/components/ui';
import { colors } from '../../src/theme';
import { pegar } from '../../src/services/handoff';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function PlanDetailScreen() {
  const { chave } = useLocalSearchParams();
  const { plan, aiError, unsaved } = pegar(chave) || {};
  const router = useRouter();
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(!unsaved);

  async function onSave() {
    setSaving(true);
    try {
      await savePlan(user.uid, plan);
      setSaved(true);
    } catch {
      Alert.alert('Erro', 'Não foi possível salvar o plano. Verifique a conexão.');
    } finally {
      setSaving(false);
    }
  }

  function onDelete() {
    Alert.alert('Excluir plano', 'Deseja excluir este plano?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir', style: 'destructive',
        onPress: async () => {
          try { await deletePlan(user.uid, plan.id); router.back(); } catch { Alert.alert('Erro', 'Não foi possível excluir.'); }
        },
      },
    ]);
  }

  // O plano vem da memória (handoff). Se o app foi recarregado, ele não está mais lá.
  if (!plan) return <EmptyState emoji="📒" title="Plano não encontrado" text="Volte e abra o plano de novo." />;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ padding: 16 }}>
      {aiError ? <Banner text={`${aiError} Mostrando as prioridades da sua despensa sem IA.`} /> : null}
      <Text style={ui.h1}>{plan.title}</Text>
      {plan.meals.map((m, idx) => (
        <View key={idx} style={[ui.card, { marginTop: 12 }]}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{m.day}{m.minutes ? ` · ${m.minutes} min` : ''}</Text>
          <Text style={{ fontSize: 17, fontWeight: '700', marginVertical: 4 }}>{m.name}</Text>
          {m.uses?.length ? <Text style={ui.muted}>Usa da despensa: {m.uses.join(', ')}</Text> : null}
          {m.missing?.length ? <Text style={{ color: colors.danger, marginTop: 2 }}>Falta comprar: {m.missing.join(', ')}</Text> : null}
          {m.steps?.map((s, i) => <Text key={i} style={{ marginTop: 6 }}>{i + 1}. {s}</Text>)}
        </View>
      ))}
      {plan.tips?.length ? (
        <View style={[ui.card, { marginTop: 12, backgroundColor: '#fffbea' }]}>
          <Text style={{ fontWeight: '700', marginBottom: 4 }}>💡 Dicas</Text>
          {plan.tips.map((t, i) => <Text key={i}>• {t}</Text>)}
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
