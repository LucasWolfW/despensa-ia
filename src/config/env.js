// Lê as variáveis de ambiente (prefixo EXPO_PUBLIC_ é embutido pelo Expo no bundle).
// Nenhuma chave fica no código-fonte: ver .env.example e ADR-04.
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
export const GEMINI_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.8-flash';
// Modelo reserva, usado quando o principal está sobrecarregado ou indisponível (ADR-07).
export const GEMINI_FALLBACK_MODEL = process.env.EXPO_PUBLIC_GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite';

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
