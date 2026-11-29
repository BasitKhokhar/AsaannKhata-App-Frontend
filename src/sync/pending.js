import { categoryRepository } from '../db/repositories/categoryRepository';
import { productRepository } from '../db/repositories/productRepository';
import { customerRepository } from '../db/repositories/customerRepository';
import { billRepository } from '../db/repositories/billRepository';
import { stockRepository } from '../db/repositories/stockRepository';
import { customerPaymentRepository } from '../db/repositories/customerPaymentRepository';
import { expenseRepository } from '../db/repositories/expenseRepository';
import { receiptProfileRepository } from '../db/repositories/receiptProfileRepository';
import { coinUsageLogRepository } from '../db/repositories/coinUsageLogRepository';

const syncRepositories = [
  categoryRepository,
  productRepository,
  stockRepository,
  customerRepository,
  billRepository,
  customerPaymentRepository,
  expenseRepository,
];

export function countPendingSyncRows(shopIds) {
  const ids = (Array.isArray(shopIds) ? shopIds : [shopIds]).filter(Boolean);
  const shopRows = ids.reduce(
    (shopTotal, shopId) => shopTotal + syncRepositories.reduce(
      (total, repository) => total + repository.listPending(String(shopId)).length,
      0
    ),
    0
  );

  // Receipt profiles use optimistic versioning rather than the generic
  // repository, so include them in the same number shown before a manual
  // sync. Coin usage is account-scoped and must not be counted once per shop.
  const profileRows = ids.reduce(
    (total, shopId) => total + (receiptProfileRepository.get(String(shopId))?.syncStatus === 'pending' ? 1 : 0),
    0
  );
  const coinRows = coinUsageLogRepository.listPending().length;
  return shopRows + profileRows + coinRows;
}
