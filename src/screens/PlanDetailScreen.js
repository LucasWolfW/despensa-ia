import React, { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { savePlan, deletePlan } from '../services/pantryRepository';
import { Banner, Button, styles as ui } from '../components/ui';
import { colors } from '../theme';

export default function PlanDetailScreen({ route, navigation }) {
  const { plan, aiError, unsaved } = route.params;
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
          try { await deletePlan(user.uid, plan.id); navigation.goBack(); } catch { Alert.alert('Erro', 'Não foi possível excluir.'); }
        },
      },
    ]);
  }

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
