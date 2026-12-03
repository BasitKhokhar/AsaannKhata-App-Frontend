import { eq } from 'drizzle-orm';
import { db } from '../client';
import { shops } from '../schema';

function upsertMany(shopRows) {
  const timestamp = new Date().toISOString();
  for (const s of shopRows) {
    const id = String(s.id);
    const existing = db.select().from(shops).where(eq(shops.id, id)).get();
    const row = {
      id,
      adminId: s.adminId,
      shopTypeId: s.shopTypeId,
      shopTypeCode: s.shopType?.code || null,
      name: s.name,
      address: s.address || null,
      phone: s.phone || null,
      logoRemoteUrl: s.logo || null,
      logoLocalUri: existing?.logoRemoteUrl === (s.logo || null) ? existing?.logoLocalUri : null,
      syncStatus: existing?.syncStatus === 'pending' || existing?.syncStatus === 'conflict' ? existing.syncStatus : 'synced',
      updatedAt: s.updatedAt || timestamp,
      createdAt: s.createdAt || timestamp,
    };
    if (existing && (existing.syncStatus === 'pending' || existing.syncStatus === 'conflict')) continue;
    if (existing) {
      db.update(shops).set(row).where(eq(shops.id, id)).run();
    } else {
      db.insert(shops).values(row).run();
    }
  }
}

function update(id, fields) {
  const current = getById(id);
  if (!current) throw new Error('Shop not found');
  const timestamp = new Date().toISOString();
  db.update(shops)
    .set({ ...fields, updatedAt: timestamp, syncStatus: 'pending' })
    .where(eq(shops.id, String(id)))
    .run();
  return getById(id);
}

function listPending(adminId) {
  return db.select().from(shops).where(eq(shops.adminId, adminId)).all()
    .filter((shop) => shop.syncStatus === 'pending');
}

function setLogoRemoteUrl(id, expectedLocalUri, logoRemoteUrl) {
  const current = getById(id);
  if (!current || current.logoLocalUri !== expectedLocalUri) return false;
  db.update(shops).set({ logoRemoteUrl }).where(eq(shops.id, String(id))).run();
  return true;
}

function markSynced(id, expectedUpdatedAt) {
  const current = getById(id);
  if (!current || current.updatedAt !== expectedUpdatedAt) return false;
  db.update(shops).set({ syncStatus: 'synced' }).where(eq(shops.id, String(id))).run();
  return true;
}

function markConflict(id, expectedUpdatedAt) {
  const current = getById(id);
  if (!current || current.updatedAt !== expectedUpdatedAt) return false;
  db.update(shops).set({ syncStatus: 'conflict' }).where(eq(shops.id, String(id))).run();
  return true;
}

function listAll(adminId) {
  if (!adminId) return [];
  return db.select().from(shops).where(eq(shops.adminId, adminId)).all();
}

function getById(id) {
  return db.select().from(shops).where(eq(shops.id, String(id))).get();
}

export const shopRepository = { upsertMany, listAll, getById, update, listPending, setLogoRemoteUrl, markSynced, markConflict };
