// API EXTERNA: Open Food Facts (pública, sem chave).
// Usada após a leitura do código de barras para preencher nome e categoria.
const BASE = 'https://world.openfoodfacts.org/api/v2/product';

export class ApiError extends Error {}

export async function fetchProductByBarcode(barcode, { timeoutMs = 8000 } = {}) {
  if (!/^\d{8,14}$/.test(String(barcode))) throw new ApiError('Código de barras inválido.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(
      `${BASE}/${barcode}.json?fields=product_name,product_name_pt,brands,categories_tags,quantity`,
      { signal: ctrl.signal, headers: { 'User-Agent': 'DespensaIA/1.0 (projeto academico UTFPR)' } },
    );
    if (res.status === 404) return null;
    if (!res.ok) throw new ApiError(`Serviço indisponível (HTTP ${res.status}).`);
    const json = await res.json();
    if (json.status !== 1 || !json.product) return null;
    const p = json.product;
    return {
      name: productName(p.product_name_pt || p.product_name, p.brands?.split(',')[0]),
      category: guessCategory(p.categories_tags || []),
      packageQuantity: p.quantity || '',
    };
  } catch (e) {
    if (e.name === 'AbortError') throw new ApiError('Tempo esgotado ao consultar o produto.');
    if (e instanceof ApiError) throw e;
    throw new ApiError('Sem conexão com o Open Food Facts.');
  } finally {
    clearTimeout(timer);
  }
}

function guessCategory(tags) {
  const t = tags.join(' ');
  if (/dair|milk|chees|yogurt/.test(t)) return 'Laticínios';
  if (/meat|chicken|fish|sausage/.test(t)) return 'Carnes';
  if (/fruit|vegetable/.test(t)) return 'Hortifruti';
  if (/pasta|rice|cereal|legume|bean/.test(t)) return 'Grãos e massas';
  if (/bread|biscuit/.test(t)) return 'Padaria';
  if (/beverage|drink|juice|water/.test(t)) return 'Bebidas';
  if (/frozen/.test(t)) return 'Congelados';
  if (/canned/.test(t)) return 'Enlatados';
  if (/condiment|spice|sauce/.test(t)) return 'Temperos';
  return 'Outros';
}

// Junta nome e marca sem repetir: "Toddynho sabor Chocolate" + "Toddynho" não vira
// "Toddynho sabor Chocolate – Toddynho" (visto no teste no celular, 30/11/2026).
function productName(name, brand) {
  const n = (name || '').trim();
  const b = (brand || '').trim();
  if (!n) return b || 'Produto sem nome';
  if (!b || n.toLowerCase().includes(b.toLowerCase())) return n;
  return `${n} – ${b}`;
}
