import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';

export const MAX_SHOP_LOGO_BYTES = 50 * 1024;

const logoDirectory = new Directory(Paths.document, 'shop-logos');
const MAX_DIMENSIONS = [512, 384, 256, 192, 128];
const JPEG_QUALITIES = [0.72, 0.55, 0.4, 0.28];

function ensureDirectory() {
  if (!logoDirectory.exists) logoDirectory.create({ idempotent: true, intermediates: true });
}

export async function compressShopLogo(sourceUri) {
  const original = await ImageManipulator.manipulate(sourceUri).renderAsync();
  if (!original.width || !original.height) throw new Error('Invalid shop logo dimensions');

  for (const maxDimension of MAX_DIMENSIONS) {
    const scale = Math.min(1, maxDimension / Math.max(original.width, original.height));
    const width = Math.max(1, Math.round(original.width * scale));
    const height = Math.max(1, Math.round(original.height * scale));
    const rendered = await ImageManipulator.manipulate(sourceUri)
      .resize({ width, height })
      .renderAsync();

    for (const quality of JPEG_QUALITIES) {
      const result = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: quality });
      const file = new File(result.uri);
      if (file.exists && file.size > 0 && file.size <= MAX_SHOP_LOGO_BYTES) return file.uri;
      if (file.exists) file.delete();
    }
  }

  throw new Error('SHOP_LOGO_EXCEEDS_SIZE_LIMIT');
}

export async function persistShopLogo(sourceUri) {
  ensureDirectory();
  const source = new File(sourceUri);
  if (!source.exists || !source.size || source.size > MAX_SHOP_LOGO_BYTES) {
    throw new Error('SHOP_LOGO_EXCEEDS_SIZE_LIMIT');
  }
  const destination = new File(logoDirectory, `${randomUUID()}.jpg`);
  await source.copy(destination);
  if (!source.uri.startsWith(`${logoDirectory.uri.replace(/\/$/, '')}/`)) source.delete();
  return destination.uri;
}

export function deleteShopLogo(uri) {
  if (!uri) return;
  const prefix = `${logoDirectory.uri.replace(/\/$/, '')}/`;
  if (!uri.startsWith(prefix)) return;
  const file = new File(uri);
  if (file.exists) file.delete();
}
