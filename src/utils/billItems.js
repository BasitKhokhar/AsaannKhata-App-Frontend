const rounded = (value, digits = 3) => Number(Number(value || 0).toFixed(digits));

export function formatBillItemQuantity(item, t) {
  switch (item.stockType) {
    case 'AREA':
      if (item.width && item.height) {
        return `${rounded(item.width)} × ${rounded(item.height)} ${item.unit || 'cm'} · ${rounded(item.quantity)} ${t('billing.pieces')}`;
      }
      return `${rounded(item.totalArea, 2)} cm²`;
    case 'LENGTH':
      {
        const unit = ['cm', 'inch', 'feet', 'meter'].includes(item.unit) ? item.unit : 'meter';
        const cmPerUnit = { cm: 1, inch: 2.54, feet: 30.48, meter: 100 }[unit];
        return `${rounded((item.lengthCm || 0) / cmPerUnit)} ${t(`billing.unit.${unit}`)}`;
      }
    case 'PACK':
      return `${rounded(item.packQuantity)} ${t('receipt.packs')} + ${rounded(item.looseQuantity)} ${t('receipt.units')}`;
    case 'LIQUID':
      return item.unit === 'ml' ? `${rounded(item.quantity)} mL` : `${rounded(item.quantity)} L`;
    case 'WEIGHT':
      return item.unit === 'g' ? `${rounded(item.quantity)} g` : `${rounded(item.quantity)} kg`;
    default:
      return `${rounded(item.quantity)} ${t('receipt.units')}`;
  }
}
