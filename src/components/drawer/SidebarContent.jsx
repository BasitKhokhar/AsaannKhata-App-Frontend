import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Receipt,
  Warehouse,
  Users,
  Wallet,
  Store,
  Bell,
  CreditCard,
  ChevronDown,
  Calculator as CalculatorIcon,
  PlayCircle,
  ChartNoAxesCombined,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { onBrandAlpha } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import { useShopStore } from '../../store/shopStore';
import { useShops } from '../../hooks/useShops';
import { useT, useIsUrdu } from '../../store/languageStore';

const NAV_ITEMS = [
  { route: 'BillingStack', screen: 'NewBill', labelKey: 'nav.billing', icon: Receipt },
  { route: 'StockStack', labelKey: 'nav.stock', icon: Warehouse },
  { route: 'SettingsStack', screen: 'StaffManagement', labelKey: 'settings.staff.title', icon: Users },
  { route: 'BillingStack', screen: 'CreditCustomers', labelKey: 'nav.creditCustomers', icon: Users },
  { route: 'SalesReport', labelKey: 'nav.reports', icon: ChartNoAxesCombined },
  { route: 'Expenses', labelKey: 'nav.expenses', icon: Wallet },
  { route: 'Calculator', labelKey: 'nav.calculator', icon: CalculatorIcon },
  { route: 'ShopsStack', labelKey: 'nav.myShops', icon: Store },
  { route: 'Notifications', labelKey: 'nav.notifications', icon: Bell },
  { route: 'SubscriptionPlans', labelKey: 'nav.subscription', icon: CreditCard },
];

export function SidebarContent({ navigation, state }) {
  const { colors, typography, radii, spacing } = useTheme();
  const name = useAuthStore((s) => s.name);
  const activeShopId = useShopStore((s) => s.activeShopId);
  const setActiveShopId = useShopStore((s) => s.setActiveShopId);
  const { data: shops = [] } = useShops();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const t = useT();
  const isUrdu = useIsUrdu();
  const rowDirection = isUrdu ? 'row-reverse' : 'row';

  const activeRouteName = state.routes[state.index]?.name;
  const activeShop = shops.find((s) => String(s.id) === String(activeShopId));
  const shopInitials = activeShop?.name?.slice(0, 2)?.toUpperCase() || 'AK';
  const accountInitials = name?.trim()?.slice(0, 2)?.toUpperCase() || shopInitials;

  return (
    <LinearGradient colors={colors.gradient.header} style={{ flex: 1, borderTopRightRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ padding: spacing.md, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)', paddingBottom: spacing.md }}>
          <Pressable onPress={() => setSwitcherOpen(true)} style={{ flexDirection: rowDirection, alignItems: 'center', gap: spacing.sm }}>
            <View style={{ width: 32, height: 32, borderRadius: radii.sm, overflow: 'hidden' }}>
              <LinearGradient colors={colors.gradient.accent} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={[typography.label, { color: colors.ink.onBrand, fontSize: 11 }]}>{shopInitials}</Text>
              </LinearGradient>
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={[typography.bodyMedium, { color: colors.ink.onBrand, textAlign: isUrdu ? 'right' : 'left' }]}>
                {activeShop?.name || t('nav.selectShop')}
              </Text>
              <View style={{ flexDirection: rowDirection, alignItems: 'center', gap: 4 }}>
                <Text style={[typography.caption, { color: onBrandAlpha(0.55), fontSize: 9 }]}>
                  {activeShop?.shopTypeCode || ''} · {t('nav.switchShop')}
                </Text>
                <ChevronDown size={12} color={onBrandAlpha(0.55)} strokeWidth={1.8} />
              </View>
            </View>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('nav.watchTutorial')}
          onPress={() => navigation.navigate('SettingsStack', { screen: 'TutorialWebPage' })}
          style={{ marginHorizontal: spacing.md, marginVertical: spacing.md, borderRadius: radii.md, padding: spacing.sm, backgroundColor: onBrandAlpha(0.1), borderWidth: 1, borderColor: onBrandAlpha(0.22) }}
        >
          <View
            style={{
              flexDirection: rowDirection,
              alignItems: 'center',
              gap: spacing.sm,
              borderRadius: radii.sm,
            }}
          >
            <PlayCircle size={17} color={colors.ink.onBrand} strokeWidth={1.8} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.label, { color: colors.ink.onBrand }]}>{t('nav.watchTutorial')}</Text>
              <Text style={[typography.caption, { color: onBrandAlpha(0.65), marginTop: 2 }]}>{t('nav.tutorialDescription')}</Text>
            </View>
            <ChevronDown size={15} color={onBrandAlpha(0.65)} style={{ transform: [{ rotate: '-90deg' }] }} />
          </View>
        </Pressable>

        <ScrollView style={{ flex: 1, paddingHorizontal: spacing.sm }} contentContainerStyle={{ gap: 4, paddingBottom: spacing.md }}>
          {NAV_ITEMS.map((item) => {
            const active = item.route === activeRouteName;
            return (
              <Pressable
                key={item.labelKey}
                onPress={() => navigation.navigate(item.route, item.screen ? { screen: item.screen } : undefined)}
                style={{
                  flexDirection: rowDirection,
                  alignItems: 'center',
                  gap: spacing.sm,
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.sm,
                  borderRadius: radii.md,
                  borderWidth: 1,
                  borderColor: active ? onBrandAlpha(0.7) : 'transparent',
                  backgroundColor: active ? onBrandAlpha(0.16) : onBrandAlpha(0.02),
                }}
              >
                <item.icon size={15} color={active ? colors.ink.onBrand : onBrandAlpha(0.7)} strokeWidth={1.6} />
                <Text style={[typography.bodyMedium, { color: active ? colors.ink.onBrand : onBrandAlpha(0.8), fontSize: 13 }]}>
                  {t(item.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={{
            flexDirection: rowDirection,
            alignItems: 'center',
            gap: spacing.sm,
            padding: spacing.md,
            borderTopWidth: 1,
            borderTopColor: 'rgba(255,255,255,0.1)',
          }}
        >
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: onBrandAlpha(0.15), alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[typography.label, { color: colors.ink.onBrand, fontSize: 10 }]}>{accountInitials}</Text>
          </View>
          <Text numberOfLines={1} style={[typography.caption, { color: onBrandAlpha(0.7), flex: 1, textAlign: isUrdu ? 'right' : 'left' }]}>
            {name || t('nav.account')}
          </Text>
        </View>
      </SafeAreaView>

      <Modal visible={switcherOpen} transparent animationType="fade" onRequestClose={() => setSwitcherOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: spacing.xl }} onPress={() => setSwitcherOpen(false)}>
          <View style={{ backgroundColor: colors.surface.bg, borderRadius: radii.lg, padding: spacing.md }}>
            {shops.map((shop) => (
              <Pressable
                key={shop.id}
                onPress={() => {
                  setActiveShopId(String(shop.id));
                  setSwitcherOpen(false);
                }}
                style={{ paddingVertical: spacing.sm }}
              >
                <Text style={[typography.bodyMedium, { color: colors.ink.primary }]}>{shop.name}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </LinearGradient>
  );
}
