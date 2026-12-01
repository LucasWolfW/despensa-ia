// Datas são guardadas como string ISO "AAAA-MM-DD" (ver ADR-01).
export function todayISO() {
  const d = new Date();
  return toISO(d);
}

export function toISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso, n) {
  const d = parseISO(iso) || new Date();
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function parseISO(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 ? date : null;
}

// Aceita "dd/mm/aaaa" digitado pelo usuário e devolve ISO, ou null se inválida.
export function brToISO(br) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((br || '').trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return parseISO(iso) ? iso : null;
}

export function isoToBR(iso) {
  const d = parseISO(iso);
  if (!d) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export function daysUntil(iso) {
  const d = parseISO(iso);
  if (!d) return null;
  const t = parseISO(todayISO());
  return Math.round((d - t) / 86400000);
}

// Classificação usada nas cores dos cartões e nos filtros.
export function expiryStatus(iso) {
  const n = daysUntil(iso);
  if (n === null) return { key: 'unknown', label: 'Sem validade', color: '#A7B6AE' };
  if (n < 0) return { key: 'expired', label: `Venceu há ${-n} dia(s)`, color: '#FF8A80' };
  if (n === 0) return { key: 'today', label: 'Vence hoje', color: '#FFB067' };
  if (n <= 3) return { key: 'soon', label: `Vence em ${n} dia(s)`, color: '#FFD666' };
  return { key: 'ok', label: `Vence em ${n} dias`, color: '#8BD48F' };
}
