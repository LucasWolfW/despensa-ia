import { Stack } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { PantryProvider } from '../../src/context/PantryContext';
import { headerStyle } from '../../src/theme';

// Quem chega direto em "/item/abc" cairia numa pilha só com o detalhe. A
// âncora diz qual tela fica sempre na base desta pilha.
export const unstable_settings = {
  anchor: '(tabs)',
};

// Grupo (app): tudo o que só existe para quem entrou. O PantryProvider lê a
// despensa DO USUÁRIO, por isso só monta depois do login. Ao sair, o grupo
// inteiro desmonta; a key troca tudo se outra conta entrar.
export default function AppLayout() {
  const { user } = useAuth();
  return (
    <PantryProvider key={user?.uid}>
      <Stack screenOptions={headerStyle}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="item/[id]" options={{ title: 'Item' }} />
        <Stack.Screen name="item/form" options={{ title: 'Item' }} />
        <Stack.Screen name="camera" options={{ title: 'Câmera' }} />
        <Stack.Screen name="revisao" options={{ title: 'Revisar itens' }} />
        <Stack.Screen name="plano" options={{ title: 'Plano de refeições' }} />
      </Stack>
    </PantryProvider>
  );
}
