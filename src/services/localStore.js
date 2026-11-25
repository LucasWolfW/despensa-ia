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
