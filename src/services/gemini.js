import { GEMINI_API_KEY, GEMINI_MODEL, GEMINI_FALLBACK_MODEL } from '../config/env';
import { sanitizeItem, CATEGORIES, UNITS } from '../utils/items';
import { addDays, todayISO, parseISO, daysUntil } from '../utils/dates';

// FUNCIONALIDADES DE IA (LLM – Google Gemini):
//  1) extractItems: transforma uma FOTO (compras, nota fiscal, prateleira) ou um
//     TEXTO LIVRE ("2 leites, meio kg de patinho, alface") em itens estruturados,
//     estimando a validade de perecíveis. Isso é trabalhoso de digitar e impossível
//     de fazer com código convencional.
//  2) generatePlan: monta um plano de refeições priorizando o que vence antes,
//     usando SOMENTE o que existe na despensa do usuário.
// Robustez: timeout, resposta em JSON com schema, validação de cada campo e
// modelo reserva quando o principal está sobrecarregado (ADR-07) e fallback sem IA
// quando a API falha ou responde fora do formato (ver ADR-03).

export class AiError extends Error {}

const ENDPOINT = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

// Tenta o modelo principal e, se ele falhar (sobrecarga 503, modelo desativado 404,
// cota 429, demora), o modelo reserva. Só depois disso a tela usa o fallback sem IA.
async function callGemini(parts, responseSchema, { timeoutMs = 25000 } = {}) {
  if (!GEMINI_API_KEY) throw new AiError('Chave da IA não configurada.');
  const models = [GEMINI_MODEL, GEMINI_FALLBACK_MODEL].filter((m, i, a) => m && a.indexOf(m) === i);
  // O principal recebe um prazo menor para sobrar tempo para o reserva.
  const firstTimeout = models.length > 1 ? Math.round(timeoutMs * 0.5) : timeoutMs;
  let lastError;
  for (let i = 0; i < models.length; i += 1) {
    try {
      return await callModel(models[i], parts, responseSchema, i === 0 ? firstTimeout : timeoutMs);
    } catch (e) {
      lastError = e;
      if (e.retryable === false) break;
      if (i < models.length - 1) console.warn(`Gemini: ${models[i]} falhou (${e.message}); tentando ${models[i + 1]}`);
    }
  }
  throw lastError;
}

async function callModel(model, parts, responseSchema, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(ENDPOINT(model), {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
    });
    if (res.status === 429) throw new AiError('Limite de uso da IA atingido. Tente em instantes.');
    if (res.status === 408 || res.status >= 500) throw new AiError('O serviço de IA está instável agora. Tente de novo.');
    if (res.status === 401 || res.status === 403) {
      // Chave inválida ou sem permissão: vale para todos os modelos, não adianta o reserva.
      console.warn(`Gemini respondeu ${res.status} para o modelo ${model}`);
      throw Object.assign(new AiError('A IA está indisponível no momento.'), { retryable: false });
    }
    if (!res.ok) {
      // 400, 401, 403 e 404 são problema de configuração (chave inválida, modelo
      // desativado). Quem usa o app não tem o que fazer: o detalhe vai para o log.
      console.warn(`Gemini respondeu ${res.status} para o modelo ${model}`);
      throw new AiError('A IA está indisponível no momento.');
    }
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    try {
      return JSON.parse(text);
    } catch {
      throw new AiError('A IA respondeu em um formato inesperado.');
    }
  } catch (e) {
    if (e.name === 'AbortError') throw new AiError('A IA demorou demais para responder.');
    if (e instanceof AiError) throw e;
    throw new AiError('Sem conexão com o serviço de IA.');
  } finally {
    clearTimeout(timer);
  }
}

