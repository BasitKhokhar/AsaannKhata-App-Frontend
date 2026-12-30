import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { Check, Store, ShoppingBasket, Package, Wrench, Shirt, Smartphone, HeartPulse, Utensils, Scissors, Car, Bath, Footprints, BookOpen, Milk, Wheat, CakeSlice } from 'lucide-react-native';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { RegisterWizardHeader } from './RegisterWizardHeader';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { KeyboardAwareScrollView, KeyboardAwareView } from '../../components/ui/KeyboardAware';
import { useTheme } from '../../theme';
import { useRegisterStore } from '../../store/registerStore';
import { getShopTypeEnglishLabel, shopTypesApi } from '../../services/shopTypesApi';
import { useT, useIsUrdu, useLanguageStore } from '../../store/languageStore';
import { Sheet } from '../../components/ui/Sheet';
import { themePresets, suggestedPresetForShopType, DEFAULT_PRESET } from '../../theme/colors';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';

const iconForType = (code) => {
  if (/GROCERY|GENERAL/.test(code)) return ShoppingBasket;
  if (/PHARMACY|MEDIC/.test(code)) return HeartPulse;
  if (/SANITARY/.test(code)) return Bath;
  if (/HARDWARE|ELECTRIC|PIPE|CABLE/.test(code)) return Wrench;
  if (/FOOTWEAR/.test(code)) return Footprints;
  if (/CLOTH/.test(code)) return Shirt;
  if (/FABRIC/.test(code)) return Package;
  if (/MOBILE|ELECTRONIC/.test(code)) return Smartphone;
  if (/BAKERY/.test(code)) return CakeSlice;
  if (/RESTAURANT|FOOD/.test(code)) return Utensils;
  if (/STATIONERY/.test(code)) return BookOpen;
  if (/MILK/.test(code)) return Milk;
  if (/ATTA|FLOUR/.test(code)) return Wheat;
  if (/SALON|BEAUTY/.test(code)) return Scissors;
  if (/AUTO|PARTS/.test(code)) return Car;
  if (/TILE|WOOD|GLASS|MARBLE/.test(code)) return Package;
  return Store;
};

