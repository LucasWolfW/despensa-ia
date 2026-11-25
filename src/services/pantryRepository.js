import {
  collection, doc, getDocs, setDoc, deleteDoc, query, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { loadLocal, saveLocal } from './localStore';
import { newId } from '../utils/items';

// Persistência REMOTA (Firestore) + LOCAL (AsyncStorage).
// Estratégia: escreve primeiro no cache local (UI instantânea), depois no Firestore.
// Operações que falham por falta de rede vão para uma fila "pending" e são
// reenviadas no próximo sync(). Ver ADR-02.

const itemsCol = (uid) => collection(db, 'users', uid, 'items');
const plansCol = (uid) => collection(db, 'users', uid, 'plans');

export async function getCachedItems(uid) {
  return loadLocal(uid, 'items', []);
}

async function setCache(uid, items) {
  await saveLocal(uid, 'items', items);
}

async function enqueue(uid, op) {
  const pending = await loadLocal(uid, 'pending', []);
  pending.push(op);
  await saveLocal(uid, 'pending', pending);
}

async function flushPending(uid) {
  const pending = await loadLocal(uid, 'pending', []);
  const rest = [];
  for (const op of pending) {
    try {
      if (op.type === 'upsert') await setDoc(doc(itemsCol(uid), op.item.id), toRemote(op.item));
      if (op.type === 'delete') await deleteDoc(doc(itemsCol(uid), op.id));
    } catch {
      rest.push(op);
    }
  }
  await saveLocal(uid, 'pending', rest);
  return rest.length;
}

function toRemote(item) {
  const { id, ...data } = item;
  return { ...data, updatedAt: serverTimestamp() };
}

function fromRemote(snap) {
  const d = snap.data();
  return {
    ...d,
    id: snap.id,
    createdAt: typeof d.createdAt === 'string' ? d.createdAt : null,
    updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : null,
  };
}

// Busca do servidor (após enviar pendências) e atualiza o cache.
export async function syncItems(uid) {
  const left = await flushPending(uid);
  const snap = await getDocs(query(itemsCol(uid), orderBy('expiresAt')));
  const items = snap.docs.map(fromRemote);
  await setCache(uid, items);
  return { items, pendingCount: left };
}

export async function upsertItem(uid, item) {
  const now = new Date().toISOString();
  const full = { ...item, id: item.id || newId(), createdAt: item.createdAt || now };
  const cached = await getCachedItems(uid);
  const next = [...cached.filter((i) => i.id !== full.id), full];
  await setCache(uid, next);
  try {
    await setDoc(doc(itemsCol(uid), full.id), toRemote(full));
    return { item: full, offline: false };
  } catch {
    await enqueue(uid, { type: 'upsert', item: full });
    return { item: full, offline: true };
  }
}

export async function removeItem(uid, id) {
  const cached = await getCachedItems(uid);
  await setCache(uid, cached.filter((i) => i.id !== id));
  try {
    await deleteDoc(doc(itemsCol(uid), id));
    return { offline: false };
  } catch {
    await enqueue(uid, { type: 'delete', id });
    return { offline: true };
  }
}

// Planos de refeição salvos (gerados pela IA).
export async function listPlans(uid) {
  try {
    const snap = await getDocs(query(plansCol(uid), orderBy('createdAt', 'desc')));
    const plans = snap.docs.map((s) => ({ id: s.id, ...s.data() }));
    await saveLocal(uid, 'plans', plans);
    return plans;
  } catch {
    return loadLocal(uid, 'plans', []);
  }
}

export async function savePlan(uid, plan) {
  const id = newId();
  const data = { ...plan, createdAt: new Date().toISOString() };
  await setDoc(doc(plansCol(uid), id), data);
  return { id, ...data };
}

export async function deletePlan(uid, id) {
  await deleteDoc(doc(plansCol(uid), id));
}
