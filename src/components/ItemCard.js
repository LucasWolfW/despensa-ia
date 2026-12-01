import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { expiryStatus } from '../utils/dates';
import { LOCATIONS, fmtQty } from '../utils/items';
import { styles as ui } from './ui';
import { colors } from '../theme';

export default function ItemCard({ item, onPress }) {
  const st = expiryStatus(item.expiresAt);
  const loc = LOCATIONS.find((l) => l.key === item.location)?.label;
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={`${item.name}, ${st.label}`}
      style={({ pressed }) => [ui.card, { flexDirection: 'row', alignItems: 'center', marginBottom: 10 }, pressed && { opacity: 0.85 }]}
    >
      <View style={{ width: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: st.color, marginRight: 12 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{item.name}</Text>
        <Text style={ui.muted}>{fmtQty(item.quantity)} {item.unit} · {loc} · {item.category}</Text>
      </View>
      <Text style={{ color: st.color, fontWeight: '700', fontSize: 12, maxWidth: 110, textAlign: 'right' }}>{st.label}</Text>
    </Pressable>
  );
}
