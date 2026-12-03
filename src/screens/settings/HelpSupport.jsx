import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown, Mail, Phone } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { KeyboardAwareScrollView, KeyboardAwareView } from '../../components/ui/KeyboardAware';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Header } from '../../components/ui/Header';
import { TextField } from '../../components/ui/TextField';
import { Sheet } from '../../components/ui/Sheet';
import { useTheme } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { useIsUrdu, useT } from '../../store/languageStore';
import { showToast } from '../../store/toastStore';
import { notificationsApi } from '../../services/notificationsApi';
import { supportApi } from '../../services/supportApi';

const CATEGORY_KEYS = ['app_bug', 'general_question', 'billing', 'account', 'feature_request', 'privacy', 'delete_account', 'play_store_policy', 'play_store_data_safety', 'play_store_permissions', 'play_store_billing', 'play_store_app_content', 'other'];

export default function HelpSupport() {
  const navigation = useNavigation(); const route = useRoute();
  const t = useT(); const isUrdu = useIsUrdu();
  const { colors, typography, spacing, radii } = useTheme();
  const accountEmail = useAuthStore((state) => state.email) || '';
  const textAlign = isUrdu ? 'right' : 'left'; const rowDirection = isUrdu ? 'row-reverse' : 'row';
  const { data } = useQuery({ queryKey: ['supportInfo'], queryFn: supportApi.getInfo });
  const requestedCategory = CATEGORY_KEYS.includes(route.params?.category) ? route.params.category : 'general_question';
  const [category, setCategory] = useState(requestedCategory);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [email, setEmail] = useState(accountEmail);
  const [subject, setSubject] = useState(''); const [message, setMessage] = useState(''); const [sending, setSending] = useState(false);
  const contact = data?.contact || {};

  async function submit() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return showToast(t('settings.helpSupport.form.invalidEmail'), 'danger');
    if (!subject.trim() || message.trim().length < 10) return showToast(t('settings.helpSupport.form.required'), 'danger');
    setSending(true);
    try { await notificationsApi.createSupportRequest({ email: email.trim(), category, subject: subject.trim(), message: message.trim() }); setSubject(''); setMessage(''); showToast(t('settings.helpSupport.form.submitted'), 'success'); }
    catch (error) { showToast(error.response?.data?.message || t('settings.helpSupport.form.submitFailed'), 'danger'); }
    finally { setSending(false); }
  }

  return <AnimatedScreen><SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}><Header title={t('settings.helpSupport')} subtitle={t('settings.helpSupportDesc')} /><KeyboardAwareView><KeyboardAwareScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xs, gap: spacing.lg }}>
    <Card style={{ gap: spacing.md }}><Text style={[typography.h3, { color: colors.ink.primary, textAlign }]}>{t('settings.helpSupport.contactDetails')}</Text><View style={{ gap: spacing.sm }}><View style={{ flexDirection: rowDirection, alignItems: 'center', gap: spacing.xs }}><Phone size={16} color={colors.brand.primary} /><Text numberOfLines={1} style={[typography.caption, { color: colors.ink.primary, flex: 1, textAlign }]}>{contact.phone || t('settings.helpSupport.contactUnavailable')}</Text></View><View style={{ flexDirection: rowDirection, alignItems: 'center', gap: spacing.xs }}><Mail size={16} color={colors.brand.primary} /><Text numberOfLines={1} style={[typography.caption, { color: colors.ink.primary, flex: 1, textAlign }]}>{contact.email || t('settings.helpSupport.contactUnavailable')}</Text></View></View></Card>
    <Card style={{ gap: spacing.md }}><Text style={[typography.h3, { color: colors.ink.primary, textAlign }]}>{t('settings.helpSupport.form.title')}</Text><Text style={[typography.label, { color: colors.ink.primary, textAlign }]}>{t('settings.helpSupport.form.categoryLabel')}</Text><Pressable onPress={() => setCategoryOpen(true)} accessibilityRole="button" accessibilityLabel={t('settings.helpSupport.form.categoryLabel')} style={{ minHeight: 48, borderRadius: radii.md, borderWidth: 1, borderColor: colors.surface.border, backgroundColor: colors.surface.raised, paddingHorizontal: spacing.md, flexDirection: rowDirection, alignItems: 'center', justifyContent: 'space-between' }}><Text style={[typography.body, { color: colors.ink.primary, textAlign }]}>{t(`settings.helpSupport.form.category.${category}`)}</Text><ChevronDown size={18} color={colors.ink.secondary} /></Pressable><TextField label={t('settings.helpSupport.form.contactEmail')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" /><TextField label={t('settings.helpSupport.form.subject')} value={subject} onChangeText={setSubject} placeholder={t('settings.helpSupport.form.subjectPlaceholder')} maxLength={160} /><TextField label={t('settings.helpSupport.form.message')} value={message} onChangeText={setMessage} placeholder={t('settings.helpSupport.form.messagePlaceholder')} multiline numberOfLines={6} maxLength={5000} /><Button title={t('settings.helpSupport.form.submit')} onPress={submit} loading={sending} disabled={sending} /></Card>
    <Pressable onPress={() => navigation.navigate('Faqs')} style={{ minHeight: 50, borderRadius: radii.lg, backgroundColor: colors.brand.accentLight, alignItems: 'center', justifyContent: 'center' }}><Text style={[typography.bodyMedium, { color: colors.brand.primary }]}>{t('settings.helpSupport.viewFaqs')}</Text></Pressable>
  </KeyboardAwareScrollView></KeyboardAwareView></SafeAreaView><Sheet visible={categoryOpen} onClose={() => setCategoryOpen(false)} title={t('settings.helpSupport.form.categoryLabel')} maxHeight="60%">{CATEGORY_KEYS.map((key) => <Pressable key={key} onPress={() => { setCategory(key); setCategoryOpen(false); }} style={{ paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.md, backgroundColor: category === key ? colors.brand.primary + '16' : 'transparent' }}><Text style={[typography.bodyMedium, { color: category === key ? colors.brand.primary : colors.ink.primary, textAlign }]}>{t(`settings.helpSupport.form.category.${key}`)}</Text></Pressable>)}</Sheet></AnimatedScreen>;
}
