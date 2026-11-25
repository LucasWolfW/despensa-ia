import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { usePantry } from '../context/PantryContext';
import { generatePlan, fallbackPlan, AiError } from '../services/gemini';
import { listPlans } from '../services/pantryRepository';
import { Button, Chips, EmptyState, Field, Loading, styles as ui } from '../components/ui';
import { expiryStatus } from '../utils/dates';

export default function PlanScreen({ navigation }) {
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
    navigation.navigate('PlanDetail', { plan, aiError, unsaved: true });
  }

  return (
    <View style={[ui.screen, { padding: 16 }]}>
      <View style={ui.card}>
        <Text style={ui.h2}>🍳 Plano anti-desperdício</Text>
        <Text style={[ui.muted, { marginBottom: 10 }]}>
          A IA monta refeições usando primeiro o que vence antes.
          {urgent.length ? ` Hoje você tem ${urgent.length} item(ns) vencendo em até 3 dias.` : ''}
        </Text>
        <Text style={ui.label}>Quantos dias?</Text>
        <Chips options={['1', '3', '5', '7']} value={days} onChange={setDays} />
        <Field style={{ marginTop: 10 }} placeholder="Preferências (opcional): vegetariano, sem lactose, rápido…" value={prefs} onChangeText={setPrefs} />
        {generating ? (
          <Loading text="Gerando plano…" />
        ) : (
          <Button title="Gerar plano com IA" onPress={onGenerate} disabled={!items.length} />
        )}
        {!items.length ? <Text style={[ui.muted, { marginTop: 8 }]}>Cadastre alimentos para gerar um plano.</Text> : null}
      </View>

      <Text style={[ui.h2, { marginTop: 18 }]}>Planos salvos</Text>
      {plans === null ? <Loading /> : (
        <FlatList
          data={plans}
          keyExtractor={(p) => p.id}
          contentContainerStyle={!plans.length ? { flexGrow: 1 } : undefined}
          ListEmptyComponent={<EmptyState emoji="📒" title={plansError || 'Nenhum plano salvo ainda'} text={plansError ? '' : 'Gere um plano e toque em Salvar.'} />}
          renderItem={({ item }) => (
            <Pressable onPress={() => navigation.navigate('PlanDetail', { plan: item })} style={[ui.card, { marginBottom: 8 }]}>
              <Text style={{ fontWeight: '700' }}>{item.title}</Text>
              <Text style={ui.muted}>{item.meals?.length || 0} refeição(ões) · {new Date(item.createdAt).toLocaleDateString('pt-BR')}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
