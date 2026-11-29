import { useQuery, useQueryClient } from '@tanstack/react-query';
import { staffRepository } from '../db/repositories/staffRepository';
import { useShopStore } from '../store/shopStore';

export function useStaff(monthKey) {
  const shopId = useShopStore((s) => s.activeShopId);
  return useQuery({ queryKey: ['staff', shopId, monthKey], queryFn: () => ({ staff: staffRepository.list(shopId), attendance: staffRepository.attendanceForMonth(shopId, monthKey), payments: staffRepository.paymentsForMonth(shopId, monthKey), expenses: staffRepository.expensesForMonth(shopId, monthKey) }), enabled: !!shopId });
}

export function useStaffActions(monthKey) {
  const shopId = useShopStore((s) => s.activeShopId); const client = useQueryClient();
  const refresh = () => {
    client.invalidateQueries({ queryKey: ['staff', shopId] });
    // The staff book is local-first. Update every mounted month view from
    // SQLite immediately, instead of waiting for React Query's refetch tick.
    client.getQueriesData({ queryKey: ['staff', shopId] }).forEach(([queryKey]) => {
      const month = queryKey[2];
      client.setQueryData(queryKey, { staff: staffRepository.list(shopId), attendance: staffRepository.attendanceForMonth(shopId, month), payments: staffRepository.paymentsForMonth(shopId, month), expenses: staffRepository.expensesForMonth(shopId, month) });
    });
  };
  return { create: (data) => { const result = staffRepository.create({ ...data, shopId }); refresh(); return result; }, update: (staffId, data) => { const result = staffRepository.update(staffId, data); refresh(); return result; }, remove: (staffId) => { staffRepository.remove(staffId); refresh(); }, mark: (data) => { const result = staffRepository.setAttendance({ ...data, shopId }); refresh(); return result; }, pay: (data) => { const result = staffRepository.addPayment({ ...data, shopId, monthKey }); refresh(); return result; }, addExpense: (data) => { const result = staffRepository.addExpense({ ...data, shopId, monthKey }); refresh(); return result; } };
}
