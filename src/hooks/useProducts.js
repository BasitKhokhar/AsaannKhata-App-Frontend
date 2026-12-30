import { useMemo } from 'react';
import { useQuery, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { productRepository } from '../db/repositories/productRepository';
import { stockRepository } from '../db/repositories/stockRepository';
import { expoDb } from '../db/client';
import { useShopStore } from '../store/shopStore';
import { useDebouncedValue } from './useDebouncedValue';
import { convertToCm, calculateAreaCm2, getAreaConversionFactor, getLengthConversionFactor, convertToMl, getVolumeConversionFactor, convertToGrams, getWeightConversionFactor } from '../utils/unitConverter';
import { normalizePackStock, splitPackUnits, totalPackUnits } from '../utils/packStock';

// Mirrors Backend/controllers/productsController.js's createProduct exactly —
// raw human-entered values (sheetWidth/sheetHeight/quantity/unit) come in,
// cm-normalized fields go into local SQLite, so a later sync push sends the
// same shape the backend would have produced from this same form.
export function normalizeProductFields(raw) {
  const stockType = raw.stockType;
  const purchasePrice = parseFloat(raw.purchasePrice) || 0;
  const salePrice = parseFloat(raw.salePrice) || 0;
  const threshold = raw.lowStockThreshold == null ? null : Number(raw.lowStockThreshold);
  const thresholdFactor = stockType === 'AREA' ? getAreaConversionFactor(raw.unit)
    : stockType === 'LENGTH' ? getLengthConversionFactor(raw.unit)
      : stockType === 'LIQUID' ? getVolumeConversionFactor(raw.unit)
        : stockType === 'WEIGHT' ? getWeightConversionFactor(raw.unit) : 1;
  const data = {
    name: raw.name.trim(),
    barcode: raw.barcode,
    looseBarcode: raw.looseBarcode,
    categoryId: raw.categoryId || null,
    imageLocalUri: raw.imageLocalUri || null,
    imageRemoteUrl: raw.imageRemoteUrl || null,
    stockType,
    purchasePrice,
    salePrice,
    lowStockThreshold: threshold == null ? null : threshold * thresholdFactor,
  };

  if (stockType === 'AREA') {
    const areaCm2 = calculateAreaCm2(parseFloat(raw.sheetWidth), parseFloat(raw.sheetHeight), raw.unit);
    const areaFactor = getAreaConversionFactor(raw.unit);
    const quantity = parseFloat(raw.quantity) || 0;
    data.sheetWidthCm = convertToCm(parseFloat(raw.sheetWidth), raw.unit);
    data.sheetHeightCm = convertToCm(parseFloat(raw.sheetHeight), raw.unit);
    data.sheetAreaCm2 = areaCm2;
    data.stockAreaCm2 = areaCm2 * quantity;
    if (areaFactor > 1) {
      data.purchasePrice = purchasePrice / areaFactor;
      data.salePrice = salePrice / areaFactor;
    }
  } else if (stockType === 'LENGTH') {
    const lengthFactor = getLengthConversionFactor(raw.unit);
    data.stockLengthCm = convertToCm(parseFloat(raw.quantity) || 0, raw.unit);
    if (lengthFactor > 1) {
      data.purchasePrice = purchasePrice / lengthFactor;
      data.salePrice = salePrice / lengthFactor;
    }
  } else if (stockType === 'PACK') {
    data.packSize = parseInt(raw.packSize, 10) || null;
    Object.assign(data, normalizePackStock(raw.stockPacks, raw.stockLooseUnits, data.packSize));
    data.packPurchasePrice = raw.packPurchasePrice ? parseFloat(raw.packPurchasePrice) : null;
    data.packSalePrice = raw.packSalePrice ? parseFloat(raw.packSalePrice) : null;
  } else if (stockType === 'LIQUID') {
    const volumeFactor = getVolumeConversionFactor(raw.unit);
    data.stockVolumeMl = convertToMl(parseFloat(raw.quantity) || 0, raw.unit);
    if (volumeFactor > 1) {
      data.purchasePrice = purchasePrice / volumeFactor;
      data.salePrice = salePrice / volumeFactor;
    }
  } else if (stockType === 'WEIGHT') {
    const weightFactor = getWeightConversionFactor(raw.unit);
    data.stockWeightGrams = convertToGrams(parseFloat(raw.quantity) || 0, raw.unit);
    if (weightFactor > 1) {
      data.purchasePrice = purchasePrice / weightFactor;
      data.salePrice = salePrice / weightFactor;
    }
  } else {
    data.stockQuantity = parseFloat(raw.quantity) || 0;
  }

  return data;
}

export function useProducts({ search, categoryId } = {}) {
  const activeShopId = useShopStore((s) => s.activeShopId);
  const debouncedSearch = useDebouncedValue(search || '');
  const query = useQuery({
    queryKey: ['products', activeShopId],
    queryFn: () => productRepository.listByShop(activeShopId),
    enabled: !!activeShopId,
  });

  const filtered = useMemo(() => {
    let rows = query.data || [];
    if (categoryId) rows = rows.filter((p) => p.categoryId === categoryId);
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      rows = rows.filter((p) => p.name.toLowerCase().includes(q));
    }
    return rows;
  }, [query.data, debouncedSearch, categoryId]);

  return { ...query, data: filtered, searching: (search || '') !== debouncedSearch };
}

