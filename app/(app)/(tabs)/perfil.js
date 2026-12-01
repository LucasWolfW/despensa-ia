import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';
import { usePantry } from '../../../src/context/PantryContext';
import { getPermissionStatus, requestPermission, rescheduleExpiryReminders } from '../../../src/services/notifications';
import { Banner, Button, SectionTitle, styles as ui } from '../../../src/components/ui';
import { colors } from '../../../src/theme';
import { useToast } from '../../../src/components/Toast';
import { monthKey } from '../../../src/services/userData';
import { expiryStatus } from '../../../src/utils/dates';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { items, stats } = usePantry();
  const [perm, setPerm] = useState('undetermined');
  const toast = useToast();
  const permRef = useRef(perm);

  // Lê a permissão e, se ela acabou de ser liberada (ex.: pelas configurações
  // do sistema), agenda os lembretes e avisa.
  const checkPermission = useCallback(async () => {
    try {
      const status = await getPermissionStatus();
      const before = permRef.current;
      permRef.current = status;
      setPerm(status);
      if (status === 'granted' && before === 'denied') {
        const n = await rescheduleExpiryReminders(items);
        toast.show(`Lembretes ativados: ${n} agendado(s).`);
      }
    } catch {
      // sem permissão legível: mantém o estado atual
    }
  }, [items, toast]);

  useFocusEffect(useCallback(() => { checkPermission(); }, [checkPermission]));

  // Quem libera a notificação nas configurações volta para o app sem trocar de
  // aba: sem isto a tela continuava dizendo "bloqueadas" até navegar.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') checkPermission(); });
    return () => sub.remove();
  }, [checkPermission]);

  const expired = items.filter((i) => expiryStatus(i.expiresAt).key === 'expired').length;
  const urgent = items.filter((i) => ['today', 'soon'].includes(expiryStatus(i.expiresAt).key)).length;

  async function enableNotifications() {
    try {
      const status = await requestPermission();
      permRef.current = status;
      setPerm(status);
      if (status === 'granted') {
        const n = await rescheduleExpiryReminders(items);
        toast.show(`Lembretes ativados: ${n} agendado(s) para o dia anterior ao vencimento.`);
      } else {
        toast.show('Sem permissão, os lembretes ficam desligados.', { tone: 'info' });
      }
    } catch {
      toast.show('Não foi possível ativar os lembretes neste aparelho.', { tone: 'error' });
    }
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ padding: 16 }}>
      <View style={ui.card}>
        <SectionTitle icon="person-circle-outline">{user?.displayName || 'Usuário'}</SectionTitle>
        <Text style={ui.muted}>{user?.email}</Text>
      </View>

      <View style={[ui.card, { marginTop: 12, flexDirection: 'row', justifyContent: 'space-around' }]}>
        <Stat n={items.length} label="itens" />
        <Stat n={urgent} label="vencendo" />
        <Stat n={expired} label="vencidos" />
      </View>

      <WastePanel stats={stats} />

      <View style={[ui.card, { marginTop: 12 }]}>
        <SectionTitle icon="notifications-outline">Lembretes de validade</SectionTitle>
        {perm === 'granted' ? (
          <Banner tone="ok" text="Ativados: você recebe um aviso às 9h do dia anterior ao vencimento." />
        ) : perm === 'denied' ? (
          <>
            <Banner tone="error" text="Notificações bloqueadas. O app continua funcionando, mas você não receberá avisos. Para ativar, libere nas configurações do sistema." />
            <Button title="Abrir configurações" variant="outline" onPress={() => Linking.openSettings()} />
          </>
        ) : (
          <Button title="Ativar lembretes" onPress={enableNotifications} />
        )}
      </View>

      <Button title="Sair" variant="danger" style={{ marginTop: 24 }} onPress={logout} />
      <Text style={[ui.muted, { textAlign: 'center', marginTop: 12, fontSize: 12 }]}>
        Despensa IA · dados de produtos: Open Food Facts (ODbL) · IA: Google Gemini
      </Text>
    </ScrollView>
  );
}

function Stat({ n, label }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{n}</Text>
      <Text style={ui.muted}>{label}</Text>
    </View>
  );
}

// Painel anti-desperdício: quanto foi usado a tempo x jogado fora no mês.
// "Usado" conta cada vez que o usuário registra que usou um item ainda na
// validade; "desperdiçado", o que foi jogado fora ou usado já vencido.
function WastePanel({ stats }) {
  const month = stats?.[monthKey()] || {};
  const used = month.used || 0;
  const wasted = month.wasted || 0;
  const total = used + wasted;
  const pct = total ? Math.round((used / total) * 100) : null;
  const all = Object.values(stats || {}).reduce((acc, m) => ({ used: acc.used + (m.used || 0), wasted: acc.wasted + (m.wasted || 0) }), { used: 0, wasted: 0 });
  const nome = new Date().toLocaleDateString('pt-BR', { month: 'long' });

  return (
    <View style={[ui.card, { marginTop: 12 }]}>
      <SectionTitle icon="leaf-outline">Anti-desperdício em {nome}</SectionTitle>
      {total ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 4 }}>
            <Text style={{ fontSize: 40, fontWeight: '800', color: colors.accent }}>{pct}%</Text>
            <Text style={[ui.muted, { marginLeft: 8 }]}>aproveitado</Text>
          </View>
          <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.errorBg, overflow: 'hidden', marginTop: 10, flexDirection: 'row' }}>
            <View style={{ width: `${pct}%`, backgroundColor: colors.accent }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
            <Text style={{ color: colors.accent, fontWeight: '700' }}>{used} usado(s) a tempo</Text>
            <Text style={{ color: colors.danger, fontWeight: '700' }}>{wasted} desperdiçado(s)</Text>
          </View>
          {all.used + all.wasted > total ? (
            <Text style={[ui.muted, { marginTop: 8, fontSize: 13 }]}>Desde o início: {all.used} usados · {all.wasted} desperdiçados</Text>
          ) : null}
        </>
      ) : (
        <Text style={ui.muted}>Registre o que você usa ("Usei" no item) e o que joga fora para ver quanto está aproveitando.</Text>
      )}
    </View>
  );
}
