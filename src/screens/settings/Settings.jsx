import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Bell, Cloud, Coins, CreditCard, FileText, HelpCircle, Languages, LogOut, MessageCircle, Palette, Printer, Store, Trash2, User, Wrench } from 'lucide-react-native';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ListRow } from '../../components/ui/ListRow';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { BottomNav, getBottomNavContentInset } from '../../components/ui/BottomNav';
import { useTheme } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { useLanguageStore, useT, useIsUrdu } from '../../store/languageStore';
import { showConfirm } from '../../store/confirmStore';
import { showToast } from '../../store/toastStore';
import * as secureSession from '../../services/secureSession';
import { setAnalyticsUserId } from '../../services/analyticsService';
import { unregisterCurrentDevice } from '../../services/fcmService';
import { useShopStore } from '../../store/shopStore';
import { logoutRevenueCat } from '../../services/revenueCat';
import { useQueryClient } from '@tanstack/react-query';
import { entitlementRepository } from '../../db/repositories/entitlementRepository';
import { useEntitlement } from '../../hooks/useEntitlement';
import { hasSyncEntitlement, isAdSupportedEntitlement } from '../../utils/entitlements';

function IconTile({ icon: Icon, colors, radii, tone = 'brand' }) {
  const backgroundColor = tone === 'danger' ? colors.semantic.dangerBg : colors.brand.primary + '1A';
  const color = tone === 'danger' ? colors.semantic.danger : colors.brand.primary;
  return <View style={{ width: 40, height: 40, borderRadius: radii.md, backgroundColor, alignItems: 'center', justifyContent: 'center' }}><Icon size={19} color={color} strokeWidth={1.8} /></View>;
}

function SettingsRow({ item, colors, radii, rowDirection, textAlign }) {
  return <ListRow onPress={item.onPress} style={{ flexDirection: rowDirection, paddingVertical: 11 }} leading={<IconTile icon={item.icon} colors={colors} radii={radii} tone={item.tone} />} title={item.title} subtitle={item.subtitle} titleStyle={{ textAlign, color: item.tone === 'danger' ? colors.semantic.danger : colors.ink.primary }} subtitleStyle={{ textAlign }} showChevron />;
}

function SettingsSection({ title, items, colors, radii, rowDirection, textAlign }) {
  return <View><SectionHeader title={title} style={{ flexDirection: rowDirection }} /><Card bordered={false} style={{ padding: 4 }}>{items.map((item) => <SettingsRow key={item.key} item={item} colors={colors} radii={radii} rowDirection={rowDirection} textAlign={textAlign} />)}</Card></View>;
}

