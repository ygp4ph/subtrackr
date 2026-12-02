// Database client: connection, versioned migrations and default-data seeding.

import * as SQLite from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_CATEGORIES } from '@/constants/categories';
import { DATABASE_VERSION, MIGRATIONS } from './schema';

export const DATABASE_NAME = 'subtrackr.db';

/**
 * Runs pending migrations and seeds default data. Safe to call on every launch:
 * the version is tracked in `PRAGMA user_version`.
 */
export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < DATABASE_VERSION) {
    await db.withTransactionAsync(async () => {
      for (let version = currentVersion + 1; version <= DATABASE_VERSION; version++) {
        const sql = MIGRATIONS[version];
        if (sql) await db.execAsync(sql);
      }
      await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
    });
  }

  await seedDefaultCategories(db);
}

export async function seedDefaultCategories(db: SQLiteDatabase): Promise<void> {
  const count = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM categories',
  );
  if ((count?.count ?? 0) > 0) return;

  const statement = await db.prepareAsync(
    'INSERT INTO categories (name, color, symbol, is_custom, sort_order) VALUES ($name, $color, $symbol, 0, $sortOrder)',
  );
  try {
    for (let index = 0; index < DEFAULT_CATEGORIES.length; index++) {
      const category = DEFAULT_CATEGORIES[index];
      await statement.executeAsync({
        $name: category.name,
        $color: category.color,
        $symbol: category.symbol,
        $sortOrder: index,
      });
    }
  } finally {
    await statement.finalizeAsync();
  }
}

/** Opens the database directly (for non-React contexts such as export/import). */
export function openDatabase(): Promise<SQLiteDatabase> {
  return SQLite.openDatabaseAsync(DATABASE_NAME);
}
