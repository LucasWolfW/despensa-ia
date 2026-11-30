import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, Pressable, Text, View } from 'react-native';
import { usePantry } from '../../src/context/PantryContext';
import { extractItems, naiveParse, AiError } from '../../src/services/gemini';
import { Banner, Button, EmptyState, Loading, styles as ui } from '../../src/components/ui';
import { isoToBR } from '../../src/utils/dates';
import { LOCATIONS } from '../../src/utils/items';
import { colors } from '../../src/theme';
import { pegar } from '../../src/services/handoff';
import { useLocalSearchParams, useRouter } from 'expo-router';

// A IA PROPÕE, o usuário DECIDE: nada é salvo sem revisão (ver ADR-03).
export default function AiReviewScreen() {
  const { chave } = useLocalSearchParams();
  const { imageBase64, imageUri, text } = pegar(chave) || {};
  const router = useRouter();
  const { saveMany } = usePantry();
  const [state, setState] = useState('loading'); // loading | ready | error
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState({});
  const [warning, setWarning] = useState('');
  const [saving, setSaving] = useState(false);

  const run = useCallback(async () => {
    setState('loading'); setWarning('');
    try {
      const result = await extractItems({ imageBase64, text });
      setItems(result);
      setSelected(Object.fromEntries(result.map((_, i) => [i, true])));
      setState('ready');
    } catch (e) {
      const msg = e instanceof AiError ? e.message : 'Erro inesperado na IA.';
      // Fallback: texto livre ainda pode ser separado por vírgulas sem IA.
      if (text) {
        const basic = naiveParse(text);
        setItems(basic);
        setSelected(Object.fromEntries(basic.map((_, i) => [i, true])));
        setWarning(`${msg} Separei sua lista sem IA — confira quantidades e validades.`);
        setState('ready');
      } else {
        setWarning(msg);
        setState('error');
      }
    }
  }, [imageBase64, text]);

  useEffect(() => { run(); }, [run]);

  async function onSave() {
    const chosen = items.filter((_, i) => selected[i]);
    if (!chosen.length) return;
    setSaving(true);
    try {
      await saveMany(chosen);
      router.dismissTo('/');
    } finally {
      setSaving(false);
    }
  }

  if (state === 'loading') return <Loading text={imageBase64 ? 'A IA está analisando a foto…' : 'A IA está interpretando sua lista…'} />;
  if (state === 'error') {
    return (
      <EmptyState
        emoji="🤖"
        title="Não consegui analisar"
        text={`${warning}\nVocê pode tentar de novo ou cadastrar manualmente.`}
        action={(
          <View style={{ gap: 10, alignSelf: 'stretch' }}>
            <Button title="Tentar novamente" onPress={run} />
            <Button title="Cadastrar manualmente" variant="outline" onPress={() => router.replace('/item/form')} />
          </View>
        )}
      />
    );
  }

  const count = Object.values(selected).filter(Boolean).length;

  return (
    <View style={[ui.screen, { padding: 16 }]}>
      {warning ? <Banner text={warning} /> : null}
      {imageUri ? <Image source={{ uri: imageUri }} style={{ height: 120, borderRadius: 12, marginBottom: 12 }} resizeMode="cover" /> : null}
      <Text style={ui.h2}>Encontrei {items.length} item(ns). Revise antes de salvar:</Text>
      <FlatList
        data={items}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={!items.length ? { flexGrow: 1 } : { paddingBottom: 12 }}
        ListEmptyComponent={<EmptyState emoji="🤷" title="Nenhum alimento identificado" text="Tente outra foto, com mais luz e os rótulos visíveis." />}
        renderItem={({ item, index }) => {
          const on = !!selected[index];
          return (
            <View style={[ui.card, { marginBottom: 8, flexDirection: 'row', alignItems: 'center', opacity: on ? 1 : 0.5 }]}>
              <Pressable
                onPress={() => setSelected((s) => ({ ...s, [index]: !on }))}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={{ width: 28, height: 28, borderRadius: 6, borderWidth: 2, borderColor: colors.primary, marginRight: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primary : '#fff' }}
              >
                {on ? <Text style={{ color: '#fff', fontWeight: '900' }}>✓</Text> : null}
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', fontSize: 16 }}>{item.name}</Text>
                <Text style={ui.muted}>
                  {item.quantity} {item.unit} · {LOCATIONS.find((l) => l.key === item.location)?.label} · vence {isoToBR(item.expiresAt)}{item.estimated ? ' (estimado)' : ' (lida na foto, confira)'}
                </Text>
              </View>
            </View>
          );
        }}
      />
      <Text style={[ui.muted, { fontSize: 12, marginBottom: 8 }]}>
        Validades "estimadas" foram sugeridas pela IA. Depois de salvar você pode ajustar cada item.
      </Text>
      <Button title={`Salvar ${count} item(ns)`} onPress={onSave} loading={saving} disabled={!count} />
    </View>
  );
}
