import { parseISO } from './dates';

export const LOCATIONS = [
  { key: 'geladeira', label: 'Geladeira' },
  { key: 'freezer', label: 'Freezer' },
  { key: 'armario', label: 'Armário' },
];

export const UNITS = ['un', 'kg', 'g', 'L', 'ml', 'pct'];

export const CATEGORIES = [
  'Laticínios', 'Carnes', 'Hortifruti', 'Grãos e massas', 'Padaria',
  'Bebidas', 'Congelados', 'Enlatados', 'Temperos', 'Outros',
];

// Normaliza e valida um item vindo do formulário, da IA ou do armazenamento.
// Retorna { item, errors } — errors é um objeto campo -> mensagem.
export function sanitizeItem(raw) {
  const errors = {};
  const name = String(raw?.name ?? '').trim().slice(0, 80);
  if (!name) errors.name = 'Informe o nome do alimento.';

  const quantity = Number(String(raw?.quantity ?? '1').replace(',', '.'));
  if (!Number.isFinite(quantity) || quantity < 0) errors.quantity = 'Quantidade inválida.';

  const unit = UNITS.includes(raw?.unit) ? raw.unit : 'un';
  const location = LOCATIONS.some((l) => l.key === raw?.location) ? raw.location : 'geladeira';
  const category = CATEGORIES.includes(raw?.category) ? raw.category : 'Outros';

  const expiresAt = String(raw?.expiresAt ?? '');
  const year = Number(expiresAt.slice(0, 4));
  if (!parseISO(expiresAt)) errors.expiresAt = 'Escolha a data de validade.';
  else if (year < 2000 || year > 2100) errors.expiresAt = 'Data de validade fora do intervalo aceito.';

  const item = {
    name,
    quantity: Number.isFinite(quantity) ? quantity : 1,
    unit,
    location,
    category,
    expiresAt,
    barcode: raw?.barcode ? String(raw.barcode) : null,
    source: ['manual', 'ia', 'barcode'].includes(raw?.source) ? raw.source : 'manual',
    notes: String(raw?.notes ?? '').slice(0, 200),
  };
  return { item, errors };
}

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// Quantidade no padrão brasileiro: 0.5 -> "0,5"; 2 -> "2".
export function fmtQty(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return String(n ?? '');
  return String(+v.toFixed(3)).replace('.', ',');
}
