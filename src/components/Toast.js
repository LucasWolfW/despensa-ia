import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

// Avisos rápidos (toast) na parte de baixo da tela, logo acima da barra de
// abas, no lugar dos Alert.alert informativos que abriam no meio da tela.
// Confirmações (ex.: "Excluir item?") usam o Dialog (src/components/Dialog.js).
const ToastContext = createContext({ show: () => {} });

const TONES = {
  ok: { icon: 'checkmark-circle', tint: colors.accent },
  error: { icon: 'close-circle', tint: colors.danger },
  info: { icon: 'information-circle', tint: colors.primary },
};

export function ToastProvider({ children }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setToast(null));
  }, [anim]);

  const show = useCallback((text, { tone = 'ok', duration = 3200 } = {}) => {
    clearTimeout(timer.current);
    setToast({ text, tone, key: Date.now() });
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    timer.current = setTimeout(hide, duration);
  }, [anim, hide]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const t = toast ? TONES[toast.tone] || TONES.ok : null;
  // Acima da barra de abas (76 px + área de gestos); nas outras telas fica
  // um pouco mais alto, mas ainda na parte de baixo, sem cobrir conteúdo central.
  const bottom = insets.bottom + 96;

  return (
    <ToastContext.Provider value={{ show, hide }}>
      {children}
      {toast ? (
        <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
          <Animated.View
            accessibilityLiveRegion="polite"
            style={[
              s.toast,
              { marginBottom: bottom, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] },
            ]}
          >
            <Pressable onPress={hide} style={s.row} accessibilityRole="alert">
              <Ionicons name={t.icon} size={22} color={t.tint} style={{ marginRight: 10 }} />
              <Text style={s.text}>{toast.text}</Text>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

const s = StyleSheet.create({
  toast: {
    marginHorizontal: 16, borderRadius: 16, backgroundColor: '#0E1F14',
    borderWidth: 1, borderColor: colors.border, elevation: 10,
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  text: { color: colors.text, fontSize: 15, lineHeight: 21, flex: 1, fontWeight: '600' },
});
