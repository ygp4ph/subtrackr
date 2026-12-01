import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { listCategories } from '@/db/repositories/categories';
import { DEFAULT_SETTINGS, getSettings } from '@/db/repositories/settings';
import { getSubscription, listSubscriptions } from '@/db/repositories/subscriptions';
import type { AppSettings, Category, Subscription } from '@/types';

export function useCategories(): { categories: Category[]; loaded: boolean } {
  const db = useSQLiteContext();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    listCategories(db).then((rows) => {
      if (active) {
        setCategories(rows);
        setLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [db]);

  return { categories, loaded };
}

export function useSettings(): { settings: AppSettings; loaded: boolean } {
  const db = useSQLiteContext();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getSettings(db).then((value) => {
      if (active) {
        setSettings(value);
        setLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [db]);

  return { settings, loaded };
}

export function useSubscriptions(): {
  subscriptions: Subscription[];
  refresh: () => void;
} {
  const db = useSQLiteContext();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    listSubscriptions(db).then((rows) => {
      if (active) setSubscriptions(rows);
    });
    return () => {
      active = false;
    };
  }, [db, version]);

  return { subscriptions, refresh };
}

export function useSubscription(id: number | null): {
  subscription: Subscription | null;
  refresh: () => void;
} {
  const db = useSQLiteContext();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (id == null) return;
    let active = true;
    getSubscription(db, id).then((row) => {
      if (active) setSubscription(row);
    });
    return () => {
      active = false;
    };
  }, [db, id, version]);

  return { subscription, refresh };
}
