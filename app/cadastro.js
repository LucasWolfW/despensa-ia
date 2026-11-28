import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useAuth, authErrorMessage } from '../src/context/AuthContext';
import { Button, Field, styles as ui } from '../src/components/ui';
import { colors } from '../src/theme';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Informe seu nome.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'E-mail inválido.';
    if (form.password.length < 6) e.password = 'Mínimo de 6 caracteres.';
    if (form.confirm !== form.password) e.confirm = 'As senhas não conferem.';
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function onSubmit() {
    if (!validate()) return;
    setLoading(true); setError('');
    try {
      await register(form.name, form.email, form.password);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={[ui.h1, { marginBottom: 20 }]}>Criar conta</Text>
        <Field label="Nome" value={form.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
        <Field label="E-mail" value={form.email} onChangeText={set('email')} error={errors.email} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Senha" value={form.password} onChangeText={set('password')} error={errors.password} secureTextEntry />
        <Field label="Confirmar senha" value={form.confirm} onChangeText={set('confirm')} error={errors.confirm} secureTextEntry />
        {error ? <Text style={{ color: colors.danger, marginBottom: 12 }}>{error}</Text> : null}
        <Button title="Cadastrar" onPress={onSubmit} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
