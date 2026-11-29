import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Check, Moon, Smartphone, Sun } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Header } from '../../components/ui/Header';
import { Card } from '../../components/ui/Card';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { useTheme } from '../../theme';
import { useThemeStore } from '../../store/themeStore';
import { themePresets, suggestedPresetForShopType } from '../../theme/colors';
import { useShopStore } from '../../store/shopStore';
import { useAuthStore } from '../../store/authStore';
import { useShops } from '../../hooks/useShops';
import { useT, useIsUrdu } from '../../store/languageStore';

const modes = [
  { key: 'system', icon: Smartphone, label: 'settings.themeSystem', description: 'settings.themeSystemDesc' },
  { key: 'light', icon: Sun, label: 'settings.themeLight', description: 'settings.themeLightDesc' },
  { key: 'dark', icon: Moon, label: 'settings.themeDark', description: 'settings.themeDarkDesc' },
];

export default function ThemeSettings() {
  const { colors, radii, typography, spacing } = useTheme();
  const { mode, setMode, setPreset, clearPreset, preset, shopPresets } = useThemeStore();
  const activeShopId = useShopStore((s) => s.activeShopId);
  const adminId = useAuthStore((s) => s.adminId);
  const { data: shops = [] } = useShops();
  const t = useT();
  const isUrdu = useIsUrdu();
  const textAlign = isUrdu ? 'right' : 'left';
  const direction = isUrdu ? 'row-reverse' : 'row';
  const scope = adminId && activeShopId ? `${adminId}:${activeShopId}` : null;
  const shop = shops.find((item) => String(item.id) === String(activeShopId));
  const selectedPreset = (scope && shopPresets?.[scope]) || (shop ? suggestedPresetForShopType(shop.shopTypeCode) : preset) || 'emerald';

  return <AnimatedScreen><SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}><Header title={t('settings.theme')} subtitle={t('settings.themeDesc')} /><ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: spacing.lg }}>
    <View><SectionHeader title={t('settings.themeMode')} style={{ flexDirection: direction }} /><Card bordered={false} style={{ padding: 4, gap: spacing.xs }}>{modes.map(({ key, icon: Icon, label, description }) => <Pressable key={key} onPress={() => setMode(key)} accessibilityRole="radio" accessibilityState={{ checked: mode === key }} style={{ flexDirection: direction, alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, backgroundColor: mode === key ? colors.brand.primary + '12' : 'transparent', borderWidth: mode === key ? 1 : 0, borderColor: colors.brand.primary }}><View style={{ width: 38, height: 38, borderRadius: radii.md, backgroundColor: colors.brand.primary + '1A', alignItems: 'center', justifyContent: 'center' }}><Icon size={18} color={colors.brand.primary} /></View><View style={{ flex: 1 }}><Text style={[typography.bodyMedium, { color: colors.ink.primary, textAlign }]}>{t(label)}</Text><Text style={[typography.caption, { color: colors.ink.secondary, textAlign }]}>{t(description)}</Text></View>{mode === key ? <Check size={19} color={colors.brand.primary} /> : null}</Pressable>)}</Card></View>
    <View><SectionHeader title={t('settings.themePalette')} style={{ flexDirection: direction }} /><Text style={[typography.body, { color: colors.ink.secondary, textAlign, marginBottom: spacing.sm }]}>{t('settings.themePaletteDescription')}</Text><View style={{ flexDirection: direction, flexWrap: 'wrap', gap: spacing.sm }}>{Object.entries(themePresets).map(([key, option]) => { const selected = selectedPreset === key; return <Pressable key={key} onPress={() => setPreset(key, scope)} accessibilityRole="radio" accessibilityState={{ checked: selected }} style={{ width: '31%', minWidth: 94, alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md, borderRadius: radii.md, borderWidth: selected ? 2 : 1, borderColor: selected ? colors.brand.primary : colors.surface.border, backgroundColor: colors.surface.raised }}><View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: option.primary, alignItems: 'center', justifyContent: 'center' }}>{selected ? <Check size={18} color={colors.ink.onBrand} /> : null}</View><Text style={[typography.label, { color: colors.ink.primary }]}>{t(`settings.themePreset.${key}`)}</Text></Pressable>; })}</View>{scope && shopPresets?.[scope] ? <Pressable onPress={() => clearPreset(scope)} style={{ alignSelf: isUrdu ? 'flex-end' : 'flex-start', paddingVertical: spacing.sm }}><Text style={[typography.label, { color: colors.brand.primary }]}>{t('settings.themeUseBusinessDefault')}</Text></Pressable> : null}</View>
  </ScrollView></SafeAreaView></AnimatedScreen>;
}
