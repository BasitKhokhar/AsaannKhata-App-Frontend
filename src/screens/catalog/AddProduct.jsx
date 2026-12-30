import { BarcodeScanner } from '../../components/barcode/BarcodeScanner';
import { randomUUID } from 'expo-crypto';
import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { View, Text, ScrollView, Pressable, Image, Modal, Platform, ActivityIndicator, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Calculator as CalculatorIcon, Camera, Pencil, PlayCircle, X } from 'lucide-react-native';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Header } from '../../components/ui/Header';
import { Chip } from '../../components/ui/Chip';
import { SimpleInput } from '../../components/ui/SimpleInput';
import { Button } from '../../components/ui/Button';
import { KeyboardAwareScrollView, KeyboardAwareView } from '../../components/ui/KeyboardAware';
import { useTheme } from '../../theme';
import { useCategories } from '../../hooks/useCategories';
import { normalizeProductFields, useCreateProduct, useProduct, useUpdateProduct } from '../../hooks/useProducts';
import { useT, useIsUrdu } from '../../store/languageStore';
import { adsService } from '../../services/adsService';
import { syncStockModeTutorialImages } from '../../services/stockModeTutorialImages';
import { stockModeTutorialImageRepository } from '../../db/repositories/stockModeTutorialImageRepository';
import {
  compressProductImage,
  deleteTemporaryProductImage,
  deleteLocalProductImage,
  persistCompressedProductImage,
} from '../../services/productImages';

