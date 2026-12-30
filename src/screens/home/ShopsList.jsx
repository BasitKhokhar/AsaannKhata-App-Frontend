import React from 'react';
import { View, Text, Pressable, FlatList, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Pencil } from 'lucide-react-native';
import { Header } from '../../components/ui/Header';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Badge } from '../../components/ui/Badge';
import { AdBanner } from '../../components/ui/AdBanner';
import { useTheme } from '../../theme';
import { useShops } from '../../hooks/useShops';
import { useEntitlement } from '../../hooks/useEntitlement';
import { useShopStore } from '../../store/shopStore';
import { useT, useIsUrdu } from '../../store/languageStore';

export default function ShopsList() {
  const navigation = useNavigation();
  const { colors, radii, typography, spacing } = useTheme();
  const { data: shops = [], isLoading } = useShops();
  const { data: entitlement } = useEntitlement();
  const activeShopId = useShopStore((s) => s.activeShopId);
  const setActiveShopId = useShopStore((s) => s.setActiveShopId);
  const t = useT();
  const isUrdu = useIsUrdu();
  const rowDirection = isUrdu ? 'row-reverse' : 'row';
  const rawMaxShops = entitlement?.maxShops ?? entitlement?.plan?.maxShops;
  const parsedMaxShops = rawMaxShops == null ? null : Number(rawMaxShops);
  const maxShops = Number.isFinite(parsedMaxShops) ? parsedMaxShops : null;
  const shopLimitReached = maxShops != null && shops.length >= maxShops;
  const shopUsageLabel = maxShops == null ? `${shops.length}/∞` : `${shops.length}/${maxShops}`;
  const shopUsageDescription = maxShops == null
    ? t('home.shopsList.unlimited').replace('{used}', String(shops.length))
    : t('home.shopsList.limit').replace('{used}', String(shops.length)).replace('{limit}', String(maxShops));

  return (
    <AnimatedScreen>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}>
        <Header
          title={t('nav.myShops')}
          right={entitlement ? (
            <View
              accessible
              accessibilityRole="text"
              accessibilityLabel={shopUsageDescription}
            >
              <Badge label={shopUsageLabel} tone={shopLimitReached ? 'warning' : 'neutral'} />
            </View>
          ) : null}
        />

        <FlatList
          data={shops}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
          ListEmptyComponent={
            !isLoading ? (
              <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: 'center', marginTop: spacing.xl }]}>
                {t('home.shopsList.emptyTitle')}
              </Text>
            ) : null
          }
          renderItem={({ item }) => {
            const active = String(item.id) === String(activeShopId);
            return (
              <Pressable
                onPress={() => setActiveShopId(String(item.id))}
                style={{
                  flexDirection: rowDirection,
                  alignItems: 'center',
                  gap: spacing.md,
                  borderRadius: radii.lg,
                  padding: spacing.md,
                  borderWidth: active ? 1.5 : 1,
                  borderColor: active ? colors.brand.primary : colors.surface.border,
                  backgroundColor: active ? colors.brand.primary + '14' : 'transparent',
                }}
              >
                <View style={{ width: 44, height: 44, borderRadius: radii.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                  {item.logoLocalUri || item.logoRemoteUrl ? (
                    <Image source={{ uri: item.logoLocalUri || item.logoRemoteUrl }} style={{ width: 44, height: 44 }} resizeMode="cover" />
                  ) : (
                    <LinearGradient colors={colors.gradient.primary} style={{ flex: 1, width: '100%' }} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyMedium, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{item.name}</Text>
                  <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left' }]}>
                    {item.shopTypeCode || t('home.shopsList.defaultShopType')} {item.address ? `· ${item.address}` : ''}
                  </Text>
                </View>
                <View style={{ flexDirection: rowDirection, alignItems: 'center', gap: spacing.sm }}>
                  {active ? <Badge label={t('home.shopsList.active')} tone="brand" /> : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('home.shopsList.edit')}
                    hitSlop={8}
                    onPress={() => navigation.navigate('AddShop', { shopId: item.id })}
                    style={{ width: 34, height: 34, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.surface.border, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Pencil size={16} color={colors.brand.primary} />
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
        />

        <View style={{ padding: spacing.lg }}>
          {entitlement ? (
            <Text
              style={[typography.caption, {
                color: shopLimitReached ? colors.semantic.warning : colors.ink.secondary,
                textAlign: isUrdu ? 'right' : 'left',
                marginBottom: spacing.sm,
              }]}
            >
              {shopUsageDescription}
            </Text>
          ) : null}
          <Pressable
            disabled={shopLimitReached}
            onPress={() => navigation.navigate('AddShop')}
            style={{
              height: 48,
              borderRadius: radii.lg,
              borderWidth: 1.5,
              borderColor: shopLimitReached ? colors.surface.border : colors.brand.primary,
              borderStyle: 'dashed',
              flexDirection: rowDirection,
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.sm,
            }}
          >
            <Svg width={16} height={16} viewBox="0 0 16 16">
              <Path d="M8 2v12M2 8h12" stroke={colors.brand.primary} strokeWidth={1.8} strokeLinecap="round" />
            </Svg>
            <Text style={[typography.h3, { color: shopLimitReached ? colors.ink.secondary : colors.brand.primary }]}>{shopLimitReached ? t('home.shopsList.limitReached') : t('home.shopsList.addShop')}</Text>
          </Pressable>
        </View>
        <AdBanner style={{ marginHorizontal: spacing.md, marginBottom: spacing.xs }} />
      </SafeAreaView>
    </AnimatedScreen>
  );
}
