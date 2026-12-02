// Icon persistence: icons are stored in the app document directory under
// `icons/<subscription-id>.png`; the DB stores only the relative path.

import { Directory, File, Paths } from 'expo-file-system';

/** Resolves a stored relative icon path to a full file URI (or null). */
export function iconSource(iconPath: string | null): string | null {
  if (!iconPath) return null;
  return new File(Paths.document, ...iconPath.split('/')).uri;
}

/** Copies a processed (resized) icon into the document directory. */
export async function saveIconToDocuments(
  sourceUri: string,
  subscriptionId: number,
): Promise<string> {
  const iconsDir = new Directory(Paths.document, 'icons');
  iconsDir.create({ intermediates: true, idempotent: true });

  const destination = new File(iconsDir, `${subscriptionId}.png`);
  await new File(sourceUri).copy(destination, { overwrite: true });
  return `icons/${subscriptionId}.png`;
}

/** Deletes an icon file, ignoring a missing or already-deleted file. */
export function deleteIcon(iconPath: string | null): void {
  if (!iconPath) return;
  try {
    const file = new File(Paths.document, ...iconPath.split('/'));
    if (file.exists) file.delete();
  } catch {
    // Ignore: a missing file is not an error.
  }
}

/** Deletes the whole icons directory (used on erase/replace). */
export function deleteAllIcons(): void {
  try {
    const dir = new Directory(Paths.document, 'icons');
    if (dir.exists) dir.delete();
  } catch {
    // Ignore.
  }
}
