import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { ThemeContext } from '@/constants/theme';
import { getSettings } from '@/db/repositories/settings';
import type { ThemePreference } from '@/types';

/** Provides the theme preference (loaded from settings) to the whole app. */
export function ThemePreferenceProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [preference, setPreference] = useState<ThemePreference>('system');

  useEffect(() => {
    let active = true;
    getSettings(db).then((settings) => {
      if (active) setPreference(settings.theme);
    });
    return () => {
      active = false;
    };
  }, [db]);

  return (
    <ThemeContext.Provider value={{ preference, setPreference }}>{children}</ThemeContext.Provider>
  );
}
