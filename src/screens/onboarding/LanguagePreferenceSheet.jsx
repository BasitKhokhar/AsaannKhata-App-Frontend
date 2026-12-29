import React from 'react';
import { Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Sheet } from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../theme';
import { useLanguageStore, useT } from '../../store/languageStore';

const languages = [
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية' },
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو' },
  { code: 'ro', label: 'Roman Urdu', nativeLabel: 'Roman Urdu' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

export function LanguagePreferenceSheet({ visible, onClose }) {
  const { colors, typography, spacing, radii } = useTheme();
  const t = useT();
  const lang = useLanguageStore((s) => s.lang);
  const setLang = useLanguageStore((s) => s.setLang);
  const confirmLanguage = useLanguageStore((s) => s.confirmLanguage);

  function finish() {
    confirmLanguage();
    onClose();
  }

  return <Sheet visible={visible} onClose={finish} title={t('language.firstRunTitle')} scrollable={false}>
    <View style={{ padding: spacing.lg, gap: spacing.md }}>
      <Text style={[typography.body, { color: colors.ink.secondary }]}>{t('language.firstRunDescription')}</Text>
      <View style={{ gap: spacing.sm }}>
        {languages.map((language) => {
          const selected = lang === language.code;
          return <Button
            key={language.code}
            title={`${language.nativeLabel}  ·  ${language.label}`}
            variant={selected ? 'primary' : 'outline'}
            icon={selected ? <Check size={18} color={colors.ink.onBrand} /> : undefined}
            onPress={() => setLang(language.code)}
            style={{ justifyContent: 'flex-start', borderRadius: radii.md }}
          />;
        })}
      </View>
      <Button title={t('language.continue')} onPress={finish} style={{ marginTop: spacing.xs }} />
    </View>
  </Sheet>;
}
