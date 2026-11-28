import { Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { isFirebaseConfigured } from '../src/config/env';
import { Loading } from '../src/components/ui';
import { headerStyle } from '../src/theme';

// Mostra instrução clara se o .env não foi criado, em vez de quebrar.
function ConfiguracaoAusente() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 8 }}>Configuração ausente</Text>
      <Text>Copie o arquivo .env.example para .env, preencha as chaves do Firebase e do Gemini e reinicie com "npx expo start -c".</Text>
    </View>
  );
}

// Decide quais rotas existem para quem está ou não está logado (ADR-05).
//
// Com guard falso, a rota deixa de existir: sem sessão não se chega à
// despensa nem digitando "/item/abc". O Expo Router leva para a primeira rota
// disponível, o login. Ao entrar, o contrário.
//
// Isso protege a NAVEGAÇÃO. Quem protege o dado são as regras do Firestore
// (firestore.rules).
function Rotas() {
  const { user, initializing } = useAuth();

  // Verificando a sessão salva. Sem isto, quem já entrou veria o login por um
  // instante.
  if (initializing) return <Loading text="Abrindo…" />;

  return (
    <Stack screenOptions={headerStyle}>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="cadastro" options={{ title: 'Cadastro' }} />
      </Stack.Protected>

      <Stack.Screen name="+not-found" options={{ title: 'Não encontrado' }} />
    </Stack>
  );
}

export default function RootLayout() {
  if (!isFirebaseConfigured) return <ConfiguracaoAusente />;
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Rotas />
    </AuthProvider>
  );
}
