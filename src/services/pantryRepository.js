import { loadLocal, saveLocal } from './localStore';
import { newId } from '../utils/items';

// ETAPA 2: somente persistência LOCAL (AsyncStorage).
// Na Etapa 3 este módulo passa a sincronizar com o Firestore mantendo a mesma interface.
export async function getCachedItems(uid) {
  return loadLocal(uid, 'items', []);
}

export async function syncItems(uid) {
  const items = await getCachedItems(uid);
  return { items, pendingCount: 0 };
}

export async function upsertItem(uid, item) {
  const now = new Date().toISOString();
  const full = { ...item, id: item.id || newId(), createdAt: item.createdAt || now, updatedAt: now };
  const cached = await getCachedItems(uid);
  await saveLocal(uid, 'items', [...cached.filter((i) => i.id !== full.id), full]);
  return { item: full, offline: false };
}

export async function removeItem(uid, id) {
  const cached = await getCachedItems(uid);
  await saveLocal(uid, 'items', cached.filter((i) => i.id !== id));
  return { offline: false };
}

export async function listPlans(uid) {
  return loadLocal(uid, 'plans', []);
}

export async function savePlan(uid, plan) {
  const saved = { ...plan, id: newId(), createdAt: new Date().toISOString() };
  const plans = await listPlans(uid);
  await saveLocal(uid, 'plans', [saved, ...plans]);
  return saved;
}

export async function deletePlan(uid, id) {
  const plans = await listPlans(uid);
  await saveLocal(uid, 'plans', plans.filter((p) => p.id !== id));
}
