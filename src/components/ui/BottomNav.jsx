import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { House, Package, ReceiptText, Settings, Plus } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useT, useIsUrdu } from '../../store/languageStore';

const NAV_TOP_SPACE = 20;
const NAV_BAR_HEIGHT = 66;

export function getBottomNavContentInset(bottomInset, spacing) {
  const navBottom = Math.max(bottomInset, spacing.sm) + spacing.sm;
  return Math.max(120, navBottom + NAV_TOP_SPACE + NAV_BAR_HEIGHT + spacing.md);
}

const tabs = [
  { key: 'home', label: 'nav.home', icon: House, route: 'HomeStack', screen: 'Dashboard' },
  { key: 'products', label: 'nav.products', icon: Package, route: 'CatalogStack', screen: 'ProductsList' },
  { key: 'records', label: 'nav.records', icon: ReceiptText, route: 'Records', screen: 'RecordsList' },
  { key: 'settings', label: 'nav.settings', icon: Settings, route: 'SettingsStack', screen: 'Settings' },
];

export function BottomNav({ active }) {
  const navigation = useNavigation();
  const focusedRouteName = useNavigationState((state) => state.routes[state.index]?.name);
  const { colors, typography, spacing, radii } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();
  const insets = useSafeAreaInsets();
  const leftTabs = tabs.slice(0, 2);
  const rightTabs = tabs.slice(2);
  const primaryScreen = tabs.find((tab) => tab.key === active)?.screen;

  if (!primaryScreen || focusedRouteName !== primaryScreen) return null;

  function openSale() {
    navigation.navigate('BillingStack', { screen: 'NewBill' });
  }

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, spacing.sm) + spacing.sm }}>
      <View pointerEvents="box-none" style={{ paddingHorizontal: spacing.md, paddingTop: NAV_TOP_SPACE }}>
        <View style={{
          flexDirection: isUrdu ? 'row-reverse' : 'row',
          alignItems: 'stretch',
          minHeight: NAV_BAR_HEIGHT,
          paddingHorizontal: spacing.xs,
          backgroundColor: colors.surface.raised,
          borderWidth: 1,
          borderColor: colors.surface.border,
          borderRadius: radii.xl,
          shadowColor: '#10252A',
          shadowOffset: { width: 0, height: 5 },
          shadowOpacity: colors.mode === 'dark' ? 0.18 : 0.09,
          shadowRadius: 12,
          elevation: 6,
        }}>
          <TabGroup tabs={leftTabs} active={active} navigation={navigation} t={t} colors={colors} typography={typography} spacing={spacing} isUrdu={isUrdu} />

          <View accessible={false} style={{ width: 72 }} />

          <TabGroup tabs={rightTabs} active={active} navigation={navigation} t={t} colors={colors} typography={typography} spacing={spacing} isUrdu={isUrdu} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('dashboard.quickNewSale')}
            onPress={openSale}
            style={({ pressed }) => ({
              position: 'absolute',
              top: -19,
              left: '50%',
              width: 68,
              marginLeft: -34,
              alignItems: 'center',
              opacity: pressed ? 0.86 : 1,
              transform: [{ scale: pressed ? 0.96 : 1 }],
            })}>
            <View style={{
              width: 58,
              height: 58,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radii.pill,
              backgroundColor: colors.brand.primary,
              borderWidth: 4,
              borderColor: colors.mode === 'dark' ? colors.ink.inverse : colors.surface.bg,
              shadowColor: colors.brand.primaryDark,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 7,
              elevation: 9,
            }}>
              <Plus size={27} color={colors.ink.onBrand} strokeWidth={2.5} />
            </View>
            <Text numberOfLines={1} style={[typography.label, { marginTop: 1, fontSize: 9, lineHeight: 12, color: colors.brand.primary }]}>{t('dashboard.quickNewSale')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function TabGroup({ tabs: groupTabs, active, navigation, t, colors, typography, spacing, isUrdu }) {
  return (
    <View style={{ flex: 1, flexDirection: isUrdu ? 'row-reverse' : 'row' }}>
      {groupTabs.map((tab) => {
        const selected = active === tab.key;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={t(tab.label)}
            onPress={() => navigation.navigate(tab.route, tab.screen ? { screen: tab.screen } : undefined)}
            style={({ pressed }) => ({
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              paddingVertical: spacing.xs,
              opacity: pressed ? 0.7 : 1,
            })}>
            <tab.icon size={20} strokeWidth={selected ? 2.3 : 1.8} color={selected ? colors.brand.primary : colors.ink.secondary} />
            <Text numberOfLines={1} style={[typography.label, { fontSize: 10, color: selected ? colors.brand.primary : colors.ink.secondary }]}>
              {t(tab.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