// ---------- 1) Extração de itens ----------
const ITEMS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          quantity: { type: 'NUMBER' },
          unit: { type: 'STRING', enum: UNITS },
          category: { type: 'STRING', enum: CATEGORIES },
          location: { type: 'STRING', enum: ['geladeira', 'freezer', 'armario'] },
          printedExpiry: { type: 'STRING', description: 'AAAA-MM-DD se a validade estiver visível/escrita; senão vazio' },
          estimatedShelfLifeDays: { type: 'INTEGER' },
        },
        required: ['name', 'quantity', 'unit', 'category', 'location', 'estimatedShelfLifeDays'],
      },
    },
  },
  required: ['items'],
};

const EXTRACT_PROMPT = `Você ajuda a cadastrar alimentos em uma despensa doméstica no Brasil.
Hoje é ${todayISO()}. Identifique cada alimento na entrada (foto de compras, nota fiscal, prateleira ou texto livre).
Regras:
- Nome curto em português (ex.: "Leite integral", "Patinho moído"). Ignore itens que não são alimentos (sacolas, produtos de limpeza).
- Agrupe itens repetidos somando a quantidade.
- Escolha o local onde o item deve ser guardado após a compra.
- Preencha printedExpiry SOMENTE se dia, mês e ano da validade estiverem legíveis na imagem ou escritos no texto. Nunca deduza nem complete a data. Na dúvida, deixe vazio e estime estimatedShelfLifeDays de forma conservadora para o local escolhido.
- Se nada for identificado, devolva items vazio. Não invente itens.`;

export async function extractItems({ imageBase64, text }) {
  const parts = [{ text: EXTRACT_PROMPT }];
  if (imageBase64) parts.push({ inline_data: { mime_type: 'image/jpeg', data: imageBase64 } });
  if (text) parts.push({ text: `Entrada do usuário: ${text}` });

  const out = await callGemini(parts, ITEMS_SCHEMA);
  if (!out || !Array.isArray(out.items)) throw new AiError('A IA respondeu em um formato inesperado.');

  // Validação campo a campo: nada da IA entra no banco sem passar por aqui
  // e sem revisão do usuário na tela AiReview.
  return out.items.slice(0, 40).map((raw) => {
    const days = Math.min(Math.max(parseInt(raw.estimatedShelfLifeDays, 10) || 7, 0), 730);
    const printed = parseISO(raw.printedExpiry) ? raw.printedExpiry : null;
    const { item } = sanitizeItem({
      ...raw,
      expiresAt: printed || addDays(todayISO(), days),
      source: 'ia',
    });
    return { ...item, estimated: !printed };
  }).filter((i) => i.name);
}

// Fallback sem IA para texto livre: "2 caixas de leite, meio kg de patinho,
// 1 dúzia de ovos" -> itens básicos. Não é IA: só regras simples para que a
// lista continue utilizável quando a API falha. O usuário revisa antes de salvar.
const NUM_WORDS = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6,
  sete: 7, oito: 8, nove: 9, dez: 10, doze: 12, meio: 0.5, meia: 0.5,
};
const MEASURE_UNITS = {
  kg: 'kg', quilo: 'kg', quilos: 'kg', kilo: 'kg', kilos: 'kg',
  g: 'g', grama: 'g', gramas: 'g',
  l: 'L', litro: 'L', litros: 'L',
  ml: 'ml',
  pct: 'pct', pacote: 'pct', pacotes: 'pct',
};
// Embalagens que viram "un" e saem do nome ("2 caixas de leite" -> 2 un de leite).
const PACKAGES = /^(caixas?|cx|latas?|garrafas?|sacos?|saquinhos?|bandejas?|potes?|vidros?|unidades?|un|pe[cç]as?|ma[cç]os?|cabe[cç]as?|p[eé]s?)$/;
const DOZEN = /^d[uú]zias?$/;

