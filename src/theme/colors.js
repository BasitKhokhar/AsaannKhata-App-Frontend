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
  emerald: { label: 'Emerald', primary: '#087F5B', deep: '#075B43', accent: '#20A879', soft: '#EAF6F0' },
  ocean: { label: 'Ocean', primary: '#0066CC', deep: '#004C99', accent: '#2F80ED', soft: '#EAF3FF' },
  indigo: { label: 'Indigo', primary: '#5146A5', deep: '#373078', accent: '#7869D4', soft: '#F0EEFA' },
  amber: { label: 'Amber', primary: '#A85D00', deep: '#7A4300', accent: '#D58A1F', soft: '#FFF4E3' },
  rose: { label: 'Rose', primary: '#A33D62', deep: '#702944', accent: '#C85B7C', soft: '#FBEFF3' },
  slate: { label: 'Slate', primary: '#40566B', deep: '#26394D', accent: '#66849C', soft: '#EDF2F6' },
  classic: { label: 'Classic', primary: '#26364F', deep: '#152235', accent: '#B18A3B', soft: '#F5F1E8' },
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
      bg: dark ? '#101820' : '#F7F9FC',
      card: dark ? '#18232D' : '#F1F4F8',
      raised: dark ? '#202D38' : '#FFFFFF',
      border: dark ? '#30404D' : '#E1E7EF',
      overlay: dark ? 'rgba(0,0,0,0.72)' : 'rgba(15,23,42,0.44)',
    },
    ink: {
      primary: dark ? '#F3F6FA' : '#17212B',
      secondary: dark ? '#AAB6C2' : '#5F6B78',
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
