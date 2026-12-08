import React, { useEffect, useRef } from 'react';
import { I18nManager, View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useT, useIsUrdu } from '../../store/languageStore';
import { IconButton } from './IconButton';
import { showInterstitialThenContinue } from '../../services/adsService';

// Shared back/title/right-action header — replaces the back-chevron-plus-
// title row that used to be hand-rolled per screen. Every stack in the app
// runs with headerShown:false, so this component *is* the header.
export function Header({ title, subtitle, onBack, showBack = true, right, transparent = false, style, foregroundColor, subtitleColor, interstitialBack = false }) {
  const navigation = useNavigation();
  const t = useT();
  const isUrdu = useIsUrdu();
  const BackIcon = isUrdu || I18nManager.isRTL ? ArrowRight : ArrowLeft;
  const onBackRef = useRef(onBack);
  const navigationAllowedRef = useRef(false);
  onBackRef.current = onBack;

  const continueBack = () => {
    navigationAllowedRef.current = true;
    if (onBackRef.current) return onBackRef.current();
    if (navigation.canGoBack()) return navigation.goBack();
    navigation.navigate('HomeStack', { screen: 'Dashboard' });
  };

  const handleBack = () => {
    if (interstitialBack) return showInterstitialThenContinue(continueBack);
    return continueBack();
  };

  // Native-stack hardware Back and swipe gestures dispatch navigation actions
  // without going through the shared button. Intercept only actual back/pop
  // actions so ordinary cross-stack navigation is never delayed by an ad.
  useEffect(() => {
    if (!interstitialBack) return undefined;
    return navigation.addListener('beforeRemove', (event) => {
      if (navigationAllowedRef.current) {
        navigationAllowedRef.current = false;
        return;
      }
      const actionType = event.data.action?.type;
      if (actionType !== 'GO_BACK' && actionType !== 'POP') return;
      event.preventDefault();
      showInterstitialThenContinue(() => {
        navigationAllowedRef.current = true;
        navigation.dispatch(event.data.action);
      });
    });
  }, [navigation, interstitialBack]);

  const { colors, typography, spacing } = useTheme();

  return (
    <SafeAreaView edges={['top']} style={[{ backgroundColor: transparent ? 'transparent' : colors.surface.bg }, style]}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
        }}
      >
        {showBack ? (
          <IconButton icon={BackIcon} onPress={handleBack} color={foregroundColor} accessibilityLabel={t('common.back')} style={{ marginStart: -spacing.sm }} />
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={[typography.h3, { color: foregroundColor || colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[typography.caption, { color: subtitleColor || foregroundColor || colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left' }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
    </SafeAreaView>
  );
}
