import React, { useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../theme';

// Botão flutuante "+" da despensa. Ao tocar, gira 45° (vira um "x") e abre
// acima dele as três formas de adicionar. Tocar fora ou no "x" fecha.
export default function AddFab({ actions }) {
  const [open, setOpen] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;

  function toggle(next = !open) {
    setOpen(next);
    Animated.timing(anim, {
      toValue: next ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }

  function choose(action) {
    toggle(false);
    action.onPress();
  }

  const rotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '135deg'] });

  return (
    <>
      {/* Fundo escurecido: só existe com o menu aberto, para não bloquear a lista. */}
      {open ? (
        <Pressable accessibilityLabel="Fechar menu" onPress={() => toggle(false)} style={StyleSheet.absoluteFill}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,22,14,0.72)', opacity: anim }]} />
        </Pressable>
      ) : null}

      <View pointerEvents="box-none" style={s.wrap}>
        {actions.map((a, i) => {
          // Os itens sobem em sequência: o mais próximo do botão aparece primeiro.
          const order = actions.length - 1 - i;
          const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [24 + order * 12, 0] });
          const opacity = anim.interpolate({ inputRange: [0, 0.4 + order * 0.15, 1], outputRange: [0, 0, 1], extrapolate: 'clamp' });
          return (
            <Animated.View
              key={a.key}
              pointerEvents={open ? 'auto' : 'none'}
              style={[s.row, { opacity, transform: [{ translateY }] }]}
            >
              <Pressable accessibilityRole="button" accessibilityLabel={a.label} onPress={() => choose(a)} style={s.rowPress}>
                <View style={s.label}><Text style={s.labelText}>{a.label}</Text></View>
                <View style={s.mini}><Ionicons name={a.icon} size={22} color={colors.onAccent} /></View>
              </Pressable>
            </Animated.View>
          );
        })}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={open ? 'Fechar opções de adicionar' : 'Adicionar item'}
          accessibilityState={{ expanded: open }}
          onPress={() => toggle()}
          style={s.fab}
        >
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Ionicons name="add" size={32} color={colors.onPrimary} />
          </Animated.View>
        </Pressable>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', right: 20, bottom: 20, alignItems: 'flex-end' },
  row: { marginBottom: 14 },
  rowPress: { flexDirection: 'row', alignItems: 'center' },
  label: {
    backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, marginRight: 12,
  },
  labelText: { color: colors.text, fontWeight: '700', fontSize: 15 },
  mini: {
    width: 48, height: 48, borderRadius: 24, marginRight: 6,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', elevation: 4,
  },
  fab: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', elevation: 6,
  },
});
