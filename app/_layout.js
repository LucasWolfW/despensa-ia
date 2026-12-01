import { Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { isFirebaseConfigured } from '../src/config/env';
import { Loading } from '../src/components/ui';
import { ToastProvider } from '../src/components/Toast';
import { DialogProvider } from '../src/components/Dialog';
import { colors, headerStyle } from '../src/theme';
import { DarkTheme, ThemeProvider } from 'expo-router';
import * as SystemUI from 'expo-system-ui';

// Cor da janela nativa (o que aparece por trás das telas durante as trocas).
SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});

// Tema da navegação com o fundo verde: sem isto, durante as transições entre
// telas (ex.: login -> despensa) o fundo padrão branco aparecia por um instante.
const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, text: colors.text, border: colors.border, primary: colors.primary },
};

// Mostra instrução clara se o .env não foi criado, em vez de quebrar.
function ConfiguracaoAusente() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 8, color: colors.text }}>Configuração ausente</Text>
      <Text style={{ color: colors.text }}>Copie o arquivo .env.example para .env, preencha as chaves do Firebase e do Gemini e reinicie com "npx expo start -c".</Text>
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
    // Fundo verde na raiz: ao entrar ou sair a pilha de telas é remontada e,
    // sem isto, o fundo branco da janela aparecia por um instante.
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ThemeProvider value={navTheme}>
        <AuthProvider>
          <ToastProvider>
            <DialogProvider>
              <StatusBar style="light" />
              <Rotas />
            </DialogProvider>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </View>
  );
}
