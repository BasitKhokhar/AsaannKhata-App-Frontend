import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Header } from '../../components/ui/Header';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { KeyboardAwareScrollView, KeyboardAwareView } from '../../components/ui/KeyboardAware';
import { useTheme } from '../../theme';
import { useCreateShop, useShops, useUpdateShop } from '../../hooks/useShops';
import { shopTypesApi } from '../../services/shopTypesApi';
import { useT, useIsUrdu, useLanguageStore } from '../../store/languageStore';
import { compressShopLogo, deleteShopLogo, persistShopLogo } from '../../services/shopLogoImages';

export default function AddShop() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors, radii, typography, spacing } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();
  const language = useLanguageStore((s) => s.lang);
  const rowDirection = isUrdu ? 'row-reverse' : 'row';
  const textAlign = isUrdu ? 'right' : 'left';
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [shopTypeCode, setShopTypeCode] = useState('');
  const [logoAsset, setLogoAsset] = useState(null);
  const [compressingLogo, setCompressingLogo] = useState(false);
  const [error, setError] = useState(null);
  const createShop = useCreateShop();
  const updateShop = useUpdateShop();
  const { data: shops = [] } = useShops();
  const editingShop = route.params?.shopId ? shops.find((shop) => String(shop.id) === String(route.params.shopId)) : null;
  const isEditing = !!route.params?.shopId;

  useEffect(() => {
    if (!editingShop) return;
    setName(editingShop.name || '');
    setAddress(editingShop.address || '');
    setPhone(editingShop.phone || '');
    setShopTypeCode(editingShop.shopTypeCode || '');
  }, [editingShop?.id]);

  const { data: shopTypesData } = useQuery({ queryKey: ['shopTypes'], queryFn: shopTypesApi.list });
  const shopTypes = Array.isArray(shopTypesData) ? shopTypesData : shopTypesData?.shopTypes || [];

  async function pickLogo() {
    if (compressingLogo) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [1, 1] });
    const asset = result.assets?.[0];
    if (result.canceled || !asset?.uri) return;

    setCompressingLogo(true);
    try {
      const compressedUri = await compressShopLogo(asset.uri);
      const persistedUri = await persistShopLogo(compressedUri);
      if (logoAsset?.uri && logoAsset.uri !== editingShop?.logoLocalUri) deleteShopLogo(logoAsset.uri);
      setLogoAsset({ ...asset, uri: persistedUri, fileName: 'shop-logo.jpg', mimeType: 'image/jpeg' });
      setError(null);
    } catch (logoError) {
      setError(t(isEditing ? 'home.addShop.updateError' : 'home.addShop.genericError'));
    } finally {
      setCompressingLogo(false);
    }
  }

  function handleSubmit() {
    if (compressingLogo) return;
    if (isEditing && !editingShop) return;
    if (!name || (!isEditing && !shopTypeCode)) {
      setError(t('auth.register2.errorRequired'));
      return;
    }
    setError(null);
    const mutation = isEditing ? updateShop : createShop;
    const payload = isEditing
      ? {
          id: editingShop.id,
          name,
          address,
          phone,
          logoLocalUri: logoAsset?.uri || editingShop.logoLocalUri || null,
          logoRemoteUrl: logoAsset ? null : editingShop.logoRemoteUrl || null,
        }
      : { name, address, phone, shopTypeCode, logoAsset };
    mutation.mutate(payload, { onSuccess: () => navigation.goBack() });
  }

  const activeMutation = isEditing ? updateShop : createShop;
  const submitError = error || (activeMutation.isError ? activeMutation.error?.response?.data?.message || t(isEditing ? 'home.addShop.updateError' : 'home.addShop.genericError') : null);
  const logoUri = logoAsset?.uri || editingShop?.logoLocalUri || editingShop?.logoRemoteUrl;

  return (
    <AnimatedScreen>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}>
        <Header title={t(isEditing ? 'home.addShop.editTitle' : 'home.addShop.title')} />

        <KeyboardAwareView>
          <KeyboardAwareScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl }}>
          <TextField label={t('home.addShop.shopName')} value={name} onChangeText={setName} placeholder="Noor Hardware" style={{ textAlign }} />
          <TextField label={t('home.addShop.addressOptional')} value={address} onChangeText={setAddress} placeholder="Johar Town, Lahore" style={{ textAlign }} />
          <TextField label={t('home.addShop.phoneOptional')} value={phone} onChangeText={setPhone} placeholder="+92 300 1234567" keyboardType="phone-pad" style={{ textAlign }} />

          <Pressable onPress={pickLogo} disabled={compressingLogo} style={{ flexDirection: rowDirection, alignItems: 'center', gap: spacing.md, opacity: compressingLogo ? 0.7 : 1 }}>
            {compressingLogo ? (
              <View style={{ width: 48, height: 48, borderRadius: radii.md, backgroundColor: colors.surface.border, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="small" color={colors.brand.primary} />
              </View>
            ) : logoUri ? (
              <Image source={{ uri: logoUri }} style={{ width: 48, height: 48, borderRadius: radii.md }} />
            ) : (
              <View style={{ width: 48, height: 48, borderRadius: radii.md, backgroundColor: colors.surface.border, alignItems: 'center', justifyContent: 'center' }} />
            )}
            <Text style={[typography.bodyMedium, { color: colors.brand.primary }]}>{compressingLogo ? t('auth.register2.processingLogo') : t('auth.register2.addLogo')}</Text>
          </Pressable>

          {!isEditing ? <>
          <Text style={[typography.label, { color: colors.ink.secondary, marginTop: spacing.xs, textAlign }]}>{t('auth.register2.shopType')}</Text>
          {!shopTypesData ? (
            <ActivityIndicator color={colors.brand.primary} />
          ) : (
            <View style={{ flexDirection: rowDirection, flexWrap: 'wrap', gap: spacing.sm }}>
              {shopTypes.map((type) => {
                const selected = type.code === shopTypeCode;
                return (
                  <Pressable
                    key={type.code}
                    onPress={() => setShopTypeCode(type.code)}
                    style={{
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      borderRadius: radii.pill,
                      borderWidth: selected ? 1.5 : 1,
                      borderColor: selected ? colors.brand.primary : colors.surface.border,
                      backgroundColor: selected ? colors.brand.primary + '1F' : 'transparent',
                    }}
                  >
                    <Text style={[typography.caption, { color: selected ? colors.brand.primary : colors.ink.secondary, fontWeight: selected ? '700' : '400' }]}>
                      {(isUrdu && type.labelUrdu) || (language === 'hi' && type.labelHindi) || type.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          </> : null}

          {submitError ? <Text style={[typography.caption, { color: colors.semantic.danger, textAlign }]}>{submitError}</Text> : null}
          </KeyboardAwareScrollView>

          <View style={{ padding: spacing.lg }}>
            <Button title={t(isEditing ? 'home.addShop.updateShop' : 'home.addShop.saveShop')} onPress={handleSubmit} loading={activeMutation.isPending} disabled={compressingLogo} />
          </View>
        </KeyboardAwareView>
      </SafeAreaView>
    </AnimatedScreen>
  );
}
