// Lista os modelos do Gemini disponíveis para a chave do .env e testa quais
// estão respondendo agora. Uso: node --env-file=.env scripts/testar-modelos-gemini.mjs
const KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
if (!KEY) { console.error('Defina EXPO_PUBLIC_GEMINI_API_KEY no .env'); process.exit(1); }
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const headers = { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' };

const list = await fetch(`${BASE}/models?pageSize=200`, { headers }).then((r) => r.json());
const models = (list.models || [])
  .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
  .map((m) => m.name.replace('models/', ''))
  .filter((n) => /^gemini/.test(n) && !/tts|image|embedding|audio|live/.test(n));

console.log(`${models.length} modelos com generateContent. Testando...\n`);
const results = await Promise.all(models.map(async (m) => {
  const t0 = Date.now();
  try {
    const r = await fetch(`${BASE}/models/${m}:generateContent`, {
      method: 'POST', headers, signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ contents: [{ parts: [{ text: 'Responda apenas: ok' }] }] }),
    });
    const body = await r.json().catch(() => ({}));
    const msg = body?.error?.message?.slice(0, 70) || (r.ok ? 'respondeu' : '');
    return { m, status: r.status, ms: Date.now() - t0, msg };
  } catch (e) {
    return { m, status: 'erro', ms: Date.now() - t0, msg: e.name };
  }
}));
results.sort((a, b) => (a.status === 200 ? -1 : 1) - (b.status === 200 ? -1 : 1) || a.m.localeCompare(b.m));
for (const r of results) console.log(`${r.status === 200 ? 'OK ' : '-- '} ${String(r.status).padEnd(4)} ${r.m.padEnd(34)} ${String(r.ms).padStart(6)} ms  ${r.msg}`);
