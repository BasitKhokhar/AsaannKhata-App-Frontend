import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

// One connection for the whole app's lifetime — expo-sqlite is JSI-based and
// synchronous-capable, safe to share across the repository layer.
export const expoDb = openDatabaseSync('asaankhata.db', { enableChangeListener: true });

// Recover installs that reached the migration watermark before the staff
// tables were bundled. This is idempotent and runs before any staff query.
expoDb.execSync(`
  CREATE TABLE IF NOT EXISTS staff (id TEXT PRIMARY KEY NOT NULL, shop_id TEXT NOT NULL, name TEXT NOT NULL, phone TEXT, cnic TEXT, salary_type TEXT DEFAULT 'MONTHLY' NOT NULL, salary_amount REAL DEFAULT 0 NOT NULL, working_hours REAL DEFAULT 8 NOT NULL, joining_date TEXT NOT NULL, is_deleted INTEGER DEFAULT false NOT NULL, deleted_at TEXT, sync_status TEXT DEFAULT 'pending' NOT NULL, updated_at TEXT NOT NULL, created_at TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS staff_shop_idx ON staff (shop_id);
  CREATE INDEX IF NOT EXISTS staff_shop_pending_idx ON staff (shop_id, sync_status);
  CREATE TABLE IF NOT EXISTS staff_attendance (id TEXT PRIMARY KEY NOT NULL, shop_id TEXT NOT NULL, staff_id TEXT NOT NULL, attendance_date TEXT NOT NULL, status TEXT DEFAULT 'PRESENT' NOT NULL, overtime_minutes INTEGER DEFAULT 0 NOT NULL, late_fine REAL DEFAULT 0 NOT NULL, note TEXT, sync_status TEXT DEFAULT 'pending' NOT NULL, created_at TEXT NOT NULL);
  CREATE UNIQUE INDEX IF NOT EXISTS staff_attendance_unique ON staff_attendance (shop_id, staff_id, attendance_date);
  CREATE INDEX IF NOT EXISTS staff_attendance_month_idx ON staff_attendance (shop_id, attendance_date);
  CREATE TABLE IF NOT EXISTS staff_payments (id TEXT PRIMARY KEY NOT NULL, shop_id TEXT NOT NULL, staff_id TEXT NOT NULL, amount REAL NOT NULL, payment_date TEXT NOT NULL, month_key TEXT NOT NULL, note TEXT, sync_status TEXT DEFAULT 'pending' NOT NULL, created_at TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS staff_payments_shop_month_idx ON staff_payments (shop_id, month_key);
  CREATE TABLE IF NOT EXISTS staff_expenses (id TEXT PRIMARY KEY NOT NULL, shop_id TEXT NOT NULL, staff_id TEXT NOT NULL, amount REAL NOT NULL, description TEXT NOT NULL, expense_type TEXT DEFAULT 'REIMBURSEMENT' NOT NULL, expense_date TEXT NOT NULL, month_key TEXT NOT NULL, sync_status TEXT DEFAULT 'pending' NOT NULL, created_at TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS staff_expenses_shop_month_idx ON staff_expenses (shop_id, month_key);
  CREATE INDEX IF NOT EXISTS staff_expenses_staff_idx ON staff_expenses (staff_id);
`);
const staffColumns = new Set(expoDb.getAllSync('PRAGMA table_info(staff)').map((column) => column.name));
if (!staffColumns.has('weekly_off_days')) expoDb.execSync("ALTER TABLE staff ADD COLUMN weekly_off_days TEXT NOT NULL DEFAULT '[]'");
if (!staffColumns.has('overtime_multiplier')) expoDb.execSync("ALTER TABLE staff ADD COLUMN overtime_multiplier REAL NOT NULL DEFAULT 1");

export const db = drizzle(expoDb, { schema });
