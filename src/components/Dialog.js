import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button } from './ui';
import { colors } from '../theme';

// Diálogo de confirmação no visual do app, no lugar do Alert.alert nativo
// (branco, fora do tema). Uso:
//   const dialog = useDialog();
//   if (await dialog.confirm({ title, message, confirmText: 'Excluir', destructive: true })) { ... }
const DialogContext = createContext({ confirm: async () => false });

export function DialogProvider({ children }) {
  const [state, setState] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback((opts) => new Promise((resolve) => {
    resolver.current = resolve;
    setState(opts);
  }), []);

  const close = (result) => {
    setState(null);
    resolver.current?.(result);
    resolver.current = null;
  };

  const s = state || {};
  return (
    <DialogContext.Provider value={{ confirm }}>
      {children}
      <Modal visible={!!state} transparent animationType="fade" onRequestClose={() => close(false)} statusBarTranslucent>
        <Pressable style={st.backdrop} onPress={() => close(false)} accessibilityLabel="Fechar">
          <Pressable style={st.box} onPress={() => {}} accessibilityViewIsModal>
            <View style={[st.icon, { backgroundColor: s.destructive ? colors.errorBg : colors.infoBg }]}>
              <Ionicons name={s.icon || (s.destructive ? 'trash-outline' : 'help-circle-outline')} size={28} color={s.destructive ? colors.danger : colors.accent} />
            </View>
            {s.title ? <Text style={st.title}>{s.title}</Text> : null}
            {s.message ? <Text style={st.message}>{s.message}</Text> : null}
            <View style={st.row}>
              <Button title={s.cancelText || 'Cancelar'} variant="outline" onPress={() => close(false)} style={{ flex: 1 }} />
              <Button title={s.confirmText || 'OK'} variant={s.destructive ? 'danger' : 'primary'} onPress={() => close(true)} style={{ flex: 1 }} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </DialogContext.Provider>
  );
}

export const useDialog = () => useContext(DialogContext);

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,18,11,0.72)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  box: {
    width: '100%', maxWidth: 420, backgroundColor: colors.card, borderRadius: 24,
    borderWidth: 1, borderColor: colors.border, padding: 24, alignItems: 'center', elevation: 12,
  },
  icon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  message: { color: colors.muted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8 },
  row: { flexDirection: 'row', gap: 10, marginTop: 22, alignSelf: 'stretch' },
});
