// JSON backup: export, import (merge/replace) and full erase.

import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Alert } from 'react-native';

import { seedDefaultCategories } from '@/db/client';
import {
  deleteAllCategories,
  insertCategory,
  listCategories,
} from '@/db/repositories/categories';
import {
  deleteAllExchangeRates,
  listExchangeRates,
  setExchangeRate,
} from '@/db/repositories/exchange-rates';
import {
  clearSettings,
  DEFAULT_SETTINGS,
  getSettings,
  saveSettings,
} from '@/db/repositories/settings';
import {
  createSubscription,
  deleteAllSubscriptions,
  listSubscriptions,
  updateSubscription,
} from '@/db/repositories/subscriptions';
import { deleteAllIcons } from '@/features/subscriptions/icons';
import type { AppSettings, Category, ExchangeRate, NewSubscription } from '@/types';

const BACKUP_VERSION = 1;

type BackupSubscription = NewSubscription & { iconBase64: string | null };

interface BackupFile {
  version: number;
  exportedAt: string;
  subscriptions: BackupSubscription[];
  categories: Category[];
  settings: AppSettings;
  exchangeRates: ExchangeRate[];
}

async function gatherBackup(db: SQLiteDatabase): Promise<BackupFile> {
  const [subscriptions, categories, settings, exchangeRates] = await Promise.all([
    listSubscriptions(db),
    listCategories(db),
    getSettings(db),
    listExchangeRates(db),
  ]);

  const subscriptionsWithIcons = await Promise.all(
    subscriptions.map(async (subscription) => {
      let iconBase64: string | null = null;
      if (subscription.iconPath) {
        const file = new File(Paths.document, ...subscription.iconPath.split('/'));
        if (file.exists) iconBase64 = await file.base64();
      }
      const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = subscription;
      return { ...rest, iconBase64 };
    }),
  );

  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    subscriptions: subscriptionsWithIcons,
    categories,
    settings,
    exchangeRates,
  };
}

export async function exportBackup(db: SQLiteDatabase): Promise<void> {
  const backup = await gatherBackup(db);

  const file = new File(Paths.cache, 'subtrackr-backup.json');
  file.create({ overwrite: true });
  await file.write(JSON.stringify(backup, null, 2));

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Exporter Subtrackr',
    });
  } else {
    Alert.alert('Export', `Sauvegarde créée : ${file.uri}`);
  }
}

type ValidationResult =
  | { ok: true; backup: BackupFile }
  | { ok: false; error: string };

function validateBackup(data: unknown): ValidationResult {
  if (typeof data !== 'object' || data === null) {
    return { ok: false, error: 'Fichier invalide.' };
  }
  const record = data as Record<string, unknown>;
  if (record.version !== BACKUP_VERSION) {
    return { ok: false, error: 'Version de sauvegarde non prise en charge.' };
  }
  if (
    !Array.isArray(record.subscriptions) ||
    !Array.isArray(record.categories) ||
    !Array.isArray(record.exchangeRates) ||
    typeof record.settings !== 'object' ||
    record.settings === null
  ) {
    return { ok: false, error: 'Fichier incomplet ou corrompu.' };
  }
  return { ok: true, backup: record as unknown as BackupFile };
}

async function writeIconFromBase64(base64: string, id: number): Promise<string> {
  const iconsDir = new Directory(Paths.document, 'icons');
  iconsDir.create({ intermediates: true, idempotent: true });
  const file = new File(iconsDir, `${id}.png`);
  await file.write(base64, { encoding: 'base64' });
  return `icons/${id}.png`;
}

async function applyBackup(
  db: SQLiteDatabase,
  backup: BackupFile,
  mode: 'merge' | 'replace',
): Promise<void> {
  if (mode === 'replace') {
    deleteAllIcons();
    await deleteAllSubscriptions(db);
    await deleteAllCategories(db);
    await deleteAllExchangeRates(db);
    await clearSettings(db);
    await saveSettings(db, backup.settings);
  }

  await db.withTransactionAsync(async () => {
    // Categories: insert (dedupe by name in merge mode), mapping name -> new id.
    const existing = mode === 'merge' ? await listCategories(db) : [];
    const nameToId = new Map<string, number>();
    for (const category of existing) nameToId.set(category.name, category.id);

    for (const category of backup.categories) {
      if (nameToId.has(category.name)) continue;
      const created = await insertCategory(db, {
        name: category.name,
        color: category.color,
        symbol: category.symbol,
        isCustom: category.isCustom,
        sortOrder: category.sortOrder,
      });
      nameToId.set(category.name, created.id);
    }

    const oldIdToName = new Map<number, string>();
    for (const category of backup.categories) oldIdToName.set(category.id, category.name);

    // Subscriptions, re-mapping category ids by name.
    for (const subscription of backup.subscriptions) {
      const oldName =
        subscription.categoryId != null ? oldIdToName.get(subscription.categoryId) : undefined;
      const categoryId = oldName != null ? (nameToId.get(oldName) ?? null) : null;

      const newSubscription: NewSubscription = {
        name: subscription.name,
        amountMinor: subscription.amountMinor,
        currency: subscription.currency,
        categoryId,
        frequency: subscription.frequency,
        firstDueDate: subscription.firstDueDate,
        lastDueDate: subscription.lastDueDate,
        iconPath: null,
        paymentMethod: subscription.paymentMethod,
        notes: subscription.notes,
        url: subscription.url,
        reminder: subscription.reminder,
        freeTrial: subscription.freeTrial,
        paused: subscription.paused,
      };

      const created = await createSubscription(db, newSubscription);
      if (subscription.iconBase64) {
        const iconPath = await writeIconFromBase64(subscription.iconBase64, created.id);
        await updateSubscription(db, created.id, { ...newSubscription, iconPath });
      }
    }

    for (const rate of backup.exchangeRates) {
      await setExchangeRate(db, rate.fromCurrency, rate.toCurrency, rate.rate);
    }
  });
}

export async function importBackup(db: SQLiteDatabase): Promise<void> {
  const pick = await File.pickFileAsync({ mimeTypes: ['application/json'] });
  if (pick.canceled || !pick.result) return;

  const text = await pick.result.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    Alert.alert('Import impossible', "Le fichier n'est pas un JSON valide.");
    return;
  }

  const result = validateBackup(parsed);
  if (!result.ok) {
    Alert.alert('Import impossible', result.error);
    return;
  }

  const { backup } = result;
  Alert.alert(
    'Importer cette sauvegarde ?',
    `${backup.subscriptions.length} abonnement(s), ${backup.categories.length} catégorie(s), ${backup.exchangeRates.length} taux de change.\n\nRemplacer efface les données actuelles ; fusionner les ajoute.`,
    [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Remplacer',
        style: 'destructive',
        onPress: () => void applyBackup(db, backup, 'replace'),
      },
      { text: 'Fusionner', onPress: () => void applyBackup(db, backup, 'merge') },
    ],
  );
}

export async function eraseAllData(db: SQLiteDatabase): Promise<void> {
  deleteAllIcons();
  await db.withTransactionAsync(async () => {
    await deleteAllSubscriptions(db);
    await deleteAllCategories(db);
    await deleteAllExchangeRates(db);
    await clearSettings(db);
  });
  await saveSettings(db, DEFAULT_SETTINGS);
  await seedDefaultCategories(db);
}
