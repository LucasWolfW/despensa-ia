import React from 'react';
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { PantryProvider } from '../context/PantryContext';
import { Loading } from '../components/ui';
import { colors } from '../theme';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import PantryScreen from '../screens/PantryScreen';
import AddScreen from '../screens/AddScreen';
import PlanScreen from '../screens/PlanScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ItemDetailScreen from '../screens/ItemDetailScreen';
import ItemFormScreen from '../screens/ItemFormScreen';
import ScanScreen from '../screens/ScanScreen';
import AiReviewScreen from '../screens/AiReviewScreen';
import PlanDetailScreen from '../screens/PlanDetailScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const headerStyle = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' },
};

const icon = (emoji) => ({ focused }) => <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>;

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ ...headerStyle, tabBarActiveTintColor: colors.primary }}>
      <Tab.Screen name="Despensa" component={PantryScreen} options={{ tabBarIcon: icon('🥫'), title: 'Minha despensa' }} />
      <Tab.Screen name="Adicionar" component={AddScreen} options={{ tabBarIcon: icon('➕') }} />
      <Tab.Screen name="Refeições" component={PlanScreen} options={{ tabBarIcon: icon('🍳') }} />
      <Tab.Screen name="Perfil" component={ProfileScreen} options={{ tabBarIcon: icon('👤') }} />
    </Tab.Navigator>
  );
}

// Telas privadas: só existem na árvore de navegação quando há usuário
// autenticado. Sem sessão, não há rota para alcançá-las (ADR-05).
function PrivateStack() {
  return (
    <PantryProvider>
      <Stack.Navigator screenOptions={headerStyle}>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="ItemDetail" component={ItemDetailScreen} options={{ title: 'Item' }} />
        <Stack.Screen name="ItemForm" component={ItemFormScreen} options={{ title: 'Item' }} />
        <Stack.Screen name="Scan" component={ScanScreen} options={{ title: 'Câmera' }} />
        <Stack.Screen name="AiReview" component={AiReviewScreen} options={{ title: 'Revisar itens' }} />
        <Stack.Screen name="PlanDetail" component={PlanDetailScreen} options={{ title: 'Plano de refeições' }} />
      </Stack.Navigator>
    </PantryProvider>
  );
}

function PublicStack() {
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Cadastro' }} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { user, initializing } = useAuth();
  if (initializing) return <Loading text="Abrindo…" />;
  return (
    <NavigationContainer>
      {user ? <PrivateStack key={user.uid} /> : <PublicStack />}
    </NavigationContainer>
  );
}
