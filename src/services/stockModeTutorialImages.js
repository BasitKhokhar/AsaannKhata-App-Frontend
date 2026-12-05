import { Directory, File, Paths } from 'expo-file-system';
import { fetch } from 'expo/fetch';
import { apiClient } from './apiClient';
import { queryClient } from './queryClient';
import { stockModeTutorialImageRepository } from '../db/repositories/stockModeTutorialImageRepository';

const VALID_STOCK_TYPES = new Set(['QUANTITY', 'AREA', 'LENGTH', 'PACK', 'LIQUID', 'WEIGHT']);
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const tutorialImageDirectory = new Directory(Paths.document, 'stock-mode-tutorial-images');
const SYNC_INTERVAL_MS = 15 * 60 * 1000;
let syncPromise = null;
let lastSuccessfulSyncAt = 0;

function ensureDirectory() {
  if (!tutorialImageDirectory.exists) tutorialImageDirectory.create({ idempotent: true, intermediates: true });
}

function safeName(stockType, revision) {
  let hash = 2166136261;
  const input = `${stockType}:${revision}`;
  for (let index = 0; index < input.length; index += 1) hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
  return `${stockType.toLowerCase()}-${(hash >>> 0).toString(16)}`;
}

function removeCachedFile(uri) {
  if (!uri) return;
  const prefix = `${tutorialImageDirectory.uri.replace(/\/$/, '')}/`;
  if (!uri.startsWith(prefix)) return;
  const file = new File(uri);
  if (file.exists) file.delete();
}

async function downloadAndStore(entry, previous) {
  const candidateUrl = entry.imageUrl ?? entry.url ?? entry.image;
  const remoteUrl = typeof candidateUrl === 'string' ? candidateUrl.trim() : '';
  if (!/^https:\/\//i.test(remoteUrl)) throw new Error('Tutorial image has no valid HTTPS URL');

  const remoteUpdatedAt = entry.updatedAt ? new Date(entry.updatedAt).toISOString() : remoteUrl;
  const previousFile = previous?.localUri ? new File(previous.localUri) : null;
  if (previous?.remoteUrl === remoteUrl && previous.remoteUpdatedAt === remoteUpdatedAt && previousFile?.exists && previousFile.size > 0) return;

  ensureDirectory();
  const response = await fetch(remoteUrl);
  if (!response.ok) throw new Error(`Tutorial image request failed (${response.status})`);
  const contentType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };
  const urlExtension = remoteUrl.split(/[?#]/)[0].match(/\.(jpe?g|png|webp|gif|avif)$/i)?.[1]?.toLowerCase();
  const extension = extensions[contentType] || (['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(urlExtension) ? (urlExtension === 'jpeg' ? 'jpg' : urlExtension) : null);
  if (!extension || (contentType && contentType.startsWith('text/'))) throw new Error('Tutorial image URL did not return a supported image');
  const contentLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES) throw new Error('Tutorial image exceeds the 12 MB limit');
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) throw new Error('Tutorial image exceeds the 12 MB limit');

  const destination = new File(tutorialImageDirectory, `${safeName(entry.stockType, `${remoteUrl}:${remoteUpdatedAt}`)}.${extension}`);
  destination.write(bytes);
  if (!destination.exists || destination.size <= 0) throw new Error('Could not persist stock mode tutorial image');
  stockModeTutorialImageRepository.save({
    stockType: entry.stockType,
    remoteUrl,
    localUri: destination.uri,
    sortOrder: Number.isInteger(entry.sortOrder) ? entry.sortOrder : undefined,
    remoteUpdatedAt,
  });
  if (previous?.localUri !== destination.uri) removeCachedFile(previous?.localUri);
}

async function syncStockModeTutorialImagesOnce() {
  const { data } = await apiClient.get('/tutorial-images/stock-modes');
  if (!Array.isArray(data?.images)) throw new Error('Invalid stock mode tutorial image response');
  let hadDownloadFailure = false;

  for (const entry of data.images) {
    if (!entry || !VALID_STOCK_TYPES.has(entry.stockType)) continue;
    const previous = stockModeTutorialImageRepository.get(entry.stockType);
    if (entry.isActive === false) {
      stockModeTutorialImageRepository.save({
        stockType: entry.stockType,
        remoteUrl: null,
        localUri: null,
        sortOrder: Number.isInteger(entry.sortOrder) ? entry.sortOrder : undefined,
        remoteUpdatedAt: entry.updatedAt ? new Date(entry.updatedAt).toISOString() : null,
      });
      removeCachedFile(previous?.localUri);
      continue;
    }
    try {
      await downloadAndStore(entry, previous);
    } catch (error) {
      hadDownloadFailure = true;
      if (__DEV__) console.warn(`[stock-mode-tutorial-images] ${entry.stockType} failed:`, error?.message);
    }
  }

  await queryClient.invalidateQueries({ queryKey: ['stockModeTutorialImage'] });
  if (!hadDownloadFailure) lastSuccessfulSyncAt = Date.now();
  return stockModeTutorialImageRepository.list();
}

export function syncStockModeTutorialImages() {
  if (Date.now() - lastSuccessfulSyncAt < SYNC_INTERVAL_MS) {
    return Promise.resolve(stockModeTutorialImageRepository.list());
  }
  if (!syncPromise) {
    syncPromise = syncStockModeTutorialImagesOnce().finally(() => { syncPromise = null; });
  }
  return syncPromise;
}