export default function RegisterStep1() {
  const navigation = useNavigation();
  const { colors, radii, typography, spacing } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();
  const language = useLanguageStore((s) => s.lang);
  const shopTypeCode = useRegisterStore((s) => s.shopTypeCode);
  const setFields = useRegisterStore((s) => s.setFields);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [error, setError] = useState(null);
  const [themeSheetType, setThemeSheetType] = useState(null);
  const [draftPreset, setDraftPreset] = useState(DEFAULT_PRESET);
  const [applyingTheme, setApplyingTheme] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['shopTypes'], queryFn: shopTypesApi.list });
  const types = Array.isArray(data) ? data : data?.shopTypes || [];
  const visible = useMemo(() => types.filter((type) => `${type.label} ${type.labelUrdu || ''} ${type.labelHindi || ''} ${type.code}`.toLowerCase().includes(debouncedSearch.trim().toLowerCase())), [types, debouncedSearch]);
  const visibleRows = useMemo(() => {
    const rows = [];
    for (let index = 0; index < visible.length; index += 3) rows.push(visible.slice(index, index + 3));
    return rows;
  }, [visible]);
  const recommendedPreset = suggestedPresetForShopType(themeSheetType?.code);

  function closeThemeSheet() {
    if (applyingTheme) return;
    setThemeSheetType(null);
    setFields({ themePreset: null });
  }

  async function applyTheme() {
    if (!draftPreset || applyingTheme) return;
    setApplyingTheme(true);
    setFields({ themePreset: draftPreset });
    await new Promise((resolve) => setTimeout(resolve, 250));
    setApplyingTheme(false);
    setThemeSheetType(null);
  }

  function next() {
    if (!shopTypeCode) {
      setError(t('auth.register2.errorRequired'));
      return;
    }
    navigation.navigate('RegisterStep2');
  }

  return (
    <AnimatedScreen>
      <SafeAreaView style={{ flex: 1 }}>
        <RegisterWizardHeader step={0} />
        <KeyboardAwareView>
          <KeyboardAwareScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
            <TextField fieldHeight={54} label={t('auth.register2.shopType')} value={search} onChangeText={setSearch} placeholder={t('auth.businessType.search')} />
            {isLoading ? <ActivityIndicator color={colors.brand.primary} /> : null}
            {isError ? <Button title={t('auth.businessType.retry')} variant="outline" onPress={refetch} /> : null}
            <View style={{ gap: spacing.sm }}>
              {visibleRows.map((row) => <View key={row[0].code} style={{ width: '100%', flexDirection: isUrdu ? 'row-reverse' : 'row', gap: spacing.sm }}>
                {row.map((type, index) => {
                const Icon = iconForType(type.code);
                const selected = type.code === shopTypeCode;
                const tint = [colors.brand.primary, colors.semantic.warning, colors.brand.accent, colors.semantic.success][visible.indexOf(type) % 4];
                return (
                  <Pressable
                    key={type.code}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => { setFields({ shopTypeCode: type.code, themePreset: null }); setDraftPreset(suggestedPresetForShopType(type.code)); setThemeSheetType(type); setError(null); }}
                    style={{ flex: 1, minWidth: 0, minHeight: 94, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderWidth: selected ? 2 : 1, borderColor: selected ? colors.brand.primary : colors.surface.border, backgroundColor: selected ? colors.brand.primary + '0C' : colors.surface.raised, borderRadius: radii.lg, paddingHorizontal: spacing.xs, paddingVertical: spacing.sm }}
                  >
                    <View style={{ width: 38, height: 38, borderRadius: radii.md, backgroundColor: tint + '1A', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={20} color={tint} strokeWidth={1.9} />
                      {selected ? <View style={{ position: 'absolute', top: -5, right: -5, width: 17, height: 17, borderRadius: 9, backgroundColor: colors.brand.primary, alignItems: 'center', justifyContent: 'center' }}><Check size={11} color={colors.ink.onBrand} strokeWidth={3} /></View> : null}
                    </View>
                    <Text numberOfLines={2} style={[typography.label, { color: selected ? colors.brand.primary : colors.ink.primary, textAlign: 'center' }]}>{getShopTypeEnglishLabel(type)}</Text>
                  </Pressable>
                );
              })}
                {Array.from({ length: 3 - row.length }, (_, index) => <View key={`spacer-${index}`} style={{ flex: 1 }} />)}
              </View>)}
            </View>
            {!isLoading && !isError && !visible.length ? <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: 'center' }]}>{t('auth.businessType.empty')}</Text> : null}
            {error ? <Text style={[typography.caption, { color: colors.semantic.danger }]}>{error}</Text> : null}
          </KeyboardAwareScrollView>
          <View style={{ padding: spacing.lg, gap: spacing.sm }}>
            <Button title={t('common.next')} onPress={next} />
            <Button
              title={t('auth.register.existingAccount')}
              variant="outline"
              onPress={() => { setFields({ themePreset: null }); navigation.navigate('Login'); }}
            />
          </View>
        </KeyboardAwareView>
        <Sheet
          visible={!!themeSheetType}
          onClose={closeThemeSheet}
          title={t('auth.theme.title')}
          height="90%"
          maxHeight="90%"
          footer={<Button title={t('auth.theme.apply')} onPress={applyTheme} loading={applyingTheme} />}
        >
          <View style={{ gap: spacing.md }}>
            <View style={{ padding: spacing.md, borderRadius: radii.lg, backgroundColor: colors.brand.primary + '0A', borderWidth: 1, borderColor: colors.brand.primary + '35', gap: spacing.xs }}>
              <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.sm }}>
                {themeSheetType ? (() => { const TypeIcon = iconForType(themeSheetType.code); return <View style={{ width: 40, height: 40, borderRadius: radii.md, backgroundColor: colors.brand.primary + '18', alignItems: 'center', justifyContent: 'center' }}><TypeIcon size={21} color={colors.brand.primary} /></View>; })() : null}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[typography.caption, { color: colors.brand.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{t('auth.register2.shopType')}</Text>
                  <Text style={[typography.h3, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{themeSheetType ? getShopTypeEnglishLabel(themeSheetType) : ''}</Text>
                </View>
              </View>
              {themeSheetType?.description ? <Text style={[typography.body, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left', lineHeight: 22 }]}>{language === 'en' ? themeSheetType.description : themeSheetType.descriptionUrdu || themeSheetType.descriptionHindi || themeSheetType.description}</Text> : null}
              <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left' }]}>{t('auth.theme.description').replace('{shop}', themeSheetType ? getShopTypeEnglishLabel(themeSheetType) : '')}</Text>
            </View>
            <View style={{ padding: spacing.md, borderRadius: radii.lg, backgroundColor: colors.brand.primary + '10', borderWidth: 1, borderColor: colors.brand.primary + '55', gap: spacing.xs }}>
              <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                <Text style={[typography.label, { color: colors.brand.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{t('auth.theme.recommended')}</Text>
                <View style={{ width: 25, height: 25, borderRadius: 13, backgroundColor: themePresets[recommendedPreset].primary }} />
              </View>
              <Text style={[typography.h3, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{t(`settings.themePreset.${recommendedPreset}`)}</Text>
              <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left', lineHeight: 19 }]}>{t('auth.theme.recommendedDescription')}</Text>
            </View>
            <Text style={[typography.label, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{t('auth.theme.choose')}</Text>
            <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {Object.entries(themePresets).map(([key, option]) => {
                const selected = draftPreset === key;
                return (
                  <Pressable key={key} onPress={() => setDraftPreset(key)} accessibilityRole="radio" accessibilityState={{ checked: selected }} style={{ width: '31%', minWidth: 88, flexGrow: 1, alignItems: 'stretch', gap: spacing.xs, padding: spacing.sm, borderRadius: radii.lg, borderWidth: selected ? 2 : 1, borderColor: selected ? option.primary : colors.surface.border, backgroundColor: selected ? option.soft : colors.surface.raised }}>
                    <View style={{ height: 42, borderRadius: radii.md, overflow: 'hidden', flexDirection: 'row', backgroundColor: option.soft, borderWidth: 1, borderColor: option.primary + '25' }}>
                      <View style={{ flex: 1.35, backgroundColor: option.primary, justifyContent: 'flex-end', padding: 5 }}><View style={{ width: '75%', height: 4, borderRadius: 2, backgroundColor: '#FFFFFFCC' }} /></View>
                      <View style={{ flex: 1, padding: 5, justifyContent: 'space-between' }}><View style={{ width: '80%', height: 4, borderRadius: 2, backgroundColor: option.deep + '55' }} /><View style={{ flexDirection: 'row', gap: 3 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: option.accent }} /><View style={{ flex: 1, height: 5, alignSelf: 'center', borderRadius: 3, backgroundColor: option.primary + '35' }} /></View></View>
                      {selected ? <View style={{ position: 'absolute', top: 4, right: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: option.deep, alignItems: 'center', justifyContent: 'center' }}><Check size={12} color="#FFFFFF" strokeWidth={3} /></View> : null}
                    </View>
                    <Text numberOfLines={1} style={[typography.caption, { color: selected ? option.deep : colors.ink.primary, fontWeight: selected ? '700' : '500', textAlign: 'center' }]}>{t(`settings.themePreset.${key}`)}</Text>
                    {key === recommendedPreset ? <Text style={[typography.caption, { color: option.deep, fontSize: 10, textAlign: 'center' }]}>{t('auth.theme.forYou')}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
            <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left' }]}>{t('auth.theme.changeLater')}</Text>
          </View>
        </Sheet>
      </SafeAreaView>
    </AnimatedScreen>
  );
}
