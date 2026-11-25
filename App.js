import React from 'react';
import { Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { isFirebaseConfigured } from './src/config/env';

// Mostra instrução clara se o .env não foi criado, em vez de quebrar.
function MissingConfig() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 8 }}>Configuração ausente</Text>
      <Text>Copie o arquivo .env.example para .env, preencha as chaves do Firebase e do Gemini e reinicie com "npx expo start -c".</Text>
    </View>
  );
}

export default function App() {
  if (!isFirebaseConfigured) return <MissingConfig />;
  // import tardio: só inicializa o Firebase quando há configuração
  const { AuthProvider } = require('./src/context/AuthContext');
  const AppNavigator = require('./src/navigation/AppNavigator').default;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
