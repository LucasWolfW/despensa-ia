import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button } from './ui';
import { colors } from '../theme';
import { addDays, parseISO, toISO, todayISO } from '../utils/dates';

// Calendário no visual do app (o seletor nativo do Android abre branco e
// fora do tema). Trabalha com ISO "AAAA-MM-DD" (ADR-01).
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const WEEK = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const SHORTCUTS = [{ label: '+3 dias', d: 3 }, { label: '+1 semana', d: 7 }, { label: '+1 mês', d: 30 }];

export default function CalendarModal({ visible, value, onClose, onConfirm, minimumDate, maximumDate }) {
  const initial = parseISO(value) || new Date();
  const [selected, setSelected] = useState(value || todayISO());
  const [view, setView] = useState({ y: initial.getFullYear(), m: initial.getMonth() });

  // Reabre no mês da data atual a cada abertura.
  useEffect(() => {
    if (!visible) return;
    const d = parseISO(value) || new Date();
    setSelected(value || todayISO());
    setView({ y: d.getFullYear(), m: d.getMonth() });
  }, [visible, value]);

  const minISO = minimumDate ? toISO(minimumDate) : null;
  const maxISO = maximumDate ? toISO(maximumDate) : null;
  const today = todayISO();

  const cells = useMemo(() => {
    const first = new Date(view.y, view.m, 1).getDay();
    const days = new Date(view.y, view.m + 1, 0).getDate();
    const out = Array(first).fill(null);
    for (let d = 1; d <= days; d += 1) out.push(toISO(new Date(view.y, view.m, d)));
    while (out.length % 7) out.push(null);
    return out;
  }, [view]);

  const shift = (n) => setView(({ y, m }) => {
    const d = new Date(y, m + n, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const disabled = (iso) => (minISO && iso < minISO) || (maxISO && iso > maxISO);
  const pick = (iso) => {
    setSelected(iso);
    const d = parseISO(iso);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  const sel = parseISO(selected);
  const raw = sel ? sel.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const header = raw.charAt(0).toUpperCase() + raw.slice(1); // "Sexta-feira, 29 de janeiro"

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel="Fechar calendário">
        <Pressable style={st.box} onPress={() => {}}>
          <Text style={st.caption}>Validade</Text>
          <Text style={st.big}>{header}</Text>

          <View style={st.nav}>
            <Pressable onPress={() => shift(-1)} hitSlop={10} accessibilityLabel="Mês anterior" style={st.navBtn}>
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </Pressable>
            <Text style={st.month}>{MONTHS[view.m]} {view.y}</Text>
            <Pressable onPress={() => shift(1)} hitSlop={10} accessibilityLabel="Próximo mês" style={st.navBtn}>
              <Ionicons name="chevron-forward" size={22} color={colors.text} />
            </Pressable>
          </View>

          <View style={st.grid}>
            {WEEK.map((w, i) => <Text key={`w${i}`} style={st.week}>{w}</Text>)}
            {cells.map((iso, i) => {
              if (!iso) return <View key={`e${i}`} style={st.cell} />;
              const isSel = iso === selected;
              const isToday = iso === today;
              const off = disabled(iso);
              return (
                <Pressable
                  key={iso}
                  disabled={off}
                  onPress={() => pick(iso)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSel, disabled: off }}
                  accessibilityLabel={parseISO(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  style={st.cell}
                >
                  <View style={[st.day, isSel && st.daySel, !isSel && isToday && st.dayToday]}>
                    <Text style={[st.dayText, isSel && { color: colors.onPrimary, fontWeight: '800' }, off && { opacity: 0.3 }]}>
                      {Number(iso.slice(8))}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={st.shortcuts}>
            {SHORTCUTS.map((s) => {
              const iso = addDays(today, s.d);
              return (
                <Pressable key={s.d} onPress={() => pick(iso)} disabled={disabled(iso)} style={st.chip}>
                  <Text style={st.chipText}>{s.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={st.row}>
            <Button title="Cancelar" variant="outline" onPress={onClose} style={{ flex: 1 }} />
            <Button title="Confirmar" onPress={() => onConfirm(selected)} style={{ flex: 1 }} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,18,11,0.72)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  box: { width: '100%', maxWidth: 400, backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: 20, elevation: 12 },
  caption: { color: colors.muted, fontSize: 13, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
  big: { color: colors.text, fontSize: 26, fontWeight: '800', marginTop: 4, marginBottom: 12 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  navBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  month: { color: colors.text, fontSize: 17, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  week: { width: `${100 / 7}%`, textAlign: 'center', color: colors.muted, fontWeight: '700', paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  day: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  daySel: { backgroundColor: colors.primary },
  dayToday: { borderWidth: 1.5, borderColor: colors.accent },
  dayText: { color: colors.text, fontSize: 16 },
  shortcuts: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cardAlt },
  chipText: { color: colors.text, fontSize: 14 },
  row: { flexDirection: 'row', gap: 10, marginTop: 16 },
});
