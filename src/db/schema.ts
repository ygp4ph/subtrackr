// Database schema and versioned migrations.
//
// Never change a shipped schema without adding a migration: the on-device
// database is the user's only copy. `DATABASE_VERSION` is written to
// `PRAGMA user_version`; each migration runs once, in order.

export const DATABASE_VERSION = 1;

/**
 * Ordered migrations. Index 0 is unused (a fresh database starts at
 * `user_version = 0`); index `n` upgrades from version `n - 1` to `n`.
 */
export const MIGRATIONS: readonly string[] = [
  '',
  // v1: initial schema.
  `
  CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL,
    symbol TEXT,
    is_custom INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    amount_minor INTEGER NOT NULL,
    currency TEXT NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    frequency_kind TEXT NOT NULL,
    frequency_every INTEGER NOT NULL DEFAULT 1,
    first_due_date TEXT NOT NULL,
    last_due_date TEXT,
    icon_path TEXT,
    payment_method TEXT NOT NULL,
    notes TEXT,
    url TEXT,
    reminder INTEGER,
    free_trial INTEGER NOT NULL DEFAULT 0,
    paused INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX idx_subscriptions_category ON subscriptions(category_id);

  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE exchange_rates (
    from_currency TEXT NOT NULL,
    to_currency TEXT NOT NULL,
    rate REAL NOT NULL,
    PRIMARY KEY (from_currency, to_currency)
  );
  `,
];
