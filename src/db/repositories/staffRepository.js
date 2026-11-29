import { and, desc, eq } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { db } from '../client';
import { staff, staffAttendance, staffExpenses, staffPayments } from '../schema';

const now = () => new Date().toISOString();
const id = () => randomUUID();

export const staffRepository = {
  list(shopId) { return db.select().from(staff).where(and(eq(staff.shopId, String(shopId)), eq(staff.isDeleted, false))).orderBy(staff.name).all(); },
  create(data) { const timestamp = now(); const row = { ...data, id: id(), salaryAmount: Number(data.salaryAmount), workingHours: Number(data.workingHours || 8), weeklyOffDays: JSON.stringify(data.weeklyOffDays || []), overtimeMultiplier: Number(data.overtimeMultiplier || 1), syncStatus: 'pending', createdAt: timestamp, updatedAt: timestamp, isDeleted: false }; db.insert(staff).values(row).run(); return row; },
  update(staffId, data) { db.update(staff).set({ ...data, salaryAmount: Number(data.salaryAmount), workingHours: Number(data.workingHours || 8), weeklyOffDays: JSON.stringify(data.weeklyOffDays || []), overtimeMultiplier: Number(data.overtimeMultiplier || 1), updatedAt: now(), syncStatus: 'pending' }).where(eq(staff.id, staffId)).run(); return db.select().from(staff).where(eq(staff.id, staffId)).get(); },
  remove(staffId) { db.update(staff).set({ isDeleted: true, deletedAt: now(), updatedAt: now(), syncStatus: 'pending' }).where(eq(staff.id, staffId)).run(); },
  attendanceForMonth(shopId, monthKey) { return db.select().from(staffAttendance).where(eq(staffAttendance.shopId, String(shopId))).all().filter((row) => row.attendanceDate.startsWith(monthKey)); },
  setAttendance({ shopId, staffId, attendanceDate, status, overtimeMinutes = 0, lateFine = 0, note = null }) { const existing = db.select().from(staffAttendance).where(and(eq(staffAttendance.shopId, String(shopId)), eq(staffAttendance.staffId, staffId), eq(staffAttendance.attendanceDate, attendanceDate))).get(); if (existing) { db.update(staffAttendance).set({ status, overtimeMinutes, lateFine, note, syncStatus: 'pending' }).where(eq(staffAttendance.id, existing.id)).run(); return { ...existing, status, overtimeMinutes, lateFine, note }; } const row = { id: id(), shopId: String(shopId), staffId, attendanceDate, status, overtimeMinutes, lateFine, note, syncStatus: 'pending', createdAt: now() }; db.insert(staffAttendance).values(row).run(); return row; },
  paymentsForMonth(shopId, monthKey) { return db.select().from(staffPayments).where(and(eq(staffPayments.shopId, String(shopId)), eq(staffPayments.monthKey, monthKey))).orderBy(desc(staffPayments.paymentDate)).all(); },
  addPayment(data) { const row = { ...data, id: id(), amount: Number(data.amount), syncStatus: 'pending', createdAt: now() }; db.insert(staffPayments).values(row).run(); return row; },
  expensesForMonth(shopId, monthKey) { return db.select().from(staffExpenses).where(and(eq(staffExpenses.shopId, String(shopId)), eq(staffExpenses.monthKey, monthKey))).orderBy(desc(staffExpenses.expenseDate)).all(); },
  addExpense(data) { const row = { ...data, id: id(), shopId: String(data.shopId), amount: Number(data.amount), syncStatus: 'pending', createdAt: now() }; db.insert(staffExpenses).values(row).run(); return row; },
};
