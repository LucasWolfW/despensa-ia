// Lê as variáveis de ambiente (prefixo EXPO_PUBLIC_ é embutido pelo Expo no bundle).
// Nenhuma chave fica no código-fonte: ver .env.example e ADR-04.
export const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
export const GEMINI_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-2.5-flash';