// Onde guardar e categoria, por palavras-chave (a IA faria isso melhor).
const GUESS = [
  [/arroz|feij[aã]o|macarr[aã]o|massa|farinha|a[cç][uú]car|caf[eé]|aveia|lentilha|gr[aã]o/, 'armario', 'Grãos e massas'],
  [/sal\b|[oó]leo|azeite|vinagre|tempero|molho|extrato/, 'armario', 'Temperos'],
  [/lata|atum|sardinha|milho|ervilha/, 'armario', 'Enlatados'],
  [/p[aã]o|bolo|biscoito|bolacha|torrada/, 'armario', 'Padaria'],
  [/suco|refrigerante|[aá]gua|cerveja|vinho/, 'armario', 'Bebidas'],
  [/congelad|sorvete|polpa/, 'freezer', 'Congelados'],
  [/leite|queijo|iogurte|manteiga|requeij|creme de leite|nata/, 'geladeira', 'Laticínios'],
  [/carne|patinho|frango|peixe|porco|lingui[cç]a|bacon|presunto|salsicha|alcatra|picanha|ac[eé]m|mo[ií]da/, 'geladeira', 'Carnes'],
  [/ovo/, 'geladeira', 'Outros'],
  [/alface|tomate|cebola|alho|batata|cenoura|banana|ma[cç][aã]|laranja|lim[aã]o|fruta|verdura|legume|couve|br[oó]colis|r[uú]cula|mam[aã]o|uva/, 'geladeira', 'Hortifruti'],
];

function guessPlace(name) {
  const n = name.toLowerCase();
  const hit = GUESS.find(([re]) => re.test(n));
  return hit ? { location: hit[1], category: hit[2] } : {};
}

export function parseLine(line) {
  let words = String(line || '').trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  const low = (w) => (w || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const skipDe = () => { if (['de', 'do', 'da'].includes(low(words[0]))) words = words.slice(1); };

  // 1) quantidade: "2", "1,5", "500g", "dois", "meio"
  let quantity = 1;
  let unit = 'un';
  const first = low(words[0]);
  const glued = /^(\d+(?:[.,]\d+)?)([a-z]+)$/.exec(first); // "500g", "2kg"
  if (/^\d+(?:[.,]\d+)?$/.test(first)) {
    quantity = Number(first.replace(',', '.'));
    words = words.slice(1);
  } else if (glued && MEASURE_UNITS[glued[2]]) {
    quantity = Number(glued[1].replace(',', '.'));
    unit = MEASURE_UNITS[glued[2]];
    words = words.slice(1);
  } else if (NUM_WORDS[first] !== undefined) {
    quantity = NUM_WORDS[first];
    words = words.slice(1);
  }

  // 2) unidade de medida, embalagem e dúzia (podem vir juntas: "1 caixa de dúzia de ovos")
  for (let guard = 0; guard < 3 && words.length > 1; guard += 1) {
    const w = low(words[0]);
    if (MEASURE_UNITS[w] && unit === 'un') {
      unit = MEASURE_UNITS[w];
    } else if (NUM_WORDS[w] !== undefined || /^\d+(?:[.,]\d+)?$/.test(w)) {
      // número depois da embalagem: "1 caixa de duas dúzias de ovos"
      quantity *= NUM_WORDS[w] ?? Number(w.replace(',', '.'));
    } else if (DOZEN.test(w)) {
      quantity *= 12;
      unit = 'un';
    } else if (PACKAGES.test(w)) {
      // embalagem: mantém a quantidade em unidades
    } else {
      break;
    }
    words = words.slice(1);
    skipDe();
  }
  skipDe();

  // "meio kg" de algo vendido em gramas fica mais legível em g
  if (unit === 'kg' && quantity < 1) { quantity = Math.round(quantity * 1000); unit = 'g'; }

  const name = words.join(' ');
  return { name, quantity, unit, ...guessPlace(name) };
}

export function naiveParse(text) {
  return String(text || '')
    .split(/(?<!\d),|,(?!\d)|[;\n]+|\s+e\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 40)
    .map((s) => {
      const parsed = parseLine(s);
      const { item } = sanitizeItem({
        ...parsed,
        expiresAt: addDays(todayISO(), parsed.location === 'armario' ? 30 : 7),
        source: 'manual',
      });
      return { ...item, estimated: true };
    })
    .filter((i) => i.name);
}

// ---------- 2) Plano de refeições ----------
const PLAN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    meals: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          day: { type: 'STRING' },
          name: { type: 'STRING' },
          uses: { type: 'ARRAY', items: { type: 'STRING' } },
          missing: { type: 'ARRAY', items: { type: 'STRING' } },
          steps: { type: 'ARRAY', items: { type: 'STRING' } },
          minutes: { type: 'INTEGER' },
        },
        required: ['day', 'name', 'uses', 'steps'],
      },
    },
    tips: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['title', 'meals'],
};

