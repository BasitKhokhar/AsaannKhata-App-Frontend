import { eq, and, gte, lte, inArray, sql } from 'drizzle-orm';
import { db } from '../client';
import { bills, billItems, products, expenses, customers, customerPayments } from '../schema';
import { isLowStock } from '../../utils/stock';

function startOfTodayIso() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function daysAgoIso(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

// Fetch line items in bounded groups instead of one query per bill. The join
// also obtains the current cost basis used by the existing profit estimate.
function loadBillItems(billRows) {
  const result = [];
  for (let offset = 0; offset < billRows.length; offset += 500) {
    const ids = billRows.slice(offset, offset + 500).map((bill) => bill.id);
    result.push(...db.select({
      item: billItems,
      purchasePrice: products.purchasePrice,
      packPurchasePrice: products.packPurchasePrice,
      packSize: products.packSize,
    })
      .from(billItems)
      .leftJoin(products, eq(products.id, billItems.productId))
      .where(inArray(billItems.billId, ids))
      .all());
  }
  return result;
}

function lineCost(item, { purchasePrice, packPurchasePrice, packSize }) {
  if (purchasePrice == null) return null;
  if (item.stockType === 'PACK') {
    const packCost = packPurchasePrice ?? purchasePrice * (packSize || 1);
    return (item.packQuantity || 0) * packCost + (item.looseQuantity || 0) * purchasePrice;
  }
  return purchasePrice * (item.stockType === 'AREA' ? item.totalArea || 0
    : item.stockType === 'LENGTH' ? item.lengthCm || 0
      : item.stockType === 'LIQUID' ? item.volumeMl || 0
      : item.stockType === 'WEIGHT' ? item.weightGrams || 0
        : item.quantity || 0);
}

// Sales Report screen. The caller supplies the same explicit range used by
// the shared date-filter sheet, so calendar presets and custom dates follow
// one local/offline code path.
function rangeConditions(column, range) {
  const conditions = [];
  if (range?.startDate) conditions.push(gte(column, new Date(range.startDate).toISOString()));
  if (range?.endDate) conditions.push(lte(column, new Date(range.endDate).toISOString()));
  return conditions;
}

function collectedBillAmount(bill) {
  // totalReceived includes the tendered amount, which may be greater than the
  // bill total when change is returned. Revenue must reflect money kept by the
  // shop, not the amount handed over at checkout.
  return Math.min(Math.max(0, Number(bill.totalAmount) || 0), Math.max(0, Number(bill.totalReceived) || 0));
}

function addTrendValue(trendByDate, dateValue, field, amount) {
  const dateKey = new Date(dateValue).toISOString().slice(0, 10);
  const day = trendByDate.get(dateKey) || { sales: 0, revenue: 0, expenses: 0, profit: 0 };
  day[field] += Number(amount) || 0;
  trendByDate.set(dateKey, day);
}

export function computeSalesReport(shopId, range) {
  const selectedRange = range || { startDate: daysAgoIso(7), endDate: new Date().toISOString() };

  const periodBills = db
    .select()
    .from(bills)
    .where(and(eq(bills.shopId, shopId), eq(bills.isDeleted, false), ...rangeConditions(bills.createdAt, selectedRange)))
    .all();

  // Sales are recorded when the bill is created and remain gross (before the
  // discount), while revenue is cash/card/wallet/credit collection activity.
  const totalSales = periodBills.reduce((sum, b) => sum + (Number(b.subtotal) || 0), 0);
  const initialRevenue = periodBills.reduce((sum, b) => sum + collectedBillAmount(b), 0);
  const laterPayments = db.select().from(customerPayments)
    .where(and(eq(customerPayments.shopId, shopId), ...rangeConditions(customerPayments.createdAt, selectedRange)))
    .all();
  const laterRevenue = laterPayments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const revenue = initialRevenue + laterRevenue;
  const productTotals = new Map();
  const trendByDate = new Map();
  const billDates = new Map(periodBills.map((bill) => [bill.id, new Date(bill.createdAt).toISOString().slice(0, 10)]));
  for (const bill of periodBills) {
    const dateKey = billDates.get(bill.id);
    const day = trendByDate.get(dateKey) || { sales: 0, revenue: 0, expenses: 0, profit: 0 };
    day.sales += Number(bill.subtotal) || 0;
    day.revenue += collectedBillAmount(bill);
    trendByDate.set(dateKey, day);
  }
  for (const payment of laterPayments) addTrendValue(trendByDate, payment.createdAt, 'revenue', payment.amount);
  let grossProfit = 0;

  for (const row of loadBillItems(periodBills)) {
    const { item } = row;
    productTotals.set(item.productName, (productTotals.get(item.productName) || 0) + item.total);
    const cost = lineCost(item, row);
    if (cost != null) {
      grossProfit += (item.total || 0) - cost;
    }
    const dateKey = billDates.get(item.billId);
    const day = trendByDate.get(dateKey) || { sales: 0, revenue: 0, expenses: 0, profit: 0 };
    if (cost != null) day.profit += (item.total || 0) - cost;
    trendByDate.set(dateKey, day);
  }
  for (const bill of periodBills) {
    const dateKey = new Date(bill.createdAt).toISOString().slice(0, 10);
    const day = trendByDate.get(dateKey) || { sales: 0, revenue: 0, expenses: 0, profit: 0 };
    day.profit -= bill.discount || 0;
    trendByDate.set(dateKey, day);
  }
  grossProfit -= periodBills.reduce((sum, bill) => sum + (bill.discount || 0), 0);

  const topProducts = [...productTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, total]) => ({ name, total }));

  const expenseRows = db.select().from(expenses).where(and(eq(expenses.shopId, shopId), eq(expenses.isDeleted, false), ...rangeConditions(expenses.occurredAt, selectedRange))).all();
  const expenseTotal = expenseRows.reduce((sum, expense) => sum + expense.amount, 0);
  for (const expense of expenseRows) {
    const dateKey = new Date(expense.occurredAt).toISOString().slice(0, 10);
    const day = trendByDate.get(dateKey) || { sales: 0, revenue: 0, expenses: 0, profit: 0 };
    day.expenses += expense.amount || 0;
    trendByDate.set(dateKey, day);
  }
  const dailyTrend = [...trendByDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, values]) => ({
      date,
      label: new Date(`${date}T00:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' }),
      sales: Math.max(0, values.sales),
      revenue: Math.max(0, values.revenue),
      expenses: Math.max(0, values.expenses),
      profit: values.profit,
    }));

  return { totalSales, revenue, expenseTotal, billCount: periodBills.length, grossProfit, netProfit: grossProfit - expenseTotal, topProducts, dailyTrend };
}

// The dashboard always uses local rows so unsynced sales are included. Its
// profit card is gross sales profit: sold-line revenue minus current product
// cost. Expenses remain separate and are subtracted only in Sales Reports.
export function computeLocalDashboardStats(shopId, range) {
  const selectedRange = range || { startDate: startOfTodayIso(), endDate: new Date().toISOString() };

  const todaysBills = db
    .select()
    .from(bills)
    .where(and(eq(bills.shopId, shopId), eq(bills.isDeleted, false), ...rangeConditions(bills.createdAt, selectedRange)))
    .all();

  const salesToday = todaysBills.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  let profitToday = 0;
  for (const row of loadBillItems(todaysBills)) {
    const cost = lineCost(row.item, row);
    if (cost == null) continue;
    profitToday += (row.item.total || 0) - cost;
  }
  profitToday -= todaysBills.reduce((sum, bill) => sum + (bill.discount || 0), 0);

  const allProducts = db.select().from(products).where(and(eq(products.shopId, shopId), eq(products.isDeleted, false))).all();
  const pendingDues = db
    .select({ total: sql`coalesce(sum(${customers.balance}), 0)` })
    .from(customers)
    .where(and(eq(customers.shopId, shopId), eq(customers.isDeleted, false)))
    .get()?.total || 0;
  const totalInventoryValue = allProducts.reduce((sum, p) => {
    switch (p.stockType) {
      case 'PACK':
        return sum + p.stockPacks * (p.packSalePrice ?? p.salePrice * (p.packSize || 1)) + p.stockLooseUnits * p.salePrice;
      case 'AREA':
        return sum + p.stockAreaCm2 * p.salePrice;
      case 'LENGTH':
        return sum + p.stockLengthCm * p.salePrice;
      case 'LIQUID':
        return sum + p.stockVolumeMl * p.salePrice;
      case 'WEIGHT':
        return sum + p.stockWeightGrams * p.salePrice;
      default:
        return sum + p.stockQuantity * p.salePrice;
    }
  }, 0);

  const revenueAnalytics = [];
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (let i = 6; i >= 0; i--) {
    const start = daysAgoIso(i);
    const end = i === 0 ? new Date().toISOString() : daysAgoIso(i - 1);
    const dayBills = db
      .select({ total: sql`coalesce(sum(${bills.totalAmount}), 0)` })
      .from(bills)
      .where(and(eq(bills.shopId, shopId), eq(bills.isDeleted, false), gte(bills.createdAt, start), sql`${bills.createdAt} < ${end}`))
      .get();
    const label = dayLabels[new Date(start).getDay()];
    revenueAnalytics.push({ label, value: dayBills?.total || 0 });
  }

  const lowStockAlerts = allProducts
    .filter(isLowStock)
    .sort((a, b) => lowStockRatio(a) - lowStockRatio(b))
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      stockType: p.stockType,
      stockQuantity: p.stockQuantity,
      stockAreaCm2: p.stockAreaCm2,
      stockLengthCm: p.stockLengthCm,
      stockPacks: p.stockPacks,
      stockLooseUnits: p.stockLooseUnits,
      packSize: p.packSize,
      stockVolumeMl: p.stockVolumeMl,
      stockWeightGrams: p.stockWeightGrams,
      lowStockThreshold: p.lowStockThreshold,
    }));

  const recentInvoices = db
    .select()
    .from(bills)
    .where(and(eq(bills.shopId, shopId), eq(bills.isDeleted, false), ...rangeConditions(bills.createdAt, selectedRange)))
    .orderBy(sql`${bills.createdAt} desc`)
    .limit(5)
    .all()
    .map((b) => ({ id: b.id, serverId: b.serverId, customer: b.customerName, amount: b.totalAmount, date: b.createdAt, status: b.status }));

  return {
    summary: {
      totalSales: salesToday,
      totalRevenue: salesToday,
      profitToday,
      orderCount: todaysBills.length,
      totalInventoryValue,
      pendingDues,
      totalProducts: allProducts.length,
      lowStockCount: allProducts.filter(isLowStock).length,
    },
    revenueAnalytics,
    lowStockAlerts,
    recentInvoices,
    isLocalEstimate: true,
  };
}

function lowStockRatio(product) {
  const stock = product.stockType === 'AREA' ? product.stockAreaCm2
    : product.stockType === 'LENGTH' ? product.stockLengthCm
      : product.stockType === 'PACK' ? (product.stockPacks || 0) * (product.packSize || 1) + (product.stockLooseUnits || 0)
        : product.stockType === 'LIQUID' ? product.stockVolumeMl
          : product.stockType === 'WEIGHT' ? product.stockWeightGrams
            : product.stockQuantity;
  const threshold = Number(product.lowStockThreshold) || 0;
  return threshold > 0 ? (Number(stock) || 0) / threshold : (Number(stock) || 0) === 0 ? -1 : Infinity;
}
