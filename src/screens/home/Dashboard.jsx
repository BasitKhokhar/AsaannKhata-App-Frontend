import React, { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl, Modal } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect, DrawerActions } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { Menu, Globe as Globe2, Boxes, Coins, Crown, TriangleAlert as AlertTriangle, Wallet, BadgeDollarSign, CirclePlay as PlayCircle, Check, Calculator as CalculatorIcon, RefreshCw, Users, ReceiptText, PackagePlus, Store, ChartNoAxesColumn as BarChart3, FileText } from 'lucide-react-native';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ListRow } from '../../components/ui/ListRow';
import { AdBanner } from '../../components/ui/AdBanner';
import { BottomNav, getBottomNavContentInset } from '../../components/ui/BottomNav';
import { ManualSyncModal } from '../../components/sync/ManualSyncModal';
import { useTheme } from '../../theme';
import { useDashboardStats } from '../../hooks/useDashboard';
import { useShops } from '../../hooks/useShops';
import { useProductCounts } from '../../hooks/useProducts';
import { useEntitlement } from '../../hooks/useEntitlement';
import { useShopStore } from '../../store/shopStore';
import { useCoinsStore } from '../../store/coinsStore';
import { useLanguageStore, useT, useIsUrdu } from '../../store/languageStore';
import { formatCurrency } from '../../utils/money';
import { formatStockLabel, isOutOfStock } from '../../utils/stock';
import { formatInvoiceId } from '../../utils/invoiceId';
import { formatRelativeTime } from '../../utils/dates';
import { hasSyncEntitlement, isAdSupportedEntitlement } from '../../utils/entitlements';
import HomeCarousel from '../../components/engagement/HomeCarousel';
import TutorialVideosSheet from '../../components/engagement/TutorialVideosSheet';
import CalculatorBottomSheet from '../../components/engagement/CalculatorBottomSheet';

