import React, { useState } from 'react';
import { Pressable, View, Text, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Search, Package, ScanBarcode, Eye, Pencil, Plus } from 'lucide-react-native';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { BarcodeScanner } from '../../components/barcode/BarcodeScanner';
import { BarcodeUnknown } from '../../components/barcode/BarcodeUnknown';
import { Button } from '../../components/ui/Button';
import { productRepository } from '../../db/repositories/productRepository';
import { useShopStore } from '../../store/shopStore';
import { EmptyState } from '../../components/ui/EmptyState';
import { Chip } from '../../components/ui/Chip';
import { DataTable } from '../../components/ui/DataTable';
import { SubscriptionBanner } from '../../components/ui/SubscriptionBanner';
import { BottomNav, getBottomNavContentInset } from '../../components/ui/BottomNav';
import { useTheme } from '../../theme';
import { useProductPages } from '../../hooks/useProducts';
import { formatStockLabel, isLowStock, isOutOfStock } from '../../utils/stock';
import { useT, useIsUrdu } from '../../store/languageStore';
import { TextField } from '../../components/ui/TextField';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ProductsList() {
  const navigation = useNavigation();
  const { colors, radii, typography, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomContentInset = getBottomNavContentInset(insets.bottom, spacing);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const { rows: visible, isLoading, isRefetching, refetch, loadMore, isError } = useProductPages({ search, lowStock: filter === 'low' });
  const shopId = useShopStore((s) => s.activeShopId);
  const [scanning, setScanning] = useState(false);
  const [unknown, setUnknown] = useState(null);
  function scan(code) {
    const product = productRepository.findByBarcode(shopId, code);
    if (product) navigation.navigate('ProductDetail', { productId: product.id });
    else setUnknown(code);
  }
  const t = useT();
  const isUrdu = useIsUrdu();
  const rowDirection = isUrdu ? 'row-reverse' : 'row';
  const textAlign = isUrdu ? 'right' : 'left';

  const FILTERS = [
    { key: 'all', label: t('catalog.productsList.filterAll') },
    { key: 'low', label: t('catalog.productsList.filterLowStock') },
  ];

  const columns = [
    { key: 'product', label: t('stock.overview.product'), width: 205, render: (item) => <View style={{ flexDirection: rowDirection, alignItems: 'center', gap: spacing.sm }}><View style={{ width: 34, height: 34, borderRadius: radii.sm, backgroundColor: colors.surface.raised, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{item.imageLocalUri || item.imageRemoteUrl ? <Image source={{ uri: item.imageLocalUri || item.imageRemoteUrl }} style={{ width: 34, height: 34 }} resizeMode="cover" /> : <Package size={17} color={colors.ink.secondary} />}</View><Text numberOfLines={1} style={[typography.bodyMedium, { color: colors.ink.primary, flex: 1, textAlign }]}>{item.name}</Text></View> },
    { key: 'stock', label: t('stock.overview.stock'), width: 125, render: (item) => { const out = isOutOfStock(item); const low = !out && isLowStock(item); return <View><Text numberOfLines={1} style={{ color: out ? colors.semantic.danger : low ? colors.semantic.warning : colors.ink.primary }}>{formatStockLabel(item)}</Text><Text style={[typography.caption, { color: colors.ink.secondary }]}>{out ? t('catalog.productsList.outOfStock') : low ? t('catalog.productsList.filterLowStock') : t('catalog.productDetail.inStock')}</Text></View>; } },
    { key: 'actions', label: t('records.actions'), width: 112, align: 'center', render: (item) => <View style={{ flexDirection: rowDirection, justifyContent: 'center', gap: spacing.sm }}><ProductAction icon={Eye} label={t('records.view')} onPress={() => navigation.navigate('ProductDetail', { productId: item.id })} colors={colors} radii={radii} /><ProductAction icon={Pencil} label={t('common.edit')} onPress={() => navigation.navigate('EditProduct', { productId: item.id })} colors={colors} radii={radii} /></View> },
  ];



  return (
    <AnimatedScreen>
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <Text style={[typography.h1, { color: colors.ink.primary, padding: spacing.lg, paddingBottom: spacing.sm, textAlign }]}>{t('nav.products')}</Text>
        <SubscriptionBanner />

        <View style={{ marginHorizontal: spacing.lg, marginVertical: spacing.sm, flexDirection: rowDirection, alignItems: 'center', gap: spacing.sm }}>
          <TextField style={{ flex: 1 }} label={t('billing.searchProducts')} value={search} maxLength={128} onChangeText={setSearch} textAlign={textAlign} left={<Search size={17} color={colors.ink.secondary} />} />
          <Pressable
            onPress={() => navigation.navigate('AddProduct')}
            accessibilityRole="button"
            accessibilityLabel={t('billing.addProduct')}
            style={{ height: 46, borderRadius: radii.md, borderWidth: 1.5, borderColor: colors.brand.primary, backgroundColor: colors.brand.primary, flexDirection: rowDirection, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md, gap: spacing.xs }}
          >
            <Plus size={17} color={colors.ink.onBrand} />
            <Text style={[typography.label, { color: colors.ink.onBrand }]}>{t('billing.addProduct')}</Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: rowDirection, gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </View>

        <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
          <Button
            title={t('barcode.scan')}
            icon={<ScanBarcode size={19} color={colors.ink.inverse} strokeWidth={2} />}
            onPress={() => setScanning(true)}
          />
          {isError ? <Button title={t('barcode.retry')} variant="ghost" onPress={refetch} /> : null}
        </View>
        {!isLoading && visible.length === 0 ? (
          <View style={{ flex: 1, marginBottom: bottomContentInset }}>
          <EmptyState
            icon={<Package size={40} color={colors.brand.primary} strokeWidth={1.6} />}
            title={t('catalog.productsList.emptyTitle')}
            description={t('catalog.productsList.emptyDescription')}
            actionLabel={t('billing.addProduct')}
            onAction={() => navigation.navigate('AddProduct')}
          />
          </View>
        ) : <View style={{ flex: 1, marginHorizontal: spacing.lg, marginBottom: bottomContentInset }}><DataTable columns={columns} data={visible} keyExtractor={(item) => item.id} onEndReached={loadMore} refreshing={isRefetching} onRefresh={refetch} estimatedItemSize={64} /></View>}

      </SafeAreaView>
      <BottomNav active="products" />
      <BarcodeScanner visible={scanning} onClose={() => setScanning(false)} onScan={scan} />
      <BarcodeUnknown code={unknown} onClose={() => setUnknown(null)} onLinked={scan} />
    </AnimatedScreen>
  );
}

function ProductAction({ icon: Icon, label, onPress, colors, radii }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width: 36, height: 34, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.surface.border, borderRadius: radii.sm, backgroundColor: colors.surface.raised, opacity: pressed ? 0.65 : 1 })}><Icon size={17} color={colors.brand.primary} /></Pressable>;
}
