import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { DEFAULT_SETTINGS, getSettings, saveSettings } from '@/db/repositories/settings';
import type { AppSettings } from '@/types';

/** Loads settings once and exposes an `update` that persists changes immediately. */
export function useSettingsManager(): {
  settings: AppSettings;
  loaded: boolean;
  update: (patch: Partial<AppSettings>) => void;
} {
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

  function update(patch: Partial<AppSettings>) {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(db, next);
      return next;
    });
  }

  return { settings, loaded, update };
}
