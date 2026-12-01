import { doc, getDoc, increment, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { loadLocal, saveLocal } from './localStore';

// Dados do usuário que não são itens da despensa, guardados no próprio
// documento users/{uid} (as regras do Firestore já liberam esse documento só
// para o dono, sem precisar de novas coleções):
//  - shopping: lista de compras [{ id, name, done, createdAt }]
//  - barcodes: o que o usuário escolheu para cada código { [codigo]: { name, location, category, unit } }
//  - stats: contagem anti-desperdício por mês { 'AAAA-MM': { used, wasted } }
// Cópia local no AsyncStorage para abrir rápido e funcionar offline.

const EMPTY = { shopping: [], barcodes: {}, stats: {} };
const userDoc = (uid) => doc(db, 'users', uid);

export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export async function loadUserData(uid) {
  const cached = await loadLocal(uid, 'userdata', EMPTY);
  try {
    const snap = await getDoc(userDoc(uid));
    const d = snap.exists() ? snap.data() : {};
    const data = {
      shopping: Array.isArray(d.shopping) ? d.shopping : cached.shopping || [],
      barcodes: d.barcodes || cached.barcodes || {},
      stats: d.stats || cached.stats || {},
    };
    await saveLocal(uid, 'userdata', data);
    return data;
  } catch {
    return { ...EMPTY, ...cached };
  }
}

// Grava campos inteiros (ex.: a lista de compras toda). Sem rede, fica no
// cache local e vai junto na próxima gravação que der certo.
export async function saveUserFields(uid, fields, fullLocal) {
  await saveLocal(uid, 'userdata', fullLocal);
  try {
    await setDoc(userDoc(uid), fields, { merge: true });
    return true;
  } catch {
    return false;
  }
}

// Soma no contador do mês com increment(), sem precisar ler antes.
export async function bumpStat(uid, kind, fullLocal, n = 1) {
  await saveLocal(uid, 'userdata', fullLocal);
  try {
    await setDoc(userDoc(uid), { stats: { [monthKey()]: { [kind]: increment(n) } } }, { merge: true });
  } catch {
    // offline: o número local já foi atualizado
  }
}
