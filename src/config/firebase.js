import { Platform } from 'react-native';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebaseConfig, isFirebaseConfigured } from './env';

// O Expo Router carrega todas as rotas ao abrir o app, e elas importam este
// arquivo. Sem o .env preenchido, o Firebase não é iniciado e o layout raiz
// mostra a tela "Configuração ausente" em vez de quebrar.
let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);

  // Sessão persistente: o token do Firebase Auth fica salvo no AsyncStorage,
  // então o usuário continua logado ao reabrir o app. No navegador,
  // getReactNativePersistence não existe e o getAuth já guarda a sessão.
  if (Platform.OS === 'web') {
    auth = getAuth(app);
  } else {
    try {
      auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
    } catch {
      auth = getAuth(app); // já inicializado (recarga rápida)
    }
  }

  db = getFirestore(app);
}

export { app, auth, db };
