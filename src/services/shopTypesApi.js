import { apiClient } from './apiClient';

export const getShopTypeEnglishLabel = (type) => {
  const code = String(type?.code || '');
  const englishCodeLabel = code.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  const explicitEnglishLabel = type?.labelEn || type?.labelEnglish;
  if (explicitEnglishLabel) return explicitEnglishLabel;
  const defaultLabel = type?.label;
  return defaultLabel && /^[\u0000-\u024F]*$/u.test(defaultLabel) ? defaultLabel : englishCodeLabel;
};

export const shopTypesApi = {
  // Public endpoint — active list only, used by the registration shop-type picker.
  list: () => apiClient.get('/shop-types').then((r) => r.data),
};
