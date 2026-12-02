import type { SQLiteDatabase } from 'expo-sqlite';

import type { AppSettings, ReminderDays, ThemePreference } from '@/types';

export const DEFAULT_SETTINGS: AppSettings = {
  defaultCurrency: 'EUR',
  theme: 'system',
  defaultReminder: null,
  notificationsEnabled: false,
  appLockEnabled: false,
};

interface SettingsRow {
  key: string;
  value: string;
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return value === '1';
}

function parseReminder(value: string | undefined): ReminderDays | null {
  if (value === undefined || value === '') return null;
  const n = Number(value);
  return n === 0 || n === 1 || n === 3 || n === 7 ? (n as ReminderDays) : null;
}

export async function getSettings(db: SQLiteDatabase): Promise<AppSettings> {
  const rows = await db.getAllAsync<SettingsRow>('SELECT key, value FROM settings');
  const map = new Map(rows.map((row) => [row.key, row.value]));

  return {
    defaultCurrency: map.get('default_currency') ?? DEFAULT_SETTINGS.defaultCurrency,
    theme: (map.get('theme') as ThemePreference | undefined) ?? DEFAULT_SETTINGS.theme,
    defaultReminder: parseReminder(map.get('default_reminder')),
    notificationsEnabled: parseBool(
      map.get('notifications_enabled'),
      DEFAULT_SETTINGS.notificationsEnabled,
    ),
    appLockEnabled: parseBool(map.get('app_lock_enabled'), DEFAULT_SETTINGS.appLockEnabled),
  };
}

export async function setSetting(
  db: SQLiteDatabase,
  key: string,
  value: string,
): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

export async function clearSettings(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM settings');
}

export async function saveSettings(db: SQLiteDatabase, settings: AppSettings): Promise<void> {
  await db.withTransactionAsync(async () => {
    await setSetting(db, 'default_currency', settings.defaultCurrency);
    await setSetting(db, 'theme', settings.theme);
    await setSetting(
      db,
      'default_reminder',
      settings.defaultReminder === null ? '' : String(settings.defaultReminder),
    );
    await setSetting(db, 'notifications_enabled', settings.notificationsEnabled ? '1' : '0');
    await setSetting(db, 'app_lock_enabled', settings.appLockEnabled ? '1' : '0');
  });
}
