import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, headerStyle } from '../../../src/theme';

// Cada aba repetia o mesmo ícone com a mesma cor e tamanho; a função evita
// copiar e colar.
function icone(nome) {
  return ({ color, size }) => <Ionicons name={nome} color={color} size={size} />;
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ ...headerStyle, tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="index" options={{ title: 'Minha despensa', tabBarLabel: 'Despensa', tabBarIcon: icone('basket-outline') }} />
      <Tabs.Screen name="adicionar" options={{ title: 'Adicionar', tabBarIcon: icone('add-circle-outline') }} />
      {/* A IA fica entre as abas principais: faz parte do produto. */}
      <Tabs.Screen name="refeicoes" options={{ title: 'Refeições', tabBarIcon: icone('restaurant-outline') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icone('person-circle-outline') }} />
    </Tabs>
  );
}
