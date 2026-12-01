import React from 'react';
import {
  ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radius, spacing } from '../theme';
import { isoToBR } from '../utils/dates';

export function Button({ title, onPress, variant = 'primary', loading, loadingText, disabled, icon, style }) {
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
        disabled && !loading && { opacity: 0.5 },
        loading && { opacity: 0.85 },
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      {loading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <ActivityIndicator color={isPrimary ? colors.onPrimary : isDanger ? colors.onDanger : colors.primary} />
          {loadingText ? (
            <Text style={[styles.btnText, isDanger && { color: colors.onDanger }, !isPrimary && !isDanger && { color: colors.primary }]}>{loadingText}</Text>
          ) : null}
        </View>
      ) : (
        <Text style={[styles.btnText, isDanger && { color: colors.onDanger }, !isPrimary && !isDanger && { color: colors.primary }]}>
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

// Campo de data: abre o calendário do app (CalendarModal) em vez de deixar digitar (o texto livre
// aceitava "01/01/0001" e recusava "28/04/27"; ver diário de IA, 30/11/2026).
// value/onChange usam ISO "AAAA-MM-DD" (ADR-01).
export function DateField({ label, value, onChange, error, style, minimumDate, maximumDate }) {
  const [open, setOpen] = React.useState(false);
  // require tardio: CalendarModal usa o Button deste arquivo (evita ciclo de import).
  const CalendarModal = require('./CalendarModal').default;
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
        <Ionicons name="calendar-outline" size={22} color={colors.accent} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <CalendarModal
        visible={open}
        value={value}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onClose={() => setOpen(false)}
        onConfirm={(iso) => { setOpen(false); onChange(iso); }}
      />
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
            <Text style={[styles.chipText, active && { color: colors.onAccent, fontWeight: '700' }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Loading({ text = 'Carregando…' }) {
  return (
    <View style={[styles.center, { backgroundColor: colors.bg }]}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.centerText}>{text}</Text>
    </View>
  );
}

// Ícone em um círculo, no lugar dos emojis (mesmo estilo dos atalhos do "+").
export function IconBadge({ name, size = 34, box = 76, color = colors.onAccent, bg = colors.accent, style }) {
  return (
    <View style={[{ width: box, height: box, borderRadius: box / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Ionicons name={name} size={size} color={color} />
    </View>
  );
}

// Título de seção com ícone à esquerda.
export function SectionTitle({ icon, children, style }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }, style]}>
      {icon ? <Ionicons name={icon} size={20} color={colors.accent} style={{ marginRight: 8 }} /> : null}
      <Text style={[styles.h2, { marginBottom: 0, flexShrink: 1 }]}>{children}</Text>
    </View>
  );
}

export function EmptyState({ icon = 'basket-outline', title, text, action }) {
  return (
    <View style={styles.center}>
      <IconBadge name={icon} />
      <Text style={styles.centerTitle}>{title}</Text>
      {text ? <Text style={styles.centerText}>{text}</Text> : null}
      {action}
    </View>
  );
}

export function ErrorState({ text, onRetry }) {
  return (
    <View style={styles.center}>
      <IconBadge name="warning-outline" bg={colors.errorBg} color={colors.danger} />
      <Text style={styles.centerTitle}>Algo deu errado</Text>
      <Text style={styles.centerText}>{text}</Text>
      {onRetry ? <Button title="Tentar novamente" onPress={onRetry} style={{ marginTop: 16 }} /> : null}
    </View>
  );
}

export function Banner({ text, tone = 'warn', icon }) {
  const bg = tone === 'warn' ? colors.warnBg : tone === 'error' ? colors.errorBg : colors.infoBg;
  const name = icon || (tone === 'warn' ? 'alert-circle-outline' : tone === 'error' ? 'close-circle-outline' : 'information-circle-outline');
  const tint = tone === 'warn' ? colors.primary : tone === 'error' ? colors.danger : colors.accent;
  return (
    <View style={[styles.banner, { backgroundColor: bg, flexDirection: 'row', alignItems: 'flex-start' }]}>
      <Ionicons name={name} size={20} color={tint} style={{ marginRight: 8, marginTop: 1 }} />
      <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20, flex: 1 }}>{text}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14, paddingHorizontal: 18, borderRadius: radius,
    alignItems: 'center', justifyContent: 'center', minHeight: 50,
  },
  btnOutline: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: 'transparent' },
  btnText: { color: colors.onPrimary, fontWeight: '800', fontSize: 16 },
  label: { fontWeight: '700', marginBottom: 6, color: colors.muted, fontSize: 13, letterSpacing: 0.4, textTransform: 'uppercase' },
  input: {
    backgroundColor: colors.cardAlt, borderWidth: 1, borderColor: colors.border, borderRadius: radius,
    paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: colors.text,
  },
  error: { color: colors.danger, marginTop: 4, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text, fontSize: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  centerTitle: { fontSize: 18, fontWeight: '700', marginTop: 12, textAlign: 'center', color: colors.text },
  centerText: { color: colors.muted, textAlign: 'center', marginTop: 8, marginBottom: 12 },
  banner: { padding: 10, borderRadius: 10, marginBottom: 12 },
  screen: { flex: 1, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card, borderRadius: radius, padding: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  h1: { fontSize: 28, fontWeight: '800', color: colors.text },
  h2: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 8 },
  muted: { color: colors.muted },
});
