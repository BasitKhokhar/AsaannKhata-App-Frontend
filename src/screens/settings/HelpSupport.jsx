import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Mail, Phone } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { KeyboardAwareScrollView, KeyboardAwareView } from '../../components/ui/KeyboardAware';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Header } from '../../components/ui/Header';
import { TextField } from '../../components/ui/TextField';
import { useTheme } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { useIsUrdu, useT } from '../../store/languageStore';
import { showToast } from '../../store/toastStore';
import { notificationsApi } from '../../services/notificationsApi';
import { supportApi } from '../../services/supportApi';

const CATEGORY_KEYS = ['app_bug', 'general_question', 'billing', 'account', 'feature_request', 'privacy', 'delete_account', 'other'];

export default function HelpSupport() {
  const navigation = useNavigation(); const route = useRoute();
  const t = useT(); const isUrdu = useIsUrdu();
  const { colors, typography, spacing, radii } = useTheme();
  const accountEmail = useAuthStore((state) => state.email) || '';
  const textAlign = isUrdu ? 'right' : 'left'; const rowDirection = isUrdu ? 'row-reverse' : 'row';
  const { data } = useQuery({ queryKey: ['supportInfo'], queryFn: supportApi.getInfo });
  const [category, setCategory] = useState(route.params?.category === 'delete_account' ? 'delete_account' : 'general_question');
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
    <Card style={{ gap: spacing.md }}><Text style={[typography.h3, { color: colors.ink.primary, textAlign }]}>{t('settings.helpSupport.contactDetails')}</Text><View style={{ flexDirection: rowDirection, gap: spacing.sm }}><View style={{ flex: 1, flexDirection: rowDirection, alignItems: 'center', gap: spacing.xs }}><Mail size={16} color={colors.brand.primary} /><Text numberOfLines={1} style={[typography.caption, { color: colors.ink.primary, flex: 1, textAlign }]}>{contact.email || t('settings.helpSupport.contactUnavailable')}</Text></View><View style={{ flex: 1, flexDirection: rowDirection, alignItems: 'center', gap: spacing.xs }}><Phone size={16} color={colors.brand.primary} /><Text numberOfLines={1} style={[typography.caption, { color: colors.ink.primary, flex: 1, textAlign }]}>{contact.phone || t('settings.helpSupport.contactUnavailable')}</Text></View></View></Card>
    <Card style={{ gap: spacing.md }}><Text style={[typography.h3, { color: colors.ink.primary, textAlign }]}>{t('settings.helpSupport.form.title')}</Text><TextField label={t('settings.helpSupport.form.categoryLabel')} value={t(`settings.helpSupport.form.category.${category}`)} editable={false} /><TextField label={t('settings.helpSupport.form.contactEmail')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" /><TextField label={t('settings.helpSupport.form.subject')} value={subject} onChangeText={setSubject} placeholder={t('settings.helpSupport.form.subjectPlaceholder')} maxLength={160} /><TextField label={t('settings.helpSupport.form.message')} value={message} onChangeText={setMessage} placeholder={t('settings.helpSupport.form.messagePlaceholder')} multiline numberOfLines={6} maxLength={5000} /><Button title={t('settings.helpSupport.form.submit')} onPress={submit} loading={sending} disabled={sending} /></Card>
    <Pressable onPress={() => navigation.navigate('Faqs')} style={{ minHeight: 50, borderRadius: radii.lg, backgroundColor: colors.brand.accentLight, alignItems: 'center', justifyContent: 'center' }}><Text style={[typography.bodyMedium, { color: colors.brand.primary }]}>{t('settings.helpSupport.viewFaqs')}</Text></Pressable>
  </KeyboardAwareScrollView></KeyboardAwareView></SafeAreaView></AnimatedScreen>;
}
