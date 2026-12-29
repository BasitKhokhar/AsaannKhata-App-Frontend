// Screens consume semantic colors through useTheme(). Palette changes never
// change layout, stock behavior, or the meaning of status colors.
export const palette = {
  navy900: '#151E33', navy800: '#22314F', navy700: '#2E4270',
  navy500: '#5B72A6', navy200: '#B3BEDB', gold700: '#9A7A22',
  gold600: '#C6982F', gold400: '#E0BB63', surface0: '#FAF9F6',
  surface1: '#F0EEE8', surface2: '#DEDAD0', ink600: '#6B7280',
  ink900: '#232733', success: '#2E9E6B', warning: '#C6982F',
  danger: '#C8493C', white: '#FFFFFF', black: '#000000',
};

export const DEFAULT_PRESET = 'emerald';
export const NATIVE_SPLASH_BACKGROUND = '#F7F9FC';
export const NATIVE_SPLASH_ACCENT = '#12A66E';

export const themePresets = {
  emerald: { label: 'Emerald', primary: '#087F68', deep: '#075B4B', accent: '#2ABF9A', soft: '#E7F6F1' },
  ocean: { label: 'Ocean', primary: '#1769AA', deep: '#104A7A', accent: '#45A3E8', soft: '#EAF4FC' },
  indigo: { label: 'Indigo', primary: '#5B55B5', deep: '#39347D', accent: '#9088F0', soft: '#F0EFFE' },
  amber: { label: 'Amber', primary: '#A85C16', deep: '#713C10', accent: '#E39A3B', soft: '#FFF3E5' },
  rose: { label: 'Rose', primary: '#A54368', deep: '#71304A', accent: '#D97398', soft: '#FCEEF3' },
  slate: { label: 'Slate', primary: '#496477', deep: '#2D4352', accent: '#7FA7B8', soft: '#EDF3F5' },
  classic: { label: 'Classic', primary: '#33445C', deep: '#202D40', accent: '#C39A52', soft: '#F5F1E8' },
};

export function isThemePreset(key) {
  return Object.prototype.hasOwnProperty.call(themePresets, key);
}

// A shop's category suggests a starting color; an explicit user choice wins.
export function suggestedPresetForShopType(code) {
  if (!code) return DEFAULT_PRESET;
  if (/PHARMACY|MEDIC|HEALTH|CLINIC|HOSPITAL/.test(code)) return 'ocean';
  if (/MILK|DAIRY/.test(code)) return 'emerald';
  if (/HARDWARE|ELECTRIC|AUTO|PIPE|CABLE/.test(code)) return 'amber';
  if (/CLOTH|FABRIC|SALON|BEAUTY|FOOTWEAR/.test(code)) return 'rose';
  if (/MOBILE|ELECTRONIC|TECH/.test(code)) return 'indigo';
  if (/TILE|MARBLE|GLASS|ALUMINUM|PLYWOOD|WOOD/.test(code)) return 'slate';
  return DEFAULT_PRESET;
}

export function createTheme(presetKey = DEFAULT_PRESET, mode = 'light') {
  const preset = themePresets[presetKey] || themePresets[DEFAULT_PRESET];
  const dark = mode === 'dark';
  return {
    mode,
    brand: {
      primary: dark ? preset.accent : preset.primary,
      primaryDark: preset.deep,
      accent: preset.accent,
      accentDark: preset.deep,
      accentLight: dark ? preset.primary : preset.soft,
    },
    surface: {
      bg: dark ? '#101719' : '#F5F7F6',
      card: dark ? '#182221' : '#EEF2F0',
      raised: dark ? '#202D2B' : '#FFFFFF',
      border: dark ? '#34423F' : '#DEE7E2',
      overlay: dark ? 'rgba(0,0,0,0.72)' : 'rgba(15,23,42,0.44)',
    },
    ink: {
      primary: dark ? '#F2F6F4' : '#17231F',
      secondary: dark ? '#A8B7B1' : '#5C6B64',
      inverse: '#FFFFFF', onBrand: '#FFFFFF',
    },
    semantic: {
      success: dark ? '#53C993' : '#07885C',
      warning: dark ? '#E6B86B' : '#B97717',
      danger: dark ? '#EF8D86' : '#D3413D',
      successBg: dark ? 'rgba(83,201,147,0.17)' : '#E5F5ED',
      warningBg: dark ? 'rgba(230,184,107,0.17)' : '#FFF2DE',
      dangerBg: dark ? 'rgba(239,141,134,0.17)' : '#FCEDEB',
    },
    gradient: {
      primary: [preset.primary, preset.accent],
      header: dark ? [preset.deep, '#101820'] : [preset.deep, preset.primary],
      accent: [preset.accent, preset.primary],
    },
  };
}

export const lightTheme = createTheme(DEFAULT_PRESET, 'light');
export const darkTheme = createTheme(DEFAULT_PRESET, 'dark');
export const onBrandAlpha = (alpha) => `rgba(255,255,255,${alpha})`;
