import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View, Pressable } from 'react-native';
import { useAuth, authErrorMessage } from '../src/context/AuthContext';
import { Button, Field, IconBadge, styles as ui } from '../src/components/ui';
import { useToast } from '../src/components/Toast';
import { loadLastEmail } from '../src/services/localStore';
import { colors } from '../src/theme';
import { useRouter } from 'expo-router';

export default function LoginScreen() {
  const toast = useToast();
  const router = useRouter();
  const { login, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Abre com o último e-mail usado (a senha continua em branco).
  useEffect(() => {
    loadLastEmail().then((saved) => { if (saved) setEmail((cur) => cur || saved); });
  }, []);

  async function onSubmit() {
    if (!email.trim() || !password) { setError('Preencha e-mail e senha.'); return; }
    setLoading(true); setError('');
    try {
      await login(email, password); // o layout raiz troca para as telas privadas sozinho
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function onForgot() {
    if (!email.trim()) { setError('Digite seu e-mail para recuperar a senha.'); return; }
    try {
      await resetPassword(email);
      toast.show('Enviamos um link de redefinição para o seu e-mail.');
    } catch (e) {
      setError(authErrorMessage(e));
    }
  }

  return (
    <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
        <IconBadge name="basket" size={44} box={96} bg={colors.primary} color={colors.onPrimary} style={{ alignSelf: 'center', marginBottom: 16 }} />
        <Text style={[ui.h1, { textAlign: 'center' }]}>Despensa IA</Text>
        <Text style={[ui.muted, { textAlign: 'center', marginBottom: 28 }]}>Menos desperdício, mais comida no prato.</Text>
        <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="voce@email.com" />
        <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder="••••••" />
        {error ? <Text style={{ color: colors.danger, marginBottom: 12 }}>{error}</Text> : null}
        <Button title="Entrar" onPress={onSubmit} loading={loading} />
        <Pressable onPress={onForgot} style={{ padding: 12 }}>
          <Text style={{ color: colors.primary, textAlign: 'center' }}>Esqueci minha senha</Text>
        </Pressable>
        <View style={{ height: 8 }} />
        <Button title="Criar conta" variant="outline" onPress={() => router.push('/cadastro')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
