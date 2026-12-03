export function totalPackUnits(product) {
  const packSize = Math.max(1, Number(product?.packSize) || 1);
  return (Number(product?.stockPacks) || 0) * packSize + (Number(product?.stockLooseUnits) || 0);
}

export function splitPackUnits(totalUnits, packSize) {
  const size = Math.max(1, Number(packSize) || 1);
  const total = Math.max(0, Number(totalUnits) || 0);
  const packs = Math.floor(total / size);
  const looseUnits = Math.round((total - packs * size) * 1e8) / 1e8;
  return { stockPacks: packs, stockLooseUnits: looseUnits };
}

export function normalizePackStock(stockPacks, stockLooseUnits, packSize) {
  const size = Math.max(1, Number(packSize) || 1);
  return splitPackUnits((Number(stockPacks) || 0) * size + (Number(stockLooseUnits) || 0), size);
}