export default function Settings() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { colors, radii, typography, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomContentInset = getBottomNavContentInset(insets.bottom, spacing);
  const t = useT();
  const isUrdu = useIsUrdu();
  const textAlign = isUrdu ? 'right' : 'left';
  const rowDirection = isUrdu ? 'row-reverse' : 'row';
  const lang = useLanguageStore((s) => s.lang);
  const setLang = useLanguageStore((s) => s.setLang);
  const { data: entitlement } = useEntitlement();
  const clearSession = useAuthStore((s) => s.clearSession);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;
    const confirmed = await showConfirm({ title: t('settings.logoutConfirmTitle'), message: t('settings.logoutConfirmMessage'), confirmLabel: t('settings.logout'), cancelLabel: t('common.cancel'), icon: <IconTile icon={LogOut} colors={colors} radii={radii} /> });
    if (!confirmed) return;
    setIsLoggingOut(true);
    try {
      await unregisterCurrentDevice();
      await secureSession.clearSession();
      useShopStore.getState().setActiveShopId(null);
      setAnalyticsUserId(null);
      entitlementRepository.clear();
      queryClient.clear();
      logoutRevenueCat().catch(() => {});
      clearSession();
    } catch (error) {
      if (__DEV__) console.warn('Logout failed');
      showToast(t('settings.logoutFailed'), 'danger');
      setIsLoggingOut(false);
    }
  }

  const accountItems = [
    { key: 'profile', title: t('settings.profile'), subtitle: t('settings.profileDesc'), icon: User, onPress: () => navigation.navigate('Profile') },
    { key: 'notifications', title: t('settings.notifications'), subtitle: t('settings.notificationsDesc'), icon: Bell, onPress: () => navigation.navigate('Notifications') },
    ...(hasSyncEntitlement(entitlement) ? [{ key: 'sync', title: t('settings.syncStatus'), subtitle: t('settings.syncStatusDesc'), icon: Cloud, onPress: () => navigation.navigate('SyncStatus') }] : []),
    ...(isAdSupportedEntitlement(entitlement) ? [{ key: 'coins', title: t('settings.earnCoins'), subtitle: t('settings.earnCoinsDesc'), icon: Coins, onPress: () => navigation.navigate('EarnCoins') }] : []),
  ];
  const businessItems = [
    { key: 'printer', title: t('printer.settings'), subtitle: t('printer.settingsDesc'), icon: Printer, onPress: () => navigation.navigate('PrinterSettings') },
    { key: 'receipt', title: t('receipt.settings'), subtitle: t('receipt.settingsHint'), icon: FileText, onPress: () => navigation.navigate('ReceiptSettings') },
    { key: 'scanner', title: t('barcode.settings'), subtitle: t('barcode.setupHelp'), icon: Wrench, onPress: () => navigation.navigate('ScannerSettings') },
    { key: 'shops', title: t('nav.myShops'), subtitle: t('settings.profile.myShopsDesc'), icon: Store, onPress: () => navigation.navigate('ShopsStack', { screen: 'ShopsList' }) },
    { key: 'subscription', title: t('nav.subscription'), subtitle: t('settings.subscriptionDesc'), icon: CreditCard, onPress: () => navigation.navigate('SubscriptionPlans') },
    { key: 'theme', title: t('settings.theme'), subtitle: t('settings.themeDesc'), icon: Palette, onPress: () => navigation.navigate('ThemeSettings') },
  ];
  const supportItems = [
    { key: 'help', title: t('settings.helpSupport'), subtitle: t('settings.helpSupportDesc'), icon: HelpCircle, onPress: () => navigation.navigate('HelpSupport') },
    { key: 'faqs', title: t('settings.faqs'), subtitle: t('settings.faqsDesc'), icon: MessageCircle, onPress: () => navigation.navigate('Faqs') },
  ];
  const legalItems = [{ key: 'legal', title: t('settings.legalPrivacy'), subtitle: t('settings.legalPrivacyDesc'), icon: FileText, onPress: () => navigation.navigate('LegalPrivacy') }];

  return <AnimatedScreen><SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
    <Text style={[typography.h1, { color: colors.ink.primary, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xs, textAlign }]}>{t('settings.title')}</Text>
    <Text style={[typography.body, { color: colors.ink.secondary, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, textAlign }]}>{t('settings.subtitle')}</Text>
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: 0, paddingBottom: bottomContentInset, gap: spacing.lg }} showsVerticalScrollIndicator={false}>
      <SettingsSection title={t('settings.account')} items={accountItems} colors={colors} radii={radii} rowDirection={rowDirection} textAlign={textAlign} />
      <SettingsSection title={t('settings.business')} items={businessItems} colors={colors} radii={radii} rowDirection={rowDirection} textAlign={textAlign} />
      <SettingsSection title={t('settings.support')} items={supportItems} colors={colors} radii={radii} rowDirection={rowDirection} textAlign={textAlign} />
      <SettingsSection title={t('settings.legalPrivacy')} items={legalItems} colors={colors} radii={radii} rowDirection={rowDirection} textAlign={textAlign} />
      <View><SectionHeader title={t('settings.preferences')} style={{ flexDirection: rowDirection }} /><Card bordered={false} style={{ padding: 4 }}><SettingsRow item={{ key: 'language', title: t('settings.language'), subtitle: t('settings.languageDesc'), icon: Languages }} colors={colors} radii={radii} rowDirection={rowDirection} textAlign={textAlign} /><View style={{ flexDirection: rowDirection, gap: spacing.xs, padding: spacing.sm }}>{[{ code: 'en', label: 'English' }, { code: 'ur', label: 'Ø§Ø±Ø¯Ùˆ' }, { code: 'hi', label: 'हिन्दी' }, { code: 'ar', label: 'العربية' }].map((language) => <Button key={language.code} title={language.label} compact variant={lang === language.code ? 'primary' : 'outline'} onPress={() => setLang(language.code)} style={{ flex: 1 }} />)}</View></Card></View>
      <View><SectionHeader title={t('settings.accountActions')} style={{ flexDirection: rowDirection }} /><Card bordered={false} style={{ padding: 4 }}><SettingsRow item={{ key: 'local', title: t('settings.deleteLocalData'), subtitle: t('settings.deleteLocalDataDesc'), icon: Trash2, tone: 'danger', onPress: () => navigation.navigate('LocalDataManagement') }} colors={colors} radii={radii} rowDirection={rowDirection} textAlign={textAlign} /><SettingsRow item={{ key: 'delete', title: t('settings.about.deleteAccount'), subtitle: t('settings.about.deleteAccountRequestDesc'), icon: User, tone: 'danger', onPress: () => navigation.navigate('HelpSupport', { category: 'delete_account' }) }} colors={colors} radii={radii} rowDirection={rowDirection} textAlign={textAlign} /></Card></View>
      <Button title={t('settings.logout')} onPress={handleLogout} variant="danger" loading={isLoggingOut} disabled={isLoggingOut} icon={<LogOut size={17} color={colors.semantic.danger} strokeWidth={1.8} />} style={{ width: '100%', borderWidth: 1.5, borderColor: colors.semantic.danger }} />
    </ScrollView>
  </SafeAreaView><BottomNav active="settings" /></AnimatedScreen>;
}