export function useProduct(productId) {
  const activeShopId = useShopStore((s) => s.activeShopId);
  return useQuery({
    queryKey: ['product', activeShopId, productId],
    queryFn: () => {
      const product = productRepository.getById(productId);
      return product?.shopId === activeShopId && !product.isDeleted ? product : null;
    },
    enabled: !!productId && !!activeShopId,
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  const activeShopId = useShopStore((s) => s.activeShopId);

  return {
    mutate: (rawFields, options) => {
      try {
        const normalized = normalizeProductFields(rawFields);
        let product;
        expoDb.withTransactionSync(() => {
          product = productRepository.create({ ...normalized, shopId: activeShopId });
          const initialQty = initialStockQuantityFor(product);
          if (initialQty > 0) {
            stockRepository.create({
              shopId: activeShopId,
              productId: product.id,
              type: 'IN',
              quantity: initialQty,
              price: normalized.purchasePrice,
              description: 'Initial stock',
            });
          }
        });

        queryClient.invalidateQueries({ queryKey: ['products', activeShopId] });
        queryClient.invalidateQueries({ queryKey: ['dashboardStats', activeShopId] });
        options?.onSuccess?.(product);
      } catch (err) {
        options?.onError?.(err);
      }
    },
  };
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  const activeShopId = useShopStore((s) => s.activeShopId);
  return {
    mutate: (id, fields, options) => {
      try {
        const existing = productRepository.getById(id);
        if (!existing || existing.shopId !== activeShopId || existing.isDeleted) throw new Error('Product not found in the active shop');
        const product = productRepository.update(id, fields);
        queryClient.invalidateQueries({ queryKey: ['products', activeShopId] });
        queryClient.invalidateQueries({ queryKey: ['dashboardStats', activeShopId] });
        queryClient.invalidateQueries({ queryKey: ['product', activeShopId, id] });
        options?.onSuccess?.(product);
      } catch (err) {
        options?.onError?.(err);
      }
    },
  };
}

export function useAdjustStock() {
  const queryClient = useQueryClient();
  const activeShopId = useShopStore((s) => s.activeShopId);

  return {
    mutate: ({ productId, type, quantity, price, description }, options) => {
      try {
        const product = productRepository.getById(productId);
        const signedQty = type === 'OUT' ? -Math.abs(quantity) : Math.abs(quantity);

        expoDb.withTransactionSync(() => {
          if (type === 'PACK_BREAK') {
            if (quantity > (product.stockPacks || 0)) throw new Error('Insufficient packs in stock');
            productRepository.adjustStock(productId, {
              stockPacks: Math.max(0, (product.stockPacks || 0) - quantity),
              stockLooseUnits: (product.stockLooseUnits || 0) + quantity * (product.packSize || 1),
            });
          } else {
            if (product.stockType === 'PACK' && type === 'OUT' && quantity > (product.stockPacks || 0)) {
              throw new Error('Insufficient packs in stock');
            }
            const patch = patchForStockType(product, signedQty);
            productRepository.adjustStock(productId, patch);
          }
          stockRepository.create({ shopId: activeShopId, productId, type, quantity, price, description });
        });

        queryClient.invalidateQueries({ queryKey: ['products', activeShopId] });
        queryClient.invalidateQueries({ queryKey: ['dashboardStats', activeShopId] });
        queryClient.invalidateQueries({ queryKey: ['product', activeShopId, productId] });
        options?.onSuccess?.();
      } catch (err) {
        options?.onError?.(err);
      }
    },
  };
}

function initialStockQuantityFor(product) {
  switch (product.stockType) {
    case 'AREA':
      return product.stockAreaCm2 || 0;
    case 'LENGTH':
      return product.stockLengthCm || 0;
    case 'PACK':
      return totalPackUnits(product);
    case 'LIQUID':
      return product.stockVolumeMl || 0;
    case 'WEIGHT':
      return product.stockWeightGrams || 0;
    default:
      return product.stockQuantity || 0;
  }
}

function patchForStockType(product, signedQty) {
  switch (product.stockType) {
    case 'AREA':
      return { stockAreaCm2: Math.max(0, (product.stockAreaCm2 || 0) + signedQty) };
    case 'LENGTH':
      return { stockLengthCm: Math.max(0, (product.stockLengthCm || 0) + signedQty) };
    case 'PACK':
      return splitPackUnits(totalPackUnits(product) + signedQty * Math.max(1, Number(product.packSize) || 1), product.packSize);
    case 'LIQUID':
      return { stockVolumeMl: Math.max(0, (product.stockVolumeMl || 0) + signedQty) };
    case 'WEIGHT':
      return { stockWeightGrams: Math.max(0, (product.stockWeightGrams || 0) + signedQty) };
    default:
      return { stockQuantity: Math.max(0, (product.stockQuantity || 0) + signedQty) };
  }
}

// Query only a bounded page after a short typing pause. Scans bypass this
// hook entirely and use the unique barcode index synchronously.
export function useProductPages({ search = '', categoryId, lowStock = false, outOfStock = false } = {}) {
  const shopId = useShopStore((s) => s.activeShopId);
  const debounced = useDebouncedValue(search);
  const query = useInfiniteQuery({
    queryKey: ['products', shopId, 'pages', debounced, categoryId, lowStock, outOfStock],
    initialPageParam: null,
      queryFn: ({ pageParam }) => productRepository.searchPage(shopId, { search: debounced, categoryId, lowStock, outOfStock, cursor: pageParam }),
    getNextPageParam: (page) => page.nextCursor,
    enabled: !!shopId,
    staleTime: 15000,
    gcTime: 60000,
  });
  const rows = useMemo(() => query.data?.pages.flatMap((page) => page.rows) || [], [query.data]);
  return { ...query, rows, searching: search !== debounced, loadMore: () => { if (query.hasNextPage && !query.isFetching) query.fetchNextPage(); } };
}

export function useProductCounts() {
  const shopId = useShopStore((s) => s.activeShopId);
  return useQuery({ queryKey: ['products', shopId, 'counts'], queryFn: () => productRepository.counts(shopId), enabled: !!shopId });
}
