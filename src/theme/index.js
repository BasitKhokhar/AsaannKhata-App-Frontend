import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { createTheme, DEFAULT_PRESET, isThemePreset, palette, themePresets } from './colors';
import { fontFamily, typeScaleForLanguage } from './typography';
import { spacing } from './spacing';
import { radii } from './radii';
import { motion } from './motion';
import { elevation } from './elevation';
import { useThemeStore } from '../store/themeStore';
import { useShopStore } from '../store/shopStore';
import { useAuthStore } from '../store/authStore';
import { useLanguageStore } from '../store/languageStore';
import { useRegisterStore } from '../store/registerStore';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const mode = useThemeStore((s) => s.mode);
  const preset = useThemeStore((s) => s.preset);
  const shopPresets = useThemeStore((s) => s.shopPresets);
  const registrationPreset = useRegisterStore((s) => s.themePreset);
  const activeShopId = useShopStore((s) => s.activeShopId);
  const adminId = useAuthStore((s) => s.adminId);
  const systemScheme = useColorScheme();
  const language = useLanguageStore((s) => s.lang);

  const resolvedMode = mode === 'system' ? systemScheme ?? 'light' : mode;
  const scope = adminId && activeShopId ? `${adminId}:${activeShopId}` : null;
  // A per-shop choice wins. Business-type suggestions are offered during
  // registration and in theme settings, but never applied without consent.
  const preferredPreset = (scope && shopPresets?.[scope]) ||
    (!adminId && registrationPreset) || preset || DEFAULT_PRESET;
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
