import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, Field, styles as ui } from '../components/ui';
import { colors } from '../theme';

function Option({ emoji, title, text, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [ui.card, { flexDirection: 'row', alignItems: 'center', marginBottom: 12 }, pressed && { opacity: 0.85 }]}>
      <Text style={{ fontSize: 34, marginRight: 14 }}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{title}</Text>
        <Text style={ui.muted}>{text}</Text>
      </View>
    </Pressable>
  );
}

export default function AddScreen({ navigation }) {
  const [text, setText] = useState('');
  return (
    <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={[ui.h2, { marginTop: 4 }]}>Como você quer adicionar?</Text>
        <Option
          emoji="📸"
          title="Foto das compras (IA)"
          text="Fotografe as sacolas, a prateleira ou a nota fiscal. A IA identifica os itens e estima a validade."
          onPress={() => navigation.navigate('Scan', { mode: 'photo' })}
        />
        <Option
          emoji="🏷️"
          title="Código de barras"
          text="Leia o código do produto e busque os dados no Open Food Facts."
          onPress={() => navigation.navigate('Scan', { mode: 'barcode' })}
        />
        <Option
          emoji="✍️"
          title="Manual"
          text="Preencha nome, quantidade e validade."
          onPress={() => navigation.navigate('ItemForm', {})}
        />
        <View style={[ui.card, { marginTop: 4 }]}>
          <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 8 }}>🗣️ Escreva do seu jeito (IA)</Text>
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
            onPress={() => { navigation.navigate('AiReview', { text: text.trim() }); setText(''); }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