export default function Dashboard() {
  const navigation = useNavigation();
  const { colors, radii, typography, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomContentInset = getBottomNavContentInset(insets.bottom, spacing);
  const t = useT();
  const isUrdu = useIsUrdu();
  const lang = useLanguageStore((s) => s.lang);
  const setLang = useLanguageStore((s) => s.setLang);
  const rowDirection = isUrdu ? 'row-reverse' : 'row';
  const textAlign = isUrdu ? 'right' : 'left';
  const { data: shops = [] } = useShops();
  const activeShopId = useShopStore((s) => s.activeShopId);
  const activeShop = shops.find((s) => String(s.id) === String(activeShopId));
  const { data: productCounts } = useProductCounts();
  const { data: stats, isRefetching, refetch } = useDashboardStats();
  const { data: entitlement } = useEntitlement();
  const adSupported = isAdSupportedEntitlement(entitlement);
  const syncEnabled = hasSyncEntitlement(entitlement);
  const [syncOpen, setSyncOpen] = useState(false);
  const [tutorialsOpen, setTutorialsOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [carouselRefreshKey, setCarouselRefreshKey] = useState(0);
  const [languageOpen, setLanguageOpen] = useState(false);
  const billsUsedToday = useCoinsStore((s) => s.billsUsedToday);
  const adCoins = useCoinsStore((s) => s.adCoins);
  const freeDailyRecordLimit = useCoinsStore((s) => s.freeDailyRecordLimit);
  const adsWatchedToday = useCoinsStore((s) => s.adsWatchedToday);
  const maxRewardAdsPerDay = useCoinsStore((s) => s.maxRewardAdsPerDay);
  const usageSnapshotReady = useCoinsStore((s) => s.usageSnapshotReady);
  const usageLoading = useCoinsStore((s) => s.usageLoading);
  useFocusEffect(useCallback(() => { if (adSupported) useCoinsStore.getState().refresh().catch(() => { }); }, [adSupported]));
  function handleRefresh() { refetch(); setCarouselRefreshKey((key) => key + 1); if (adSupported) useCoinsStore.getState().refresh().catch(() => { }); }

  const summary = stats?.summary || {};
  const lowStockCount = Number(summary.lowStockCount ?? productCounts?.lowStock ?? 0);
  const lowStockProducts = stats?.lowStockAlerts || [];
  const recentInvoices = stats?.recentInvoices || [];
  const metrics = [
    { key: 'sales', label: t('dashboard.salesToday'), value: formatCurrency(summary.totalSales), icon: BadgeDollarSign, color: colors.brand.primary },
    { key: 'dues', label: t('dashboard.pendingDues'), value: formatCurrency(Number(summary.pendingDues || 0)), icon: Wallet, color: colors.semantic.warning },
    { key: 'items', label: t('dashboard.itemsCount'), value: String(summary.totalProducts ?? productCounts?.total ?? 0), icon: Boxes, color: colors.brand.accent },
    { key: 'lowStock', label: t('dashboard.lowStockCount'), value: String(lowStockCount), icon: AlertTriangle, color: colors.semantic.danger },
  ];
  const shopName = activeShop?.name || t('nav.selectShop');
  const headerShopName = Array.from(shopName).length > 16
    ? `${Array.from(shopName).slice(0, 14).join('')}..`
    : shopName;
  const businessLabel = activeShop?.shopTypeCode ? activeShop.shopTypeCode.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : t('dashboard.mainBranch');
  const languages = [{ code: 'en', label: 'English' }, { code: 'ur', label: 'اردو' }, { code: 'ro', label: 'Roman Urdu' }, { code: 'hi', label: 'हिन्दी' }, { code: 'ar', label: 'العربية' }];

  return <AnimatedScreen style={{ backgroundColor: colors.surface.bg }}>
    <View style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.surface.bg }}><View style={{ direction: 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
        <Pressable onPress={() => navigation.dispatch(DrawerActions.openDrawer())} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}><View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.brand.primary, alignItems: 'center', justifyContent: 'center' }}><Text style={[typography.label, { color: colors.ink.onBrand }]}>{activeShop?.name?.slice(0, 2)?.toUpperCase() || 'AK'}</Text></View><View style={{ flex: 1 }}><Text numberOfLines={1} style={[typography.h3, { color: colors.ink.primary, textAlign: 'left' }]}>{headerShopName}</Text><Text style={[typography.caption, { color: colors.ink.secondary, textAlign: 'left' }]}>{businessLabel}</Text></View></Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}><Pressable onPress={() => navigation.navigate('SubscriptionPlans')} accessibilityRole="button" accessibilityLabel={t('nav.subscription')} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: radii.md, borderWidth: 1, borderColor: '#D9A52E', backgroundColor: '#FFF1C7', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.78 : 1, elevation: 2, shadowColor: '#9A6415', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 3 })}><Crown size={22} color="#B87912" fill="#EAB83F" strokeWidth={2.1} /></Pressable><Pressable onPress={() => setLanguageOpen(true)} style={{ width: 40, height: 40, borderRadius: radii.md, borderWidth: 1, borderColor: colors.surface.border, backgroundColor: colors.surface.card, alignItems: 'center', justifyContent: 'center', gap: 1 }}><Globe2 size={17} color={colors.ink.primary} /><Text style={[typography.label, { color: colors.ink.secondary, fontSize: 9 }]}>{lang.toUpperCase()}</Text></Pressable><Pressable onPress={() => navigation.dispatch(DrawerActions.openDrawer())} style={{ width: 40, height: 40, borderRadius: radii.md, borderWidth: 1, borderColor: colors.surface.border, backgroundColor: colors.surface.card, alignItems: 'center', justifyContent: 'center' }}><Menu size={21} color={colors.ink.primary} /></Pressable></View>
      </View></SafeAreaView>
      <Modal visible={languageOpen} transparent animationType="fade" onRequestClose={() => setLanguageOpen(false)}><Pressable style={{ flex: 1, backgroundColor: 'rgba(10, 18, 30, 0.32)', alignItems: 'flex-end', paddingTop: 86, paddingRight: spacing.lg }} onPress={() => setLanguageOpen(false)}><View style={{ width: 170, borderRadius: radii.lg, paddingVertical: spacing.xs, backgroundColor: colors.surface.raised, borderWidth: 1, borderColor: colors.surface.border, elevation: 8 }}>{languages.map((language) => <Pressable key={language.code} onPress={() => { setLang(language.code); setLanguageOpen(false); }} style={{ flexDirection: rowDirection, alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}><Text style={[typography.bodyMedium, { color: lang === language.code ? colors.brand.primary : colors.ink.primary }]}>{language.label}</Text>{lang === language.code ? <Check size={17} color={colors.brand.primary} /> : null}</Pressable>)}</View></Pressable></Modal>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: spacing.md, paddingBottom: bottomContentInset, gap: spacing.md }} refreshControl={<RefreshControl refreshing={isRefetching || usageLoading} onRefresh={handleRefresh} tintColor={colors.brand.primary} />}>
        {adSupported ? <Card style={{ padding: spacing.md, gap: spacing.md }} level="sm"><View style={{ flexDirection: rowDirection, alignItems: 'center', justifyContent: 'space-between' }}><View style={{ flexDirection: rowDirection, alignItems: 'center', gap: spacing.sm }}><View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.semantic.warningBg, alignItems: 'center', justifyContent: 'center' }}><Coins size={17} color={colors.semantic.warning} /></View><Text style={[typography.h3, { color: colors.ink.primary, fontSize: 16 }]}>{t('dashboard.dailyUsage')}</Text></View><Text style={[typography.label, { color: colors.semantic.warning }]}>{usageSnapshotReady ? adCoins : '—'}</Text></View><View style={{ flexDirection: rowDirection, alignItems: 'center' }}><UsageMetric label={t('dashboard.billsToday')} value={usageSnapshotReady ? `${billsUsedToday}/${freeDailyRecordLimit}` : null} colors={colors} typography={typography} /><View style={{ width: 1, height: 38, backgroundColor: colors.surface.border }} /><UsageMetric label={t('dashboard.adsWatchedToday')} value={usageSnapshotReady ? `${adsWatchedToday}/${maxRewardAdsPerDay}` : null} colors={colors} typography={typography} /></View><Pressable onPress={() => navigation.navigate('EarnCoins')} style={{ minHeight: 44, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand.primary }}><View style={{ flexDirection: rowDirection, alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}><PlayCircle size={17} color={colors.ink.onBrand} /><Text style={[typography.label, { color: colors.ink.onBrand }]}>{t('dashboard.earnCoins')}</Text></View></Pressable></Card> : null}
        <View style={{ flexDirection: rowDirection, gap: spacing.sm }}>
          <Pressable onPress={() => setTutorialsOpen(true)} accessibilityRole="button" accessibilityLabel={t('engagement.tutorials')} style={({ pressed }) => ({ flex: 1, minHeight: 76, borderRadius: radii.lg, padding: spacing.md, flexDirection: rowDirection, alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface.raised, borderWidth: 1, borderColor: '#FF000055', opacity: pressed ? 0.82 : 1, elevation: 3 })}>
            <View style={{ width: 42, height: 32, borderRadius: 9, backgroundColor: '#FF0000', alignItems: 'center', justifyContent: 'center' }}><Svg width={21} height={16} viewBox="0 0 24 18"><Path fill="#FFFFFF" d="M23.5 2.8a3 3 0 0 0-2.1-2.1C19.5.2 12 .2 12 .2s-7.5 0-9.4.5A3 3 0 0 0 .5 2.8 31 31 0 0 0 0 9s0 3.8.5 6.2a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 9s0-3.8-.5-6.2ZM9.6 12.8V5.2L16 9l-6.4 3.8Z" /></Svg></View>
            <View style={{ flex: 1, gap: 2 }}><Text numberOfLines={1} style={[typography.label, { color: colors.ink.primary }]}>{t('engagement.tutorials')}</Text><Text numberOfLines={1} style={[typography.caption, { color: colors.ink.secondary }]}>{t('engagement.tutorialsSubtitle')}</Text></View>
          </Pressable>
          {syncEnabled ? <Pressable onPress={() => setSyncOpen(true)} accessibilityRole="button" accessibilityLabel={t('dashboard.sync')} style={({ pressed }) => ({ flex: 1, minHeight: 76, borderRadius: radii.lg, padding: spacing.md, flexDirection: rowDirection, alignItems: 'center', gap: spacing.sm, backgroundColor: colors.brand.primary, opacity: pressed ? 0.82 : 1, elevation: 3 })}><View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' }}><RefreshCw size={19} color={colors.ink.onBrand} /></View><View style={{ flex: 1, gap: 2 }}><Text numberOfLines={1} style={[typography.label, { color: colors.ink.onBrand }]}>{t('dashboard.sync')}</Text><Text numberOfLines={1} style={[typography.caption, { color: colors.ink.onBrand, opacity: 0.8 }]}>{t('dashboard.syncModal.title')}</Text></View></Pressable> : null}
        </View>
        <View style={{ flexDirection: rowDirection, flexWrap: 'wrap', gap: spacing.sm }}>{metrics.map((metric) => <Card key={metric.key} style={{ width: '48.5%', minHeight: 112, padding: spacing.md, justifyContent: 'space-between' }} level="xs"><View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: metric.color + '16', alignItems: 'center', justifyContent: 'center' }}><metric.icon size={16} color={metric.color} /></View><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={[typography.h3, { color: colors.ink.primary, fontSize: 15, textAlign }]}>{metric.value}</Text><Text numberOfLines={2} style={[typography.caption, { color: colors.ink.secondary, fontSize: 9, lineHeight: 12, textTransform: 'uppercase', textAlign }]}>{metric.label}</Text></Card>)}</View>
        <Card style={{ gap: spacing.sm }}>
          <SectionHeader title={t('dashboard.quickActions')} style={{ flexDirection: rowDirection }} />
          <View style={{ flexDirection: rowDirection, flexWrap: 'wrap', justifyContent: 'flex-start', columnGap: spacing.xs, rowGap: spacing.md }}>
            <QuickAction icon={ReceiptText} label="POS" onPress={() => navigation.navigate('BillingStack', { screen: 'NewBill' })} colors={colors} typography={typography} radii={radii} spacing={spacing} />
            <QuickAction icon={Store} label={t('nav.myShops')} onPress={() => navigation.navigate('ShopsStack', { screen: 'ShopsList' })} colors={colors} typography={typography} radii={radii} spacing={spacing} />
            <QuickAction icon={Boxes} label={t('nav.stock')} onPress={() => navigation.navigate('StockStack')} colors={colors} typography={typography} radii={radii} spacing={spacing} />
            <QuickAction icon={BarChart3} label={t('nav.reports')} onPress={() => navigation.navigate('SalesReport')} colors={colors} typography={typography} radii={radii} spacing={spacing} />
            <QuickAction icon={Users} label={t('dashboard.quickStaff')} onPress={() => navigation.navigate('SettingsStack', { screen: 'StaffManagement' })} colors={colors} typography={typography} radii={radii} spacing={spacing} />
            <QuickAction icon={Wallet} label={t('nav.expenses')} onPress={() => navigation.navigate('Expenses')} colors={colors} typography={typography} radii={radii} spacing={spacing} />
            <QuickAction icon={Users} label={t('nav.creditCustomers')} onPress={() => navigation.navigate('BillingStack', { screen: 'CreditCustomers' })} colors={colors} typography={typography} radii={radii} spacing={spacing} />
            <QuickAction icon={CalculatorIcon} label={t('nav.calculator')} onPress={() => setCalculatorOpen(true)} colors={colors} typography={typography} radii={radii} spacing={spacing} />
          </View>
        </Card>
        <AdBanner />
        <Card style={{ gap: spacing.xs }}>
          <SectionHeader title={t('dashboard.topLowStocked')} actionLabel={t('nav.stock')} onAction={() => navigation.navigate('StockStack')} style={{ flexDirection: rowDirection }} />
          {lowStockProducts.length ? lowStockProducts.map((product, index) => <ListRow key={product.id} onPress={() => navigation.navigate('StockStack')} style={{ flexDirection: rowDirection, borderBottomWidth: index === lowStockProducts.length - 1 ? 0 : 1, borderBottomColor: colors.surface.border, borderRadius: 0, paddingHorizontal: 0 }} leading={<View style={{ width: 38, height: 38, borderRadius: radii.md, backgroundColor: colors.semantic.dangerBg, alignItems: 'center', justifyContent: 'center' }}><AlertTriangle size={17} color={colors.semantic.danger} /></View>} title={product.name} subtitle={formatStockLabel(product)} trailing={<Badge label={isOutOfStock(product) ? t('dashboard.out') : t('dashboard.lowStockCount')} tone="danger" />} />) : <View style={{ alignItems: 'center', paddingVertical: spacing.md, gap: spacing.xs }}><Boxes size={23} color={colors.ink.secondary} /><Text style={[typography.bodyMedium, { color: colors.ink.secondary, textAlign: 'center' }]}>{t('dashboard.nothingLowStock')}</Text></View>}
        </Card>
        <HomeCarousel navigation={navigation} refreshKey={carouselRefreshKey} />
        <Card style={{ gap: spacing.xs }}>
          <SectionHeader title={t('dashboard.recentInvoices')} actionLabel={t('nav.records')} onAction={() => navigation.navigate('Records')} style={{ flexDirection: rowDirection }} />
          {recentInvoices.length ? recentInvoices.map((bill, index) => <ListRow key={bill.id} onPress={() => navigation.navigate('Records', { screen: 'RecordDetail', params: { billId: bill.id } })} style={{ flexDirection: rowDirection, borderBottomWidth: index === recentInvoices.length - 1 ? 0 : 1, borderBottomColor: colors.surface.border, borderRadius: 0, paddingHorizontal: 0 }} leading={<View style={{ width: 38, height: 38, borderRadius: radii.md, backgroundColor: colors.brand.accentLight, alignItems: 'center', justifyContent: 'center' }}><FileText size={18} color={colors.brand.primary} /></View>} title={bill.customer || formatInvoiceId(bill)} subtitle={`${formatInvoiceId(bill)} · ${formatRelativeTime(bill.date)}`} trailing={<View style={{ alignItems: isUrdu ? 'flex-start' : 'flex-end', gap: spacing.xs }}><Text style={[typography.bodyMedium, { color: colors.ink.primary }]}>{formatCurrency(bill.amount)}</Text><Badge label={bill.status === 'PAID' ? t('dashboard.paid') : t('dashboard.pending')} tone={bill.status === 'PAID' ? 'success' : 'warning'} /></View>} />) : <View style={{ alignItems: 'center', paddingVertical: spacing.md, gap: spacing.xs }}><ReceiptText size={23} color={colors.ink.secondary} /><Text style={[typography.bodyMedium, { color: colors.ink.secondary, textAlign: 'center' }]}>{t('dashboard.noInvoicesYet')}</Text></View>}
        </Card>
      </ScrollView>
    </View>
    <BottomNav active="home" /><ManualSyncModal visible={syncOpen} onClose={() => setSyncOpen(false)} shopIds={shops.length ? shops.map((shop) => shop.id) : [activeShopId]} cloudEnabled={!!entitlement?.cloudEnabled} /><TutorialVideosSheet visible={tutorialsOpen} onClose={() => setTutorialsOpen(false)} /><CalculatorBottomSheet visible={calculatorOpen} onClose={() => setCalculatorOpen(false)} />
  </AnimatedScreen>;
}