export default function AddProduct() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors, radii, typography, spacing, elevation } = useTheme();
  const { height: screenHeight } = useWindowDimensions();
  const { data: categories = [] } = useCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const productId = route.params?.productId;
  const isEditing = !!productId;
  const { data: existingProduct } = useProduct(productId);
  const t = useT();
  const isUrdu = useIsUrdu();
  const rowDirection = isUrdu ? 'row-reverse' : 'row';
  const textAlign = isUrdu ? 'right' : 'left';
  const MODES = [
    { key: 'QUANTITY', label: t('catalog.addProduct.modeQty') },
    { key: 'AREA', label: t('catalog.addProduct.modeArea') },
    { key: 'LENGTH', label: t('catalog.addProduct.modeLength') },
    { key: 'PACK', label: t('catalog.addProduct.modePack') },
    { key: 'LIQUID', label: t('catalog.addProduct.modeLiquid') },
    { key: 'WEIGHT', label: t('catalog.addProduct.modeWeight') },
  ];

  const [barcode, setBarcode] = useState(route.params?.barcode || '');
  const [looseBarcode, setLooseBarcode] = useState('');
  const [scanning, setScanning] = useState(null);
  const [name, setName] = useState('');
  const [image, setImage] = useState(null);
  const [selectedImageUri, setSelectedImageUri] = useState(null);
  const [processingImage, setProcessingImage] = useState(false);
  const processingImageRef = useRef(false);
  const [categoryId, setCategoryId] = useState(null);
  const [stockType, setStockType] = useState('QUANTITY');
  const typeChanged = isEditing && existingProduct && stockType !== existingProduct.stockType;
  const inventoryEditable = !isEditing || typeChanged;
  const [purchasePrice, setPurchasePrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [stockTutorialVisible, setStockTutorialVisible] = useState(false);
  const { data: stockTutorialImage } = useQuery({
    queryKey: ['stockModeTutorialImage', stockType],
    queryFn: () => stockModeTutorialImageRepository.get(stockType),
    initialData: () => stockModeTutorialImageRepository.get(stockType),
  });

  // Mode-specific fields
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('cm');
  const [sheetWidth, setSheetWidth] = useState('');
  const [sheetHeight, setSheetHeight] = useState('');
  const [packSize, setPackSize] = useState('');
  const [stockPacks, setStockPacks] = useState('');
  const [stockLooseUnits, setStockLooseUnits] = useState('');
  const [packPurchasePrice, setPackPurchasePrice] = useState('');
  const [packSalePrice, setPackSalePrice] = useState('');

  useEffect(() => {
    if (!isEditing || !existingProduct) return;
    setBarcode(existingProduct.barcode || '');
    setLooseBarcode(existingProduct.looseBarcode || '');
    setName(existingProduct.name || '');
    setImage(existingProduct.imageLocalUri || existingProduct.imageRemoteUrl || null);
    setSelectedImageUri(null);
    setCategoryId(existingProduct.categoryId || null);
    setStockType(existingProduct.stockType);
    const displayFactor = ['LIQUID', 'WEIGHT'].includes(existingProduct.stockType) ? 1000 : 1;
    setPurchasePrice(String((existingProduct.purchasePrice ?? 0) * displayFactor));
    setSalePrice(String((existingProduct.salePrice ?? 0) * displayFactor));
    setLowStockThreshold(existingProduct.lowStockThreshold == null ? '' : String(existingProduct.lowStockThreshold / displayFactor));
    setUnit(existingProduct.stockType === 'LIQUID' ? 'liter' : existingProduct.stockType === 'WEIGHT' ? 'kg' : 'cm');
    setSheetWidth(existingProduct.sheetWidthCm == null ? '' : String(existingProduct.sheetWidthCm));
    setSheetHeight(existingProduct.sheetHeightCm == null ? '' : String(existingProduct.sheetHeightCm));
    setQuantity(existingProduct.stockType === 'AREA'
      ? String(existingProduct.sheetAreaCm2 ? (existingProduct.stockAreaCm2 || 0) / existingProduct.sheetAreaCm2 : 0)
      : existingProduct.stockType === 'LENGTH'
        ? String(existingProduct.stockLengthCm || 0)
        : existingProduct.stockType === 'LIQUID'
          ? String((existingProduct.stockVolumeMl || 0) / 1000)
        : existingProduct.stockType === 'WEIGHT'
          ? String((existingProduct.stockWeightGrams || 0) / 1000)
        : String(existingProduct.stockQuantity || 0));
    setPackSize(existingProduct.packSize == null ? '' : String(existingProduct.packSize));
    setStockPacks(String(existingProduct.stockPacks || 0));
    setStockLooseUnits(String(existingProduct.stockLooseUnits || 0));
    setPackPurchasePrice(existingProduct.packPurchasePrice == null ? '' : String(existingProduct.packPurchasePrice));
    setPackSalePrice(existingProduct.packSalePrice == null ? '' : String(existingProduct.packSalePrice));
  }, [isEditing, existingProduct?.id]);

  useEffect(() => {
    adsService.preloadInterstitialAd();
  }, []);

  // Login/startup normally preloads these images. Retry when this screen is
  // reached so a slow login sync still completes before the guide is opened;
  // offline users continue using the local SQLite/file-system cache.
  useEffect(() => {
    syncStockModeTutorialImages().catch(() => {});
  }, []);

  async function handlePickImage() {
    if (processingImageRef.current || saving) return;
    processingImageRef.current = true;
    setProcessingImage(true);
    try {
      // Android's system photo picker does not need media-library permission.
      // Avoid launching an unnecessary permission activity before the picker.
      if (Platform.OS !== 'android') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setError(t('catalog.addProduct.errorPhotoPermission'));
          return;
        }
      }
      // Let the user adjust the selected image before it is compressed and
      // copied into app storage. Keep a square crop for the catalog thumbnails.
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });
      if (!result.canceled) {
        const asset = result.assets[0];
        const compressedUri = await compressProductImage(asset.uri, { width: asset.width, height: asset.height });
        if (selectedImageUri && selectedImageUri !== compressedUri) {
          deleteTemporaryProductImage(selectedImageUri);
        }
        setImage(compressedUri);
        setSelectedImageUri(compressedUri);
        setError(null);
      }
    } catch (pickError) {
      setError(
        pickError.message === 'PRODUCT_IMAGE_EXCEEDS_SIZE_LIMIT'
          ? t('catalog.addProduct.errorImageTooLarge')
          : t('catalog.addProduct.errorImageProcessing')
      );
    } finally {
      processingImageRef.current = false;
      setProcessingImage(false);
    }
  }

  async function handleSave() {
    if (saving || processingImageRef.current) return;
    if (!name.trim() || purchasePrice.trim() === '' || salePrice.trim() === '') {
      setError(t('catalog.addProduct.errorNameAndPrices'));
      return;
    }
    const validNonnegative = (value) => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0);
    const numericFields = [purchasePrice, salePrice, quantity, lowStockThreshold, stockPacks, stockLooseUnits, packPurchasePrice, packSalePrice];
    if (!numericFields.every(validNonnegative) || (stockType === 'PACK' && (!Number.isInteger(Number(packSize)) || Number(packSize) <= 0))) {
      setError(t('catalog.addProduct.errorInvalidNumbers'));
      return;
    }
    if (stockType === 'AREA' && (!sheetWidth || !sheetHeight)) {
      setError(t('catalog.addProduct.errorSheetDims'));
      return;
    }
    if (stockType === 'AREA' && (!(Number(sheetWidth) > 0) || !(Number(sheetHeight) > 0))) {
      setError(t('catalog.addProduct.errorInvalidNumbers'));
      return;
    }
    setError(null);
    setSaving(true);
    let persistedImageUri = null;
    try {
      let imageLocalUri = isEditing ? existingProduct?.imageLocalUri || null : null;
      if (selectedImageUri) {
        persistedImageUri = await persistCompressedProductImage(selectedImageUri);
        imageLocalUri = persistedImageUri;
      }
      const imageRemoteUrl = selectedImageUri
        ? null
        : isEditing ? existingProduct?.imageRemoteUrl || null : null;
      const options = {
        onSuccess: () => {
          deleteTemporaryProductImage(selectedImageUri);
          if (existingProduct?.imageLocalUri && existingProduct.imageLocalUri !== imageLocalUri) {
            deleteLocalProductImage(existingProduct.imageLocalUri);
          }
          setSaving(false);
          adsService.showInterstitialThenContinue(() => navigation.goBack());
        },
        onError: (cause) => {
          if (persistedImageUri) deleteLocalProductImage(persistedImageUri);
          setSaving(false);
          setError(t(cause?.message?.startsWith('barcode.') ? cause.message : 'catalog.addProduct.errorSaveFailed'));
        },
      };

      if (isEditing) {
        const normalized = normalizeProductFields({
          name,
          barcode,
          looseBarcode,
          imageLocalUri,
          imageRemoteUrl,
          categoryId,
          stockType,
          purchasePrice,
          salePrice,
          lowStockThreshold: lowStockThreshold || null,
          unit,
          quantity,
          sheetWidth,
          sheetHeight,
          packSize,
          stockPacks,
          stockLooseUnits,
          packPurchasePrice,
          packSalePrice,
        });
        updateProduct.mutate(
          productId,
          normalized,
          options
        );
      } else {
        createProduct.mutate(
          {
            name,
            barcode, looseBarcode,
            imageLocalUri,
            imageRemoteUrl,
            categoryId,
            stockType,
            purchasePrice,
            salePrice,
            lowStockThreshold: lowStockThreshold || null,
            unit,
            quantity,
            sheetWidth,
            sheetHeight,
            packSize,
            stockPacks,
            stockLooseUnits,
            packPurchasePrice,
            packSalePrice,
          },
          options
        );
      }
    } catch (saveError) {
      if (persistedImageUri) deleteLocalProductImage(persistedImageUri);
      setSaving(false);
      setError(
        saveError.message === 'PRODUCT_IMAGE_EXCEEDS_SIZE_LIMIT'
          ? t('catalog.addProduct.errorImageTooLarge')
          : t('catalog.addProduct.errorSaveFailed')
      );
    }
  }

  return (
    <AnimatedScreen>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}>
        <Header title={isEditing ? t('catalog.editProduct.title') : t('catalog.addProduct.title')} />

        <KeyboardAwareView>
          <KeyboardAwareScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl }}>
          <Pressable
            onPress={handlePickImage}
            disabled={processingImage || saving}
            accessibilityRole="button"
            accessibilityLabel={processingImage ? t('common.loading') : image ? t('catalog.addProduct.changePhoto') : t('catalog.addProduct.addPhotoOptional')}
            accessibilityState={{ busy: processingImage, disabled: processingImage || saving }}
            style={{ alignItems: 'center', marginBottom: spacing.sm, opacity: saving ? 0.65 : 1 }}
          >
            <View style={{ width: 88, height: 88 }}>
              <View
                style={[
                  {
                    width: 88,
                    height: 88,
                    borderRadius: radii.xl,
                    backgroundColor: colors.surface.card,
                    borderWidth: 1,
                    borderColor: colors.surface.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  },
                  elevation.xs,
                ]}
              >
                {image ? (
                  <Image source={{ uri: image }} style={{ width: 88, height: 88 }} resizeMode="cover" />
                ) : processingImage ? (
                  <ActivityIndicator size="small" color={colors.brand.primary} />
                ) : (
                  <Camera size={26} color={colors.ink.secondary} strokeWidth={1.6} />
                )}
                {processingImage && image ? (
                  <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15, 23, 42, 0.42)' }}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                ) : null}
              </View>
              <View
                style={{
                  position: 'absolute',
                  bottom: -2,
                  right: -2,
                  width: 28,
                  height: 28,
                  borderRadius: radii.pill,
                  backgroundColor: colors.brand.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderColor: colors.surface.bg,
                }}
              >
                {processingImage ? <ActivityIndicator size="small" color={colors.ink.onBrand} /> : <Pencil size={13} color={colors.ink.onBrand} strokeWidth={2} />}
              </View>
            </View>
            <Text style={[typography.caption, { color: colors.ink.secondary, marginTop: spacing.xs }]}>
              {processingImage ? t('common.loading') : image ? t('catalog.addProduct.changePhoto') : t('catalog.addProduct.addPhotoOptional')}
            </Text>
          </Pressable>

          <SimpleInput label={t('catalog.addProduct.productName')} value={name} onChangeText={setName} placeholder="Ceramic Floor Tile 60x60" textAlign={textAlign} />

          <SimpleInput label={t(stockType === 'PACK' ? 'barcode.pack' : 'barcode.label')} value={barcode} onChangeText={setBarcode} autoCapitalize="none" autoCorrect={false} maxLength={128} />
          <View style={{ flexDirection: rowDirection, gap: spacing.sm }}>
            <Button title={t('barcode.scan')} variant="outline" onPress={() => setScanning('barcode')} style={{ flex: 1 }} />
            <Button title={t('barcode.generate')} variant="outline" onPress={() => setBarcode(`AK${randomUUID().replace(/-/g, '').toUpperCase()}`)} style={{ flex: 1 }} />
          </View>
          {stockType === 'PACK' ? <>
            <SimpleInput label={t('barcode.loose')} value={looseBarcode} onChangeText={setLooseBarcode} autoCapitalize="none" autoCorrect={false} maxLength={128} />
            <Button title={t('barcode.scanLoose')} variant="outline" onPress={() => setScanning('loose')} />
          </> : null}

          {categories.length > 0 ? (
            <View>
              <Text style={[typography.label, { color: colors.ink.secondary, marginBottom: spacing.xs, textAlign }]}>{t('catalog.addProduct.category')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, flexDirection: isUrdu ? 'row-reverse' : 'row' }}>
                {categories.map((c) => (
                  <Chip
                    key={c.id}
                    label={c.name}
                    selected={c.id === categoryId}
                    onPress={() => setCategoryId(c.id === categoryId ? null : c.id)}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}

          <View>
            <View style={{ flexDirection: rowDirection, justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm }}>
              <Text numberOfLines={1} style={[typography.label, { color: colors.ink.secondary, textAlign, flexShrink: 1 }]}>{t('catalog.addProduct.stockMode')}</Text>
              <View style={{ flexDirection: rowDirection, alignItems: 'center', gap: spacing.xs }}>
                <Pressable
                  onPress={() => navigation.navigate('Calculator')}
                  accessibilityRole="button"
                  accessibilityLabel={t('nav.calculator')}
                  style={({ pressed }) => [
                    {
                      flexDirection: isUrdu ? 'row-reverse' : 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: spacing.xs,
                      minHeight: 34,
                      paddingHorizontal: spacing.sm,
                      borderRadius: radii.md,
                      borderWidth: 1.2,
                      borderColor: colors.brand.primary,
                      backgroundColor: pressed ? colors.brand.primary : colors.brand.accentLight,
                      transform: [{ scale: pressed ? 0.98 : 1 }],
                    },
                    elevation.xs,
                  ]}
                >
                  {({ pressed }) => <>
                    <CalculatorIcon size={15} color={pressed ? colors.ink.onBrand : colors.brand.primary} strokeWidth={2} />
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[typography.caption, { color: pressed ? colors.ink.onBrand : colors.brand.primary, fontSize: 11 }]}>{t('nav.calculator')}</Text>
                  </>}
                </Pressable>
                <Pressable
                  onPress={() => setStockTutorialVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel={t('catalog.addProduct.learnHowToUse')}
                  style={({ pressed }) => [
                    {
                      flexDirection: isUrdu ? 'row-reverse' : 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: spacing.xs,
                      minHeight: 34,
                      paddingHorizontal: spacing.sm,
                      borderRadius: radii.md,
                      borderWidth: 1.2,
                      borderColor: colors.brand.primary,
                      backgroundColor: pressed ? colors.brand.primary : colors.brand.accentLight,
                      transform: [{ scale: pressed ? 0.98 : 1 }],
                    },
                    elevation.xs,
                  ]}
                >
                  {({ pressed }) => <>
                    <PlayCircle size={15} color={pressed ? colors.ink.onBrand : colors.brand.primary} strokeWidth={2} />
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[typography.caption, { color: pressed ? colors.ink.onBrand : colors.brand.primary, fontSize: 11 }]}>{t('catalog.addProduct.learn')}</Text>
                  </>}
                </Pressable>
              </View>
            </View>
            <View style={{ flexDirection: rowDirection, flexWrap: 'wrap', gap: spacing.xs }}>
              {MODES.map((m) => (
                <Chip
                  key={m.key}
                  label={m.label}
                  selected={m.key === stockType}
                  onPress={() => { setStockType(m.key); setUnit(m.key === 'LIQUID' ? 'liter' : m.key === 'WEIGHT' ? 'kg' : m.key === 'AREA' ? 'feet' : m.key === 'LENGTH' ? 'meter' : 'cm'); }}
                  style={{ alignItems: 'center' }}
                />
              ))}
            </View>
          </View>

          <Modal visible={stockTutorialVisible} transparent animationType="fade" onRequestClose={() => setStockTutorialVisible(false)}>
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg, backgroundColor: colors.surface.overlay }}>
              <View style={{ width: '100%', height: screenHeight * 0.85, maxHeight: '85%', backgroundColor: colors.surface.card, borderRadius: radii.xl, padding: spacing.lg, gap: spacing.md }}>
                <View style={{ flexDirection: rowDirection, alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={[typography.h3, { color: colors.ink.primary, flex: 1, textAlign }]}>{MODES.find((mode) => mode.key === stockType)?.label}</Text>
                  <Pressable onPress={() => setStockTutorialVisible(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('common.close')}>
                    <X size={22} color={colors.ink.secondary} />
                  </Pressable>
                </View>
                <View style={{ flex: 1, minHeight: 0, borderRadius: radii.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface.raised }}>
                  {stockTutorialImage?.localUri || stockTutorialImage?.remoteUrl ? (
                    <Image source={{ uri: stockTutorialImage.localUri || stockTutorialImage.remoteUrl }} style={{ width: '100%', height: '100%' }} resizeMode="contain" accessibilityLabel={MODES.find((mode) => mode.key === stockType)?.label} />
                  ) : (
                    <Text style={[typography.body, { color: colors.ink.secondary, textAlign: 'center', padding: spacing.lg }]}>{t('catalog.addProduct.stockTutorialImagePending')}</Text>
                  )}
                </View>
                <Button title={t('catalog.addProduct.watchFullTutorial')} onPress={() => {
                  setStockTutorialVisible(false);
                  navigation.navigate('SettingsStack', { screen: 'TutorialWebPage' });
                }} />
              </View>
            </View>
          </Modal>

          {isEditing && !typeChanged ? <Text style={[typography.caption, { color: colors.ink.secondary, textAlign }]}>{t('catalog.editProduct.stockHint')}</Text> : null}

          {stockType === 'AREA' && (
            <View style={{ backgroundColor: colors.brand.accentLight + '1F', borderRadius: radii.md, padding: spacing.md, gap: spacing.sm }}>
              <Text style={[typography.label, { color: colors.brand.accentDark, letterSpacing: 0.5, textAlign }]}>{t('catalog.addProduct.areaFields')}</Text>
              <View style={{ flexDirection: rowDirection, gap: spacing.sm }}>
                <SimpleInput label={t('catalog.addProduct.width')} value={sheetWidth} onChangeText={setSheetWidth} placeholder="60" keyboardType="numeric" editable={inventoryEditable} style={{ flex: 1 }} />
                <SimpleInput label={t('catalog.addProduct.height')} value={sheetHeight} onChangeText={setSheetHeight} placeholder="60" keyboardType="numeric" editable={inventoryEditable} style={{ flex: 1 }} />
              </View>
              <UnitPicker unit={unit} setUnit={setUnit} options={['cm', 'inch', 'feet', 'meter']} disabled={!inventoryEditable} />
              <SimpleInput label={t('catalog.addProduct.sheetsInStock')} value={quantity} onChangeText={setQuantity} placeholder="e.g. 40" keyboardType="numeric" editable={inventoryEditable} textAlign={textAlign} />
            </View>
          )}

          {stockType === 'LENGTH' && (
            <View style={{ backgroundColor: colors.brand.primary + '14', borderRadius: radii.md, padding: spacing.md, gap: spacing.sm }}>
              <Text style={[typography.label, { color: colors.brand.primary, letterSpacing: 0.5, textAlign }]}>{t('catalog.addProduct.lengthFields')}</Text>
              <SimpleInput label={t('catalog.addProduct.currentStock')} value={quantity} onChangeText={setQuantity} placeholder="86" keyboardType="numeric" editable={inventoryEditable} textAlign={textAlign} />
              <UnitPicker unit={unit} setUnit={setUnit} options={['cm', 'meter', 'feet', 'inch']} disabled={!inventoryEditable} />
            </View>
          )}

          {stockType === 'PACK' && (
            <View style={{ gap: spacing.sm }}>
              <View style={{ backgroundColor: colors.brand.accentLight + '1F', borderRadius: radii.md, borderWidth: 1, borderColor: colors.surface.border, padding: spacing.md, gap: spacing.sm }}>
                <Text style={[typography.label, { color: colors.brand.accentDark, letterSpacing: 0.5, textAlign }]}>{t('catalog.addProduct.packFields')}</Text>
                <SimpleInput label={t('catalog.addProduct.unitsPerPack')} value={packSize} onChangeText={setPackSize} placeholder="6" keyboardType="numeric" editable={inventoryEditable} textAlign={textAlign} />
                <View style={{ flexDirection: rowDirection, gap: spacing.sm }}>
                  <SimpleInput label={t('catalog.addProduct.unitPurchasePrice')} value={purchasePrice} onChangeText={setPurchasePrice} placeholder="Rs" keyboardType="numeric" style={{ flex: 1 }} />
                  <SimpleInput label={t('catalog.addProduct.unitSalePrice')} value={salePrice} onChangeText={setSalePrice} placeholder="Rs" keyboardType="numeric" style={{ flex: 1 }} />
                </View>
                <View style={{ flexDirection: rowDirection, gap: spacing.sm }}>
                  <SimpleInput label={t('catalog.addProduct.fullPackPurchasePriceOptional')} value={packPurchasePrice} onChangeText={setPackPurchasePrice} placeholder="Rs" keyboardType="numeric" style={{ flex: 1 }} />
                  <SimpleInput label={t('catalog.addProduct.fullPackSalePriceOptional')} value={packSalePrice} onChangeText={setPackSalePrice} placeholder="Rs" keyboardType="numeric" style={{ flex: 1 }} />
                </View>
              </View>
              <Text style={[typography.caption, { color: colors.ink.secondary, textAlign }]}>{t('catalog.addProduct.packStockHint')}</Text>
              <View style={{ flexDirection: rowDirection, gap: spacing.sm }}>
                <SimpleInput label={t('catalog.addProduct.fullPacksInStock')} value={stockPacks} onChangeText={setStockPacks} placeholder="3" keyboardType="numeric" editable={inventoryEditable} style={{ flex: 1 }} />
                <SimpleInput label={t('catalog.addProduct.looseUnitsInStock')} value={stockLooseUnits} onChangeText={setStockLooseUnits} placeholder="8" keyboardType="numeric" editable={inventoryEditable} style={{ flex: 1 }} />
              </View>
            </View>
          )}

          {stockType === 'QUANTITY' && (
            <SimpleInput label={t('catalog.addProduct.currentStock')} value={quantity} onChangeText={setQuantity} placeholder="e.g. 50" keyboardType="numeric" editable={inventoryEditable} textAlign={textAlign} />
          )}

          {stockType === 'LIQUID' && (
            <View style={{ backgroundColor: colors.brand.primary + '14', borderRadius: radii.md, padding: spacing.md, gap: spacing.sm }}>
              <Text style={[typography.label, { color: colors.brand.primary, letterSpacing: 0.5, textAlign }]}>{t('catalog.addProduct.liquidFields')}</Text>
              <SimpleInput label={t('catalog.addProduct.liquidStock')} value={quantity} onChangeText={setQuantity} placeholder="e.g. 250" keyboardType="decimal-pad" editable={inventoryEditable} textAlign={textAlign} />
              <UnitPicker unit={unit} setUnit={setUnit} options={['liter', 'ml']} disabled={!inventoryEditable} />
            </View>
          )}

          {stockType === 'WEIGHT' && (
            <View style={{ backgroundColor: colors.brand.primary + '14', borderRadius: radii.md, padding: spacing.md, gap: spacing.sm }}>
              <Text style={[typography.label, { color: colors.brand.primary, letterSpacing: 0.5, textAlign }]}>{t('catalog.addProduct.weightFields')}</Text>
              <SimpleInput label={t('catalog.addProduct.weightStock')} value={quantity} onChangeText={setQuantity} placeholder="e.g. 25" keyboardType="decimal-pad" editable={inventoryEditable} textAlign={textAlign} />
              <UnitPicker unit={unit} setUnit={setUnit} options={['kg', 'g']} disabled={!inventoryEditable} />
            </View>
          )}

          {stockType !== 'PACK' ? <View style={{ flexDirection: rowDirection, gap: spacing.sm }}>
            <SimpleInput
              label={`${t('catalog.addProduct.purchasePrice')}${['AREA', 'LENGTH', 'LIQUID', 'WEIGHT'].includes(stockType) ? ` (${t('catalog.addProduct.perUnit').replace('{unit}', unit)})` : ''}`}
              value={purchasePrice}
              onChangeText={setPurchasePrice}
              placeholder="Rs"
              keyboardType="numeric"
              style={{ flex: 1 }}
            />
            <SimpleInput
              label={`${t('catalog.addProduct.salePrice')}${['AREA', 'LENGTH', 'LIQUID', 'WEIGHT'].includes(stockType) ? ` (${t('catalog.addProduct.perUnit').replace('{unit}', unit)})` : ''}`}
              value={salePrice}
              onChangeText={setSalePrice}
              placeholder="Rs"
              keyboardType="numeric"
              style={{ flex: 1 }}
            />
          </View> : null}
          {stockType !== 'PACK' ? <Text style={[typography.caption, { color: colors.ink.secondary, textAlign }]}>{t('catalog.addProduct.salePriceHint')}</Text> : null}

          <SimpleInput
            label={`${t('catalog.addProduct.lowStockThresholdOptional')}${stockType === 'AREA' ? ` (${unit}²)` : ['LENGTH', 'LIQUID', 'WEIGHT'].includes(stockType) ? ` (${unit})` : ''}`}
            value={lowStockThreshold}
            onChangeText={setLowStockThreshold}
            placeholder="e.g. 10"
            keyboardType="numeric"
            textAlign={textAlign}
          />

          {error ? <Text style={[typography.caption, { color: colors.semantic.danger, textAlign }]}>{error}</Text> : null}
          </KeyboardAwareScrollView>

          <View style={{ padding: spacing.lg }}>
            <Button title={isEditing ? t('catalog.editProduct.save') : t('catalog.addProduct.saveProduct')} onPress={handleSave} loading={saving} disabled={processingImage} />
          </View>
        </KeyboardAwareView>
      </SafeAreaView>
      <BarcodeScanner visible={!!scanning} onClose={() => setScanning(null)} onScan={(code) => scanning === 'loose' ? setLooseBarcode(code) : setBarcode(code)} />
    </AnimatedScreen>
  );
}

function UnitPicker({ unit, setUnit, options, disabled = false }) {
  const { colors, radii, typography, spacing } = useTheme();
  const isUrdu = useIsUrdu();
  return (
    <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', gap: spacing.xs }}>
      {options.map((opt) => {
        const selected = opt === unit;
        return (
          <Pressable
            key={opt}
            onPress={() => { if (!disabled) setUnit(opt); }}
            disabled={disabled}
            style={{
              paddingHorizontal: spacing.sm,
              paddingVertical: 4,
              borderRadius: radii.sm,
              backgroundColor: selected ? colors.brand.primary : colors.surface.bg,
              borderWidth: 1,
              borderColor: selected ? colors.brand.primary : colors.surface.border,
              opacity: disabled && !selected ? 0.4 : 1,
            }}
          >
            <Text style={[typography.caption, { color: selected ? colors.ink.onBrand : colors.ink.secondary }]}>{opt}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
