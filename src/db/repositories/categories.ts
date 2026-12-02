import type { SQLiteDatabase } from 'expo-sqlite';

import type { Category } from '@/types';

interface CategoryRow {
  id: number;
  name: string;
  color: string;
  symbol: string | null;
  is_custom: number;
  sort_order: number;
}

export interface NewCategory {
  name: string;
  color: string;
  symbol: string | null;
}

function mapRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    symbol: row.symbol,
    isCustom: row.is_custom === 1,
    sortOrder: row.sort_order,
  };
}

export async function listCategories(db: SQLiteDatabase): Promise<Category[]> {
  const rows = await db.getAllAsync<CategoryRow>(
    'SELECT * FROM categories ORDER BY sort_order, id',
  );
  return rows.map(mapRow);
}

export async function getCategory(
  db: SQLiteDatabase,
  id: number,
): Promise<Category | null> {
  const row = await db.getFirstAsync<CategoryRow>(
    'SELECT * FROM categories WHERE id = ?',
    id,
  );
  return row ? mapRow(row) : null;
}

export async function createCategory(
  db: SQLiteDatabase,
  input: NewCategory,
): Promise<Category> {
  const result = await db.runAsync(
    'INSERT INTO categories (name, color, symbol, is_custom, sort_order) VALUES (?, ?, ?, 1, (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM categories))',
    input.name,
    input.color,
    input.symbol,
  );
  return (await getCategory(db, result.lastInsertRowId))!;
}

export async function updateCategory(
  db: SQLiteDatabase,
  id: number,
  input: NewCategory,
): Promise<void> {
  await db.runAsync(
    'UPDATE categories SET name = ?, color = ?, symbol = ? WHERE id = ?',
    input.name,
    input.color,
    input.symbol,
    id,
  );
}

export async function deleteCategory(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

export async function deleteAllCategories(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM categories');
}

export async function insertCategory(
  db: SQLiteDatabase,
  input: {
    name: string;
    color: string;
    symbol: string | null;
    isCustom: boolean;
    sortOrder: number;
  },
): Promise<Category> {
  const result = await db.runAsync(
    'INSERT INTO categories (name, color, symbol, is_custom, sort_order) VALUES (?, ?, ?, ?, ?)',
    input.name,
    input.color,
    input.symbol,
    input.isCustom ? 1 : 0,
    input.sortOrder,
  );
  return (await getCategory(db, result.lastInsertRowId))!;
}
