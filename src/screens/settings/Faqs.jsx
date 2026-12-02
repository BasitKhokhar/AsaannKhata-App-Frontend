import React, { useState } from 'react';
import { ScrollView, Text, Pressable, View } from 'react-native';
import { ChevronDown, MessageCircle } from 'lucide-react-native';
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
  return <Pressable onPress={() => setOpen((value) => !value)} style={{ padding: spacing.md, borderRadius: radii.md }}>
    <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.sm }}><Text style={[typography.bodyMedium, { color: colors.ink.primary, flex: 1, textAlign: isUrdu ? 'right' : 'left' }]}>{question}</Text><ChevronDown size={18} color={colors.ink.secondary} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} /></View>
    {open ? <Text style={[typography.body, { color: colors.ink.secondary, marginTop: spacing.sm, textAlign: isUrdu ? 'right' : 'left' }]}>{answer}</Text> : null}
  </Pressable>;
}

export default function Faqs() {
  const { colors, spacing } = useTheme();
  const t = useT(); const isUrdu = useIsUrdu();
  const { data, isLoading } = useQuery({ queryKey: ['supportInfo'], queryFn: supportApi.getInfo });
  const faqs = data?.faqs || [];
  return <AnimatedScreen><SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}><Header title={t('settings.helpSupport.faqsScreenTitle')} subtitle={t('settings.helpSupport.faqsScreenSubtitle')} /><ScrollView contentContainerStyle={{ flexGrow: 1, padding: spacing.lg, paddingTop: spacing.xs }}>{isLoading ? null : faqs.length ? <Card bordered={false} style={{ padding: spacing.xs }}>{faqs.map((faq) => <FaqRow key={faq.id} question={faq.question} answer={faq.answer} />)}</Card> : <EmptyState icon={<MessageCircle size={38} color={colors.brand.primary} strokeWidth={1.8} />} title={t('settings.helpSupport.faqsEmpty')} />}</ScrollView></SafeAreaView></AnimatedScreen>;
}
