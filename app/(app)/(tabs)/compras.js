import React, { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Share, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { usePantry } from '../../../src/context/PantryContext';
import { Button, EmptyState, Field, styles as ui } from '../../../src/components/ui';
import { useToast } from '../../../src/components/Toast';
import { colors } from '../../../src/theme';
import { newId } from '../../../src/utils/items';

// Lista de compras: itens entram sozinhos quando acabam na despensa ou quando
// o plano de refeições diz que falta algo; também dá para escrever à mão.
export default function ShoppingScreen() {
  const { shopping, setShopping, addToShopping } = usePantry();
  const toast = useToast();
  const [text, setText] = useState('');

  const pending = shopping.filter((s) => !s.done);
  const done = shopping.filter((s) => s.done);

  function add() {
    const names = text.split(/[,;\n]+/).map((n) => n.trim()).filter(Boolean);
    if (!names.length) return;
    addToShopping(names);
    setText('');
  }

  const toggle = (id) => setShopping(shopping.map((s) => (s.id === id ? { ...s, done: !s.done } : s)));
  const remove = (id) => setShopping(shopping.filter((s) => s.id !== id));

  function clearDone() {
    setShopping(pending);
    toast.show(`${done.length} item(ns) comprado(s) removido(s) da lista.`);
  }

  async function share() {
    if (!pending.length) return;
    const msg = `Lista de compras (Despensa IA):\n${pending.map((s) => `• ${s.name}`).join('\n')}`;
    try { await Share.share({ message: msg }); } catch { /* usuário cancelou */ }
  }

  return (
    <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        data={[...pending, ...done]}
        keyExtractor={(s) => s.id || newId()}
        contentContainerStyle={{ padding: 16, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={(
          <View style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <Field
                value={text}
                onChangeText={setText}
                placeholder="Adicionar: pão, café, tomate…"
                onSubmitEditing={add}
                returnKeyType="done"
                style={{ flex: 1, marginBottom: 0 }}
              />
              <Pressable onPress={add} accessibilityLabel="Adicionar à lista" style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="add" size={28} color={colors.onPrimary} />
              </Pressable>
            </View>
            {pending.length ? (
              <Text style={[ui.muted, { marginTop: 12 }]}>{pending.length} para comprar{done.length ? ` · ${done.length} comprado(s)` : ''}</Text>
            ) : null}
          </View>
        )}
        ListEmptyComponent={(
          <EmptyState
            icon="cart-outline"
            title="Lista vazia"
            text="Quando um item acaba na despensa, ele aparece aqui. Você também pode escrever acima."
          />
        )}
        renderItem={({ item }) => (
          <View style={[ui.card, { flexDirection: 'row', alignItems: 'center', marginBottom: 8, opacity: item.done ? 0.55 : 1 }]}>
            <Pressable
              onPress={() => toggle(item.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.done }}
              accessibilityLabel={item.name}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
            >
              <Ionicons name={item.done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={item.done ? colors.accent : colors.muted} style={{ marginRight: 12 }} />
              <Text style={{ fontSize: 16, color: colors.text, textDecorationLine: item.done ? 'line-through' : 'none', flexShrink: 1 }}>{item.name}</Text>
            </Pressable>
            <Pressable onPress={() => remove(item.id)} accessibilityLabel={`Remover ${item.name}`} hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.muted} />
            </Pressable>
          </View>
        )}
        ListFooterComponent={shopping.length ? (
          <View style={{ gap: 10, marginTop: 8 }}>
            {pending.length ? <Button title="Compartilhar lista" onPress={share} /> : null}
            {done.length ? <Button title="Limpar comprados" variant="outline" onPress={clearDone} /> : null}
          </View>
        ) : null}
      />
    </KeyboardAvoidingView>
  );
}
