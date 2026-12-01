import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { createTheme, DEFAULT_PRESET, isThemePreset, palette, suggestedPresetForShopType, themePresets } from './colors';
import { fontFamily, typeScaleForLanguage } from './typography';
import { spacing } from './spacing';
import { radii } from './radii';
import { motion } from './motion';
import { elevation } from './elevation';
import { useThemeStore } from '../store/themeStore';
import { useShopStore } from '../store/shopStore';
import { useAuthStore } from '../store/authStore';
import { useLanguageStore } from '../store/languageStore';
import { useShops } from '../hooks/useShops';
import { shopRepository } from '../db/repositories/shopRepository';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const mode = useThemeStore((s) => s.mode);
  const preset = useThemeStore((s) => s.preset);
  const shopPresets = useThemeStore((s) => s.shopPresets);
  const activeShopId = useShopStore((s) => s.activeShopId);
  const adminId = useAuthStore((s) => s.adminId);
  const { data: shops = [] } = useShops();
  const systemScheme = useColorScheme();
  const language = useLanguageStore((s) => s.lang);

  const resolvedMode = mode === 'system' ? systemScheme ?? 'light' : mode;
  const scope = adminId && activeShopId ? `${adminId}:${activeShopId}` : null;
  // The shops query is intentionally allowed to refresh in the background,
  // but it must not decide the first frame's palette. The active shop is
  // already cached synchronously in SQLite during login/startup, so use that
  // snapshot until fresh query data is available. This prevents a brief
  // default-theme flash when reopening the app or switching shops.
  // Never use a persisted shop while the session is anonymous. The previous
  // account's shop can remain in AsyncStorage/SQLite until logout or account
  // restore completes, and using it here causes a wrong palette flash on the
  // login screen and during cold start.
  const cachedActiveShop = adminId && activeShopId ? shopRepository.getById(activeShopId) : null;
  const activeShop = adminId
    ? (shops.find((shop) => String(shop.id) === String(activeShopId)) ||
      (cachedActiveShop?.adminId === adminId ? cachedActiveShop : null))
    : null;
  const suggestedPreset = suggestedPresetForShopType(activeShop?.shopTypeCode);
  const preferredPreset = (scope && shopPresets?.[scope]) || (activeShop ? suggestedPreset : preset);
  const resolvedPreset = isThemePreset(preferredPreset) ? preferredPreset : DEFAULT_PRESET;

  const value = useMemo(() => {
    const colors = createTheme(resolvedPreset, resolvedMode);
    return {
      mode: resolvedMode,
      preset: resolvedPreset,
      themePresets,
      colors,
      typography: typeScaleForLanguage(language),
      fontFamily,
      spacing,
      radii,
      motion,
      elevation: elevation[resolvedMode],
      palette,
    };
  }, [language, resolvedMode, resolvedPreset]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
