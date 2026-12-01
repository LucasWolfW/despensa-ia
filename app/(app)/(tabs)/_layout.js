import { View } from 'react-native';
import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, headerStyle } from '../../../src/theme';

// Ícone da aba: contorno quando inativa; preenchido sobre uma "pílula" âmbar
// quando ativa (padrão Material 3).
function icone(nome) {
  return ({ focused }) => (
    <View
      style={{
        width: 56, height: 32, borderRadius: 16,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: focused ? colors.primary : 'transparent',
      }}
    >
      <Ionicons
        name={focused ? nome : `${nome}-outline`}
        size={22}
        color={focused ? colors.onPrimary : colors.muted}
      />
    </View>
  );
}

export default function TabsLayout() {
  // Respeita a barra de gestos do sistema: sem isto o texto das abas encosta nela.
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        ...headerStyle,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          height: 76 + insets.bottom,
          paddingTop: 10,
          paddingBottom: insets.bottom + 8,
          elevation: 12,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700', marginTop: 8 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Minha despensa', tabBarLabel: 'Despensa', tabBarIcon: icone('basket') }} />
      <Tabs.Screen name="adicionar" options={{ title: 'Adicionar', tabBarIcon: icone('add-circle') }} />
      {/* A IA fica entre as abas principais: faz parte do produto. */}
      <Tabs.Screen name="refeicoes" options={{ title: 'Refeições', tabBarIcon: icone('restaurant') }} />
      <Tabs.Screen name="compras" options={{ title: 'Lista de compras', tabBarLabel: 'Compras', tabBarIcon: icone('cart') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icone('person-circle') }} />
    </Tabs>
  );
}
