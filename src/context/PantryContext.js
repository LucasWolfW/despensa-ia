import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import * as repo from '../services/pantryRepository';
import { rescheduleExpiryReminders } from '../services/notifications';

const PantryContext = createContext(null);

export function PantryProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState(null);
  const [offline, setOffline] = useState(false);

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

  const saveMany = useCallback(async (list) => {
    const saved = [];
    for (const it of list) saved.push(await saveItem(it));
    return saved;
  }, [saveItem]);

  const deleteItem = useCallback(async (id) => {
    const res = await repo.removeItem(uid, id);
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== id);
      rescheduleExpiryReminders(next);
      return next;
    });
    if (res.offline) setOffline(true);
  }, [uid]);

  const value = useMemo(() => ({
    items, status, error, offline, refresh, saveItem, saveMany, deleteItem,
    getItem: (id) => items.find((i) => i.id === id),
  }), [items, status, error, offline, refresh, saveItem, saveMany, deleteItem]);

  return <PantryContext.Provider value={value}>{children}</PantryContext.Provider>;
}

export const usePantry = () => useContext(PantryContext);
