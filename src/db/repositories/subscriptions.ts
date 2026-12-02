import type { SQLiteDatabase } from 'expo-sqlite';

import type { FrequencyKind, NewSubscription, Subscription } from '@/types';

interface SubscriptionRow {
  id: number;
  name: string;
  amount_minor: number;
  currency: string;
  category_id: number | null;
  frequency_kind: FrequencyKind;
  frequency_every: number;
  first_due_date: string;
  last_due_date: string | null;
  icon_path: string | null;
  payment_method: string;
  notes: string | null;
  url: string | null;
  reminder: number | null;
  free_trial: number;
  paused: number;
  created_at: string;
  updated_at: string;
}

const COLUMNS = `
  id, name, amount_minor, currency, category_id, frequency_kind, frequency_every,
  first_due_date, last_due_date, icon_path, payment_method, notes, url, reminder,
  free_trial, paused, created_at, updated_at
`;

function mapRow(row: SubscriptionRow): Subscription {
  return {
    id: row.id,
    name: row.name,
    amountMinor: row.amount_minor,
    currency: row.currency,
    categoryId: row.category_id,
    frequency: { kind: row.frequency_kind, every: row.frequency_every },
    firstDueDate: row.first_due_date,
    lastDueDate: row.last_due_date,
    iconPath: row.icon_path,
    paymentMethod: row.payment_method as Subscription['paymentMethod'],
    notes: row.notes,
    url: row.url,
    reminder: row.reminder as Subscription['reminder'],
    freeTrial: row.free_trial === 1,
    paused: row.paused === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listSubscriptions(db: SQLiteDatabase): Promise<Subscription[]> {
  const rows = await db.getAllAsync<SubscriptionRow>(
    `SELECT ${COLUMNS} FROM subscriptions ORDER BY name COLLATE NOCASE`,
  );
  return rows.map(mapRow);
}

export async function getSubscription(
  db: SQLiteDatabase,
  id: number,
): Promise<Subscription | null> {
  const row = await db.getFirstAsync<SubscriptionRow>(
    `SELECT ${COLUMNS} FROM subscriptions WHERE id = ?`,
    id,
  );
  return row ? mapRow(row) : null;
}

export async function createSubscription(
  db: SQLiteDatabase,
  input: NewSubscription,
): Promise<Subscription> {
  const now = new Date().toISOString();
  const result = await db.runAsync(
    `INSERT INTO subscriptions (
      name, amount_minor, currency, category_id, frequency_kind, frequency_every,
      first_due_date, last_due_date, icon_path, payment_method, notes, url,
      reminder, free_trial, paused, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.name,
    input.amountMinor,
    input.currency,
    input.categoryId,
    input.frequency.kind,
    input.frequency.every,
    input.firstDueDate,
    input.lastDueDate,
    input.iconPath,
    input.paymentMethod,
    input.notes,
    input.url,
    input.reminder,
    input.freeTrial ? 1 : 0,
    input.paused ? 1 : 0,
    now,
    now,
  );
  return (await getSubscription(db, result.lastInsertRowId))!;
}

export async function updateSubscription(
  db: SQLiteDatabase,
  id: number,
  input: NewSubscription,
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE subscriptions SET
      name = ?, amount_minor = ?, currency = ?, category_id = ?,
      frequency_kind = ?, frequency_every = ?, first_due_date = ?,
      last_due_date = ?, icon_path = ?, payment_method = ?, notes = ?,
      url = ?, reminder = ?, free_trial = ?, paused = ?, updated_at = ?
    WHERE id = ?`,
    input.name,
    input.amountMinor,
    input.currency,
    input.categoryId,
    input.frequency.kind,
    input.frequency.every,
    input.firstDueDate,
    input.lastDueDate,
    input.iconPath,
    input.paymentMethod,
    input.notes,
    input.url,
    input.reminder,
    input.freeTrial ? 1 : 0,
    input.paused ? 1 : 0,
    now,
    id,
  );
}

export async function setSubscriptionPaused(
  db: SQLiteDatabase,
  id: number,
  paused: boolean,
): Promise<void> {
  await db.runAsync(
    'UPDATE subscriptions SET paused = ?, updated_at = ? WHERE id = ?',
    paused ? 1 : 0,
    new Date().toISOString(),
    id,
  );
}

export async function deleteSubscription(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM subscriptions WHERE id = ?', id);
}

export async function deleteAllSubscriptions(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM subscriptions');
}

/** Duplicates a subscription, keeping all fields except the name and id. */
export async function duplicateSubscription(
  db: SQLiteDatabase,
  id: number,
): Promise<Subscription> {
  const source = await getSubscription(db, id);
  if (!source) throw new Error(`Subscription ${id} not found`);
  const {
    name: _name,
    id: _id,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    ...rest
  } = source;
  return createSubscription(db, { ...rest, name: `${source.name} (copie)`, paused: false });
}
