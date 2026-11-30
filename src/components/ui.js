import React from 'react';
import {
  ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, radius, spacing } from '../theme';
import { isoToBR, parseISO, toISO } from '../utils/dates';

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style }) {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        isPrimary && { backgroundColor: colors.primary },
        isDanger && { backgroundColor: colors.danger },
        !isPrimary && !isDanger && styles.btnOutline,
        (disabled || loading) && { opacity: 0.5 },
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary || isDanger ? '#fff' : colors.primary} />
      ) : (
        <Text style={[styles.btnText, !isPrimary && !isDanger && { color: colors.primary }]}>
          {icon ? `${icon}  ` : ''}{title}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({ label, error, style, ...props }) {
  return (
    <View style={[{ marginBottom: spacing(1.5) }, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, error && { borderColor: colors.danger }]}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

// Campo de data: abre o calendário nativo em vez de deixar digitar (o texto livre
// aceitava "01/01/0001" e recusava "28/04/27"; ver diário de IA, 30/11/2026).
// value/onChange usam ISO "AAAA-MM-DD" (ADR-01).
export function DateField({ label, value, onChange, error, style, minimumDate, maximumDate }) {
  const [open, setOpen] = React.useState(false);
  const current = parseISO(value) || new Date();
  function pick(_event, date) {
    setOpen(Platform.OS === 'ios');
    if (date) onChange(toISO(date));
  }
  return (
    <View style={[{ marginBottom: spacing(1.5) }, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label || 'Data'}: ${isoToBR(value) || 'não informada'}. Toque para escolher no calendário.`}
        onPress={() => setOpen(true)}
        style={[styles.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, error && { borderColor: colors.danger }]}
      >
        <Text style={{ fontSize: 16, color: value ? colors.text : colors.muted }}>{isoToBR(value) || 'Escolher data'}</Text>
        <Text style={{ fontSize: 18 }}>📅</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {open ? (
        <DateTimePicker
          value={current}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onValueChange={pick}
          onDismiss={() => setOpen(false)}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          locale="pt-BR"
        />
      ) : null}
    </View>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const key = typeof o === 'string' ? o : o.key;
        const label = typeof o === 'string' ? o : o.label;
        const active = key === value;
        return (
          <Pressable key={key} onPress={() => onChange(key)} style={[styles.chip, active && styles.chipActive]}>
            <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Loading({ text = 'Carregando…' }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.centerText}>{text}</Text>
    </View>
  );
}

export function EmptyState({ emoji = '🧺', title, text, action }) {
  return (
    <View style={styles.center}>
      <Text style={{ fontSize: 48 }}>{emoji}</Text>
      <Text style={styles.centerTitle}>{title}</Text>
      {text ? <Text style={styles.centerText}>{text}</Text> : null}
      {action}
    </View>
  );
}

export function ErrorState({ text, onRetry }) {
  return (
    <View style={styles.center}>
      <Text style={{ fontSize: 48 }}>⚠️</Text>
      <Text style={styles.centerTitle}>Algo deu errado</Text>
      <Text style={styles.centerText}>{text}</Text>
      {onRetry ? <Button title="Tentar novamente" onPress={onRetry} style={{ marginTop: 16 }} /> : null}
    </View>
  );
}

export function Banner({ text, tone = 'warn' }) {
  const bg = tone === 'warn' ? '#fff4d6' : tone === 'error' ? '#fdecea' : '#e8f5e9';
  return (
    <View style={[styles.banner, { backgroundColor: bg }]}>
      <Text style={{ color: colors.text, fontSize: 13 }}>{text}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14, paddingHorizontal: 18, borderRadius: radius,
    alignItems: 'center', justifyContent: 'center', minHeight: 50,
  },
  btnOutline: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#fff' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  label: { fontWeight: '600', marginBottom: 6, color: colors.text },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.text,
  },
  error: { color: colors.danger, marginTop: 4, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  centerTitle: { fontSize: 18, fontWeight: '700', marginTop: 12, textAlign: 'center', color: colors.text },
  centerText: { color: colors.muted, textAlign: 'center', marginTop: 8, marginBottom: 12 },
  banner: { padding: 10, borderRadius: 10, marginBottom: 12 },
  screen: { flex: 1, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card, borderRadius: radius, padding: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  h1: { fontSize: 24, fontWeight: '800', color: colors.text },
  h2: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 8 },
  muted: { color: colors.muted },
});
