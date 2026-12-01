import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, Field, styles as ui } from '../../../src/components/ui';
import { colors } from '../../../src/theme';
import { guardar } from '../../../src/services/handoff';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';

// Mesmos ícones dos atalhos do botão "+" da despensa (src/components/AddFab.js).
function Option({ icon, title, text, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [ui.card, { flexDirection: 'row', alignItems: 'center', marginBottom: 12 }, pressed && { opacity: 0.85 }]}>
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
        <Ionicons name={icon} size={24} color={colors.onAccent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, color: colors.text }}>{title}</Text>
        <Text style={ui.muted}>{text}</Text>
      </View>
    </Pressable>
  );
}

export default function AddScreen() {
  const router = useRouter();
  const [text, setText] = useState('');
  return (
    <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={[ui.h2, { marginTop: 4 }]}>Como você quer adicionar?</Text>
        <Option
          icon="camera"
          title="Foto das compras (IA)"
          text="Fotografe as sacolas, a prateleira ou a nota fiscal. A IA identifica os itens e estima a validade."
          onPress={() => router.push({ pathname: '/camera', params: { modo: 'foto' } })}
        />
        <Option
          icon="barcode-outline"
          title="Código de barras"
          text="Leia o código do produto e busque os dados no Open Food Facts."
          onPress={() => router.push({ pathname: '/camera', params: { modo: 'codigo' } })}
        />
        <Option
          icon="create-outline"
          title="Manual"
          text="Preencha nome, quantidade e validade."
          onPress={() => router.push('/item/form')}
        />
        <View style={[ui.card, { marginTop: 4 }]}>
          <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 8, color: colors.text }}>Escreva do seu jeito (IA)</Text>
          <Field
            value={text}
            onChangeText={setText}
            multiline
            placeholder="Ex.: 2 caixas de leite, meio kg de patinho, 1 alface, 6 ovos"
            style={{ marginBottom: 8 }}
          />
          <Button
            title="Interpretar com IA"
            disabled={!text.trim()}
            onPress={() => { router.push({ pathname: '/revisao', params: { chave: guardar({ text: text.trim() }) } }); setText(''); }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
