import AsyncStorage from '@react-native-async-storage/async-storage';

// Persistência LOCAL: cache da despensa por usuário, para o app abrir
// rápido e funcionar sem internet (leitura e escrita). Ver ADR-02.
const key = (uid, name) => `@despensa:${uid}:${name}`;

export async function loadLocal(uid, name, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key(uid, name));
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export async function saveLocal(uid, name, value) {
  try {
    await AsyncStorage.setItem(key(uid, name), JSON.stringify(value));
  } catch {
    // falha de disco não deve derrubar o app
  }
}

export async function clearLocal(uid) {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(`@despensa:${uid}:`)));
}

// Último e-mail que entrou no app, para já vir preenchido no login.
// Só o e-mail: a senha nunca é guardada.
const LAST_EMAIL = '@despensa:lastEmail';

export async function saveLastEmail(email) {
  try { if (email) await AsyncStorage.setItem(LAST_EMAIL, email); } catch { /* sem disco: ignora */ }
}

export async function loadLastEmail() {
  try { return (await AsyncStorage.getItem(LAST_EMAIL)) || ''; } catch { return ''; }
}
