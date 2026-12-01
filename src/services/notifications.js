import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { parseISO } from '../utils/dates';

// RECURSO NATIVO: notificações locais lembrando 1 dia antes do vencimento (às 9h).
// Se o usuário negar a permissão, o app segue funcionando e mostra um aviso
// no Perfil explicando como reativar (tratamento exigido no enunciado).

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function getPermissionStatus() {
  const { status } = await Notifications.getPermissionsAsync();
  return status; // 'granted' | 'denied' | 'undetermined'
}

export async function requestPermission() {
  if (Platform.OS === 'android') {
    // No Expo Go o canal às vezes falha (módulo nativo indisponível). Sem canal
    // o Android usa o padrão, então seguimos em vez de travar o botão.
    try {
      await Notifications.setNotificationChannelAsync('validade', {
        name: 'Validade dos alimentos',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    } catch (e) {
      console.log('Canal de notificação indisponível:', e?.message);
    }
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return 'granted';
  if (current.status === 'denied' && !current.canAskAgain) return 'denied';
  const { status } = await Notifications.requestPermissionsAsync();
  return status;
}

// Reagenda todos os lembretes a partir da lista atual (idempotente).
export async function rescheduleExpiryReminders(items) {
  try {
    if ((await getPermissionStatus()) !== 'granted') return 0;
    await Notifications.cancelAllScheduledNotificationsAsync();
    const now = new Date();
    let count = 0;
    for (const item of items) {
      const d = parseISO(item.expiresAt);
      if (!d || item.quantity <= 0) continue;
      const when = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 9, 0, 0);
      if (when <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Vence amanhã',
          body: `${item.name} (${item.quantity} ${item.unit}) vence amanhã. Que tal gerar um plano de refeições?`,
          data: { itemId: item.id },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'validade' },
      });
      count += 1;
      if (count >= 50) break; // limite do iOS para notificações agendadas é 64
    }
    return count;
  } catch {
    return 0;
  }
}