function UsageMetric({ label, value, colors, typography }) { return <View style={{ flex: 1, alignItems: 'center', gap: 3 }}><Text style={[typography.caption, { color: colors.ink.secondary, textAlign: 'center' }]}>{label}</Text>{value ? <Text style={[typography.h2, { color: colors.ink.primary, fontSize: 20 }]}>{value}</Text> : <Skeleton width={52} height={20} />}</View>; }
function QuickAction({ icon: Icon, label, onPress, colors, typography, radii, spacing }) { return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: '23%', minHeight: 76, alignItems: 'center', justifyContent: 'flex-start', paddingHorizontal: 1, gap: spacing.xs, opacity: pressed ? 0.68 : 1 })}><View style={{ width: 48, height: 48, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand.accentLight }}><Icon size={23} color={colors.brand.primary} strokeWidth={2} /></View><Text numberOfLines={2} style={[typography.label, { color: colors.ink.primary, textAlign: 'center', fontSize: 10, lineHeight: 13 }]}>{label}</Text></Pressable>; }
function UtilityAction({ icon: Icon, label, onPress, colors, typography, radii, spacing, flex = false }) { return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ flex: flex ? 1 : undefined, width: flex ? undefined : '48%', minHeight: 60, borderRadius: radii.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, backgroundColor: colors.brand.primary, opacity: pressed ? 0.78 : 1 })}><Icon size={19} color={colors.ink.onBrand} strokeWidth={2.2} /><Text style={[typography.label, { color: colors.ink.onBrand }]}>{label}</Text></Pressable>; }





