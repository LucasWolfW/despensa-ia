import React, { useCallback, useState } from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';
import { usePantry } from '../../../src/context/PantryContext';
import { getPermissionStatus, requestPermission, rescheduleExpiryReminders } from '../../../src/services/notifications';
import { Banner, Button, styles as ui } from '../../../src/components/ui';
import { expiryStatus } from '../../../src/utils/dates';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { items } = usePantry();
  const [perm, setPerm] = useState('undetermined');

  useFocusEffect(useCallback(() => { getPermissionStatus().then(setPerm).catch(() => {}); }, []));

  const expired = items.filter((i) => expiryStatus(i.expiresAt).key === 'expired').length;
  const urgent = items.filter((i) => ['today', 'soon'].includes(expiryStatus(i.expiresAt).key)).length;

  async function enableNotifications() {
    const status = await requestPermission();
    setPerm(status);
    if (status === 'granted') {
      const n = await rescheduleExpiryReminders(items);
      Alert.alert('Lembretes ativados', `${n} lembrete(s) agendado(s) para o dia anterior ao vencimento.`);
    }
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ padding: 16 }}>
      <View style={ui.card}>
        <Text style={ui.h2}>👤 {user?.displayName || 'Usuário'}</Text>
        <Text style={ui.muted}>{user?.email}</Text>
      </View>

      <View style={[ui.card, { marginTop: 12, flexDirection: 'row', justifyContent: 'space-around' }]}>
        <Stat n={items.length} label="itens" />
        <Stat n={urgent} label="vencendo" />
        <Stat n={expired} label="vencidos" />
      </View>

      <View style={[ui.card, { marginTop: 12 }]}>
        <Text style={ui.h2}>🔔 Lembretes de validade</Text>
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
      <Text style={{ fontSize: 24, fontWeight: '800' }}>{n}</Text>
      <Text style={ui.muted}>{label}</Text>
    </View>
  );
}
