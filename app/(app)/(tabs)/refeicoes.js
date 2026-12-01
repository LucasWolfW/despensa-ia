import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { guardar } from '../../../src/services/handoff';
import { useAuth } from '../../../src/context/AuthContext';
import { usePantry } from '../../../src/context/PantryContext';
import { generatePlan, fallbackPlan, AiError } from '../../../src/services/gemini';
import { listPlans } from '../../../src/services/pantryRepository';
import { Button, Chips, EmptyState, Field, Loading, SectionTitle, styles as ui } from '../../../src/components/ui';
import { colors } from '../../../src/theme';
import { expiryStatus } from '../../../src/utils/dates';

export default function PlanScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { items } = usePantry();
  const [days, setDays] = useState('3');
  const [prefs, setPrefs] = useState('');
  const [generating, setGenerating] = useState(false);
  const [plans, setPlans] = useState(null); // null = carregando
  const [plansError, setPlansError] = useState('');

  const urgent = items.filter((i) => ['today', 'soon'].includes(expiryStatus(i.expiresAt).key));

  const loadPlans = useCallback(async () => {
    setPlansError('');
    try {
      setPlans(await listPlans(user.uid));
    } catch {
      setPlans([]);
      setPlansError('Não foi possível carregar os planos salvos.');
    }
  }, [user.uid]);

  useFocusEffect(useCallback(() => { loadPlans(); }, [loadPlans]));

  async function onGenerate() {
    setGenerating(true);
    let plan;
    let aiError = '';
    try {
      plan = await generatePlan(items, { days: Number(days), preferences: prefs.trim() });
    } catch (e) {
      aiError = e instanceof AiError ? e.message : 'Erro inesperado na IA.';
      plan = fallbackPlan(items, Number(days)); // o app continua útil sem a IA
    } finally {
      setGenerating(false);
    }
    router.push({ pathname: '/plano', params: { chave: guardar({ plan, aiError, unsaved: true }) } });
  }

  return (
    <View style={[ui.screen, { padding: 16 }]}>
      <View style={ui.card}>
        <SectionTitle icon="restaurant-outline">Plano anti-desperdício</SectionTitle>
        <Text style={[ui.muted, { marginBottom: 10 }]}>
          A IA monta refeições usando primeiro o que vence antes.
          {urgent.length ? ` Hoje você tem ${urgent.length} item(ns) vencendo em até 3 dias.` : ''}
        </Text>
        <Text style={ui.label}>Quantos dias?</Text>
        <Chips options={['1', '3', '5', '7']} value={days} onChange={setDays} />
        <Field style={{ marginTop: 10 }} placeholder="Preferências (opcional): vegetariano, sem lactose, rápido…" value={prefs} onChangeText={setPrefs} />
        <Button
          title="Gerar plano com IA"
          loading={generating}
          loadingText="A IA está montando seu plano…"
          onPress={onGenerate}
          disabled={!items.length}
        />
        {generating ? (
          <Text style={[ui.muted, { marginTop: 8, textAlign: 'center', fontSize: 13 }]}>
            Pode levar alguns segundos. Se a IA não responder, mostro as prioridades sem IA.
          </Text>
        ) : null}
        {!items.length ? <Text style={[ui.muted, { marginTop: 8 }]}>Cadastre alimentos para gerar um plano.</Text> : null}
      </View>

      <Text style={[ui.h2, { marginTop: 18 }]}>Planos salvos</Text>
      {plans === null ? <Loading /> : (
        <FlatList
          data={plans}
          keyExtractor={(p) => p.id}
          contentContainerStyle={!plans.length ? { flexGrow: 1 } : undefined}
          ListEmptyComponent={<EmptyState icon="book-outline" title={plansError || 'Nenhum plano salvo ainda'} text={plansError ? '' : 'Gere um plano e toque em Salvar.'} />}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push({ pathname: '/plano', params: { chave: guardar({ plan: item }) } })} style={[ui.card, { marginBottom: 8 }]}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{item.title}</Text>
              <Text style={ui.muted}>{item.meals?.length || 0} refeição(ões) · {new Date(item.createdAt).toLocaleDateString('pt-BR')}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
