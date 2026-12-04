import { asc, eq } from 'drizzle-orm';
import { db } from '../client';
import { stockModeTutorialImages } from '../schema';

const VALID_STOCK_TYPES = new Set(['QUANTITY', 'AREA', 'LENGTH', 'PACK', 'LIQUID', 'WEIGHT']);
const DEFAULT_ORDER = { QUANTITY: 0, AREA: 1, LENGTH: 2, PACK: 3, LIQUID: 4, WEIGHT: 5 };

function get(stockType) {
  if (!VALID_STOCK_TYPES.has(stockType)) return null;
  return db.select().from(stockModeTutorialImages)
    .where(eq(stockModeTutorialImages.stockType, stockType)).get() || null;
}

function list() {
  return db.select().from(stockModeTutorialImages).orderBy(asc(stockModeTutorialImages.sortOrder)).all();
}

// Keep the CDN URL, downloaded local file URI and server revision together;
// the image bytes live in app document storage instead of a SQLite BLOB.
function save({ stockType, remoteUrl = null, localUri = null, sortOrder = DEFAULT_ORDER[stockType], remoteUpdatedAt = null }) {
  if (!VALID_STOCK_TYPES.has(stockType)) throw new Error('Invalid stock type');
  const values = { stockType, remoteUrl, localUri, sortOrder, remoteUpdatedAt, updatedAt: new Date().toISOString() };
  db.insert(stockModeTutorialImages).values(values).onConflictDoUpdate({
    target: stockModeTutorialImages.stockType,
    set: { remoteUrl, localUri, sortOrder, remoteUpdatedAt, updatedAt: values.updatedAt },
  }).run();
  return get(stockType);
}

export const stockModeTutorialImageRepository = { get, list, save };