export async function generatePlan(items, { days = 3, preferences = '' } = {}) {
  const pantry = items
    .filter((i) => i.quantity > 0)
    .map((i) => ({ nome: i.name, qtd: `${i.quantity} ${i.unit}`, venceEmDias: daysUntil(i.expiresAt) }))
    .sort((a, b) => (a.venceEmDias ?? 999) - (b.venceEmDias ?? 999))
    .slice(0, 60);
  if (!pantry.length) throw new AiError('A despensa está vazia.');

  const prompt = `Monte um plano de ${days} dia(s) de refeições (almoço ou jantar) para evitar desperdício.
Use PRIORITARIAMENTE os itens que vencem antes. Use só itens da despensa abaixo, exceto básicos (sal, óleo, água);
se faltar algo essencial, liste em "missing". Não use itens vencidos (venceEmDias < 0). Receitas simples, em português do Brasil,
com 3 a 6 passos curtos. Em "uses" repita exatamente o nome do item da despensa.
${preferences ? `Preferências do usuário: ${preferences}` : ''}
Despensa (JSON): ${JSON.stringify(pantry)}`;

  const out = await callGemini([{ text: prompt }], PLAN_SCHEMA, { timeoutMs: 40000 });
  if (!out || !Array.isArray(out.meals) || !out.meals.length) throw new AiError('A IA respondeu em um formato inesperado.');
  const names = new Set(items.map((i) => i.name.toLowerCase()));
  return {
    title: String(out.title || 'Plano de refeições').slice(0, 80),
    meals: out.meals.slice(0, 7).map((m) => ({
      day: String(m.day || '').slice(0, 30),
      name: String(m.name || 'Refeição').slice(0, 80),
      // descarta "usos" que não existem na despensa (alucinação)
      uses: (m.uses || []).map(String).filter((u) => names.has(u.toLowerCase())),
      missing: (m.missing || []).map(String).slice(0, 8),
      steps: (m.steps || []).map(String).slice(0, 8),
      minutes: Number.isFinite(m.minutes) ? m.minutes : null,
    })),
    tips: (out.tips || []).map(String).slice(0, 5),
    source: 'ia',
  };
}

// Fallback sem IA: lista o que vence primeiro, agrupado por dia.
export function fallbackPlan(items, days = 3) {
  const urgent = items
    .filter((i) => i.quantity > 0 && (daysUntil(i.expiresAt) ?? 99) >= 0)
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
    .slice(0, days * 3);
  const meals = [];
  for (let d = 0; d < days; d += 1) {
    const uses = urgent.slice(d * 3, d * 3 + 3).map((i) => i.name);
    if (uses.length) {
      meals.push({
        day: `Dia ${d + 1}`,
        name: `Refeição com ${uses.join(', ')}`,
        uses,
        missing: [],
        steps: ['A IA está indisponível agora. Estes são os itens que vencem primeiro: priorize-os nesta refeição.'],
        minutes: null,
      });
    }
  }
  return { title: 'Prioridades da despensa (sem IA)', meals, tips: [], source: 'fallback' };
}
