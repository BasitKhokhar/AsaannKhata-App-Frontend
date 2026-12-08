import React, { useEffect, useState } from 'react';
import { ScrollView, Text, Pressable, View } from 'react-native';
import { ChevronDown, MessageCircle } from 'lucide-react-native';
import Animated, { Easing, FadeInDown, FadeOutUp, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Header } from '../../components/ui/Header';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { useTheme } from '../../theme';
import { useIsUrdu, useT } from '../../store/languageStore';
import { supportApi } from '../../services/supportApi';

function FaqRow({ question, answer }) {
  const { colors, radii, typography, spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const isUrdu = useIsUrdu();
  const chevronRotation = useSharedValue(0);
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${chevronRotation.value}deg` }],
  }));

  useEffect(() => {
    chevronRotation.value = withTiming(open ? 180 : 0, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
  }, [open, chevronRotation]);

  return <Animated.View layout={LinearTransition.duration(260).easing(Easing.out(Easing.cubic))}>
    <Pressable
      onPress={() => setOpen((value) => !value)}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      style={{ padding: spacing.md, borderRadius: radii.md }}
    >
      <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.sm }}>
        <Text style={[typography.bodyMedium, { color: colors.ink.primary, flex: 1, textAlign: isUrdu ? 'right' : 'left' }]}>{question}</Text>
        <Animated.View style={chevronStyle}>
          <ChevronDown size={18} color={colors.ink.secondary} />
        </Animated.View>
      </View>
      {open ? <Animated.View entering={FadeInDown.duration(220).easing(Easing.out(Easing.cubic))} exiting={FadeOutUp.duration(160).easing(Easing.out(Easing.cubic))}>
        <Text style={[typography.body, { color: colors.ink.secondary, marginTop: spacing.sm, textAlign: isUrdu ? 'right' : 'left' }]}>{answer}</Text>
      </Animated.View> : null}
    </Pressable>
  </Animated.View>;
}

export default function Faqs() {
  const { colors, spacing } = useTheme();
  const t = useT(); const isUrdu = useIsUrdu();
  const { data, isLoading } = useQuery({ queryKey: ['supportInfo'], queryFn: supportApi.getInfo });
  const faqs = data?.faqs || [];
  return <AnimatedScreen><SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}><Header title={t('settings.helpSupport.faqsScreenTitle')} subtitle={t('settings.helpSupport.faqsScreenSubtitle')} /><ScrollView contentContainerStyle={{ flexGrow: 1, padding: spacing.lg, paddingTop: spacing.xs }}>{isLoading ? null : faqs.length ? <Card bordered={false} style={{ padding: spacing.xs }}>{faqs.map((faq) => <FaqRow key={faq.id} question={faq.question} answer={faq.answer} />)}</Card> : <EmptyState icon={<MessageCircle size={38} color={colors.brand.primary} strokeWidth={1.8} />} title={t('settings.helpSupport.faqsEmpty')} />}</ScrollView></SafeAreaView></AnimatedScreen>;
}
