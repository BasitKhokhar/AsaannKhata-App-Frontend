import { useCallback } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager } from 'react-native';
import { en } from '../i18n/en';
import { ur } from '../i18n/ur';
import { hi } from '../i18n/hi';
import { ar } from '../i18n/ar';
import { urRoman } from '../i18n/ro_urdu';

// Lightweight custom i18n — no i18next, this app's own flat key->string
// dictionaries (src/i18n/en|ur|hi|ar.js) plus a Zustand store, mirroring
// themeStore's persist pattern exactly. `en` is the source of truth; any key
// missing from the active language falls back to English, then to the raw
// key itself, so a screen never renders `undefined`.
const dictionaries = { en, ur, hi, ar, ro: urRoman };

// Some existing Urdu/Hindi literals were committed after a UTF-8 -> Latin-1
// conversion. Repair those values at the i18n boundary so older installs and
// receipts immediately render real script while the source dictionaries are
// being cleaned up. English and already-correct translations are untouched.
function repairMojibake(value) {
  if (typeof value !== 'string' || !/[àâØÙÃÂ]/.test(value)) return value;
  const windows1252 = {
    '\u20ac': 0x80, '\u201a': 0x82, '\u0192': 0x83, '\u201e': 0x84,
    '\u2026': 0x85, '\u2020': 0x86, '\u2021': 0x87, '\u02c6': 0x88,
    '\u2030': 0x89, '\u0160': 0x8a, '\u2039': 0x8b, '\u0152': 0x8c,
    '\u017d': 0x8e, '\u2018': 0x91, '\u2019': 0x92, '\u201c': 0x93,
    '\u201d': 0x94, '\u2022': 0x95, '\u2013': 0x96, '\u2014': 0x97,
    '\u02dc': 0x98, '\u2122': 0x99, '\u0161': 0x9a, '\u203a': 0x9b,
    '\u0153': 0x9c, '\u017e': 0x9e, '\u0178': 0x9f,
  };
  let bytes = '';
  for (const character of value) {
    const byte = windows1252[character] ?? character.charCodeAt(0);
    if (byte > 0xff) return value;
    bytes += `%${byte.toString(16).padStart(2, '0')}`;
  }
  try {
    return decodeURIComponent(bytes);
  } catch {
    return value;
  }
}

function translate(dictionary, key) {
  return repairMojibake(dictionary?.[key] || en[key] || key);
}

export const useLanguageStore = create(
  persist(
    (set, get) => ({
      lang: 'en', // 'en' | 'ur' | 'hi' | 'ar' | 'ro'
      hasChosenLanguage: false,
      setLang: (code) => {
        const nextLang = dictionaries[code] ? code : 'en';
        const shouldUseRTL = nextLang === 'ar' || nextLang === 'ur';
        I18nManager.allowRTL(true);
        I18nManager.forceRTL(shouldUseRTL);
        set({ lang: nextLang, hasChosenLanguage: true });
      },
      confirmLanguage: () => set({ hasChosenLanguage: true }),
      t: (key) => {
        const { lang } = get();
        return translate(dictionaries[lang], key);
      },
    }),
    {
      name: 'asaankhata-language',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Imperative helpers for use outside React components (services, utils) —
// mirrors showToast()'s exported-function-alongside-the-store pattern in
// src/store/toastStore.js.
export const t = (key) => useLanguageStore.getState().t(key);
export const isUrdu = () => useLanguageStore.getState().lang === 'ur';

// Reactive hook for components — selects on `lang` (not on the store's own
// `t` method, whose reference never changes) so screens actually re-render
// when the language switches, then returns a `t(key)` closure over the
// current language.
export function useT() {
  const lang = useLanguageStore((s) => s.lang);
  return useCallback((key) => translate(dictionaries[lang], key), [lang]);
}

// Urdu uses the app's existing per-screen RTL adjustments. Arabic uses those
// only during the selection session; after restart native RTL mirrors layout.
export const useIsUrdu = () => useLanguageStore((s) =>
  s.lang === 'ur' || (s.lang === 'ar' && !I18nManager.isRTL)
);
