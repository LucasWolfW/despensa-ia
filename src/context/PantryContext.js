import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import * as repo from '../services/pantryRepository';
import { rescheduleExpiryReminders } from '../services/notifications';
import { loadUserData, saveUserFields, bumpStat, monthKey } from '../services/userData';
import { expiryStatus } from '../utils/dates';
import { newId } from '../utils/items';

// Nome normalizado para comparar itens ("Leite Integral " == "leite integral").
export const normName = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

const PantryContext = createContext(null);

export function PantryProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState(null);
  const [offline, setOffline] = useState(false);
  const [userData, setUserData] = useState({ shopping: [], barcodes: {}, stats: {} });

  const sortItems = (list) => [...list].sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));

  const refresh = useCallback(async () => {
    if (!uid) return;
    setError(null);
    try {
      const { items: fresh, pendingCount } = await repo.syncItems(uid);
      setItems(sortItems(fresh));
      setOffline(pendingCount > 0);
      setStatus('ready');
      rescheduleExpiryReminders(fresh);
    } catch (e) {
      // sem rede: mantém o cache local e avisa
      const cached = await repo.getCachedItems(uid);
      setItems(sortItems(cached));
      setOffline(true);
      if (cached.length) setStatus('ready');
      else {
        setStatus('error');
        setError('Não foi possível carregar sua despensa. Verifique a conexão.');
      }
    }
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    (async () => {
      setStatus('loading');
      const cached = await repo.getCachedItems(uid);
      if (alive && cached.length) {
        setItems(sortItems(cached));
        setStatus('ready');
      }
      if (alive) refresh();
      const ud = await loadUserData(uid);
      if (alive) setUserData(ud);
    })();
    return () => { alive = false; };
  }, [uid, refresh]);

  const saveItem = useCallback(async (item) => {
    const res = await repo.upsertItem(uid, item);
    setItems((prev) => {
      const next = sortItems([...prev.filter((i) => i.id !== res.item.id), res.item]);
      rescheduleExpiryReminders(next);
      return next;
    });
    if (res.offline) setOffline(true);
    return res.item;
  }, [uid]);

  // Salva vários itens (tela de revisão) juntando repetidos: mesmo nome, local
  // e unidade somam a quantidade e ficam com a validade mais próxima. Vale
  // contra o que já está na despensa e dentro da própria lista.
  const saveMany = useCallback(async (list) => {
    const key = (i) => `${normName(i.name)}|${i.location}|${i.unit}`;
    const pool = new Map(items.map((i) => [key(i), i]));
    const touched = new Map();
    let merged = 0;
    for (const it of list) {
      const k = key(it);
      const prev = touched.get(k) || pool.get(k);
      if (prev) {
        merged += 1;
        touched.set(k, {
          ...prev,
          quantity: +(Number(prev.quantity) + Number(it.quantity)).toFixed(3),
          expiresAt: it.expiresAt < prev.expiresAt ? it.expiresAt : prev.expiresAt,
          estimated: prev.estimated && it.estimated,
        });
      } else {
        touched.set(k, it);
      }
    }
    const saved = [];
    for (const it of touched.values()) saved.push(await saveItem(it));
    return { saved, merged };
  }, [items, saveItem]);

  // ---------- lista de compras, estatísticas e memória de códigos ----------
  const updateUser = useCallback((fields) => {
    setUserData((prev) => {
      const next = { ...prev, ...fields };
      saveUserFields(uid, fields, next);
      return next;
    });
  }, [uid]);

  const addStat = useCallback((kind, n = 1) => {
    setUserData((prev) => {
      const m = monthKey();
      const cur = prev.stats[m] || {};
      const next = { ...prev, stats: { ...prev.stats, [m]: { ...cur, [kind]: (cur[kind] || 0) + n } } };
      bumpStat(uid, kind, next, n);
      return next;
    });
  }, [uid]);

  const addToShopping = useCallback((names) => {
    setUserData((prev) => {
      const have = new Set(prev.shopping.filter((s) => !s.done).map((s) => normName(s.name)));
      const add = [...new Set(names.map((n) => String(n).trim()).filter(Boolean))]
        .filter((n) => !have.has(normName(n)))
        .map((name) => ({ id: newId(), name, done: false, createdAt: new Date().toISOString() }));
      if (!add.length) return prev;
      const shopping = [...add, ...prev.shopping];
      const next = { ...prev, shopping };
      saveUserFields(uid, { shopping }, next);
      return next;
    });
  }, [uid]);

  const setShopping = useCallback((shopping) => updateUser({ shopping }), [updateUser]);

  const rememberBarcode = useCallback((code, info) => {
    if (!code) return;
    setUserData((prev) => {
      const barcodes = { ...prev.barcodes, [code]: info };
      const next = { ...prev, barcodes };
      saveUserFields(uid, { barcodes: { [code]: info } }, next);
      return next;
    });
  }, [uid]);

  const deleteItem = useCallback(async (id) => {
    const res = await repo.removeItem(uid, id);
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== id);
      rescheduleExpiryReminders(next);
      return next;
    });
    if (res.offline) setOffline(true);
  }, [uid]);

  // Consome parte (ou tudo) de um item. Conta para o painel: usado a tempo ou,
  // se já estava vencido, desperdiçado. Quando acaba, vai para a lista de compras.
  const consume = useCallback(async (item, amount) => {
    const used = Math.min(Number(amount), Number(item.quantity));
    const left = Math.max(0, +(Number(item.quantity) - used).toFixed(3));
    addStat(expiryStatus(item.expiresAt).key === 'expired' ? 'wasted' : 'used');
    if (left === 0) {
      await deleteItem(item.id);
      addToShopping([item.name]);
      return { finished: true };
    }
    await saveItem({ ...item, quantity: left });
    return { finished: false, left };
  }, [addStat, addToShopping, deleteItem, saveItem]);

  // Jogar fora: remove e conta como desperdício.
  const discard = useCallback(async (item) => {
    addStat('wasted');
    await deleteItem(item.id);
  }, [addStat, deleteItem]);

  const value = useMemo(() => ({
    items, status, error, offline, refresh, saveItem, saveMany, deleteItem,
    consume, discard,
    shopping: userData.shopping, addToShopping, setShopping,
    stats: userData.stats, barcodes: userData.barcodes, rememberBarcode,
    getItem: (id) => items.find((i) => i.id === id),
  }), [items, status, error, offline, refresh, saveItem, saveMany, deleteItem, consume, discard,
    userData, addToShopping, setShopping, rememberBarcode]);

  return <PantryContext.Provider value={value}>{children}</PantryContext.Provider>;
}

export const usePantry = () => useContext(PantryContext);
