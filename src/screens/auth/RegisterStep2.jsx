import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Check, LockKeyhole, Store, UserRound } from 'lucide-react-native';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { RegisterWizardHeader } from './RegisterWizardHeader';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { KeyboardAwareScrollView, KeyboardAwareView } from '../../components/ui/KeyboardAware';
import { useTheme } from '../../theme';
import { useRegisterStore } from '../../store/registerStore';
import { useRegisterMutation } from '../../hooks/useAuth';
import { useT, useIsUrdu } from '../../store/languageStore';

function FormSection({ icon: Icon, title, description, children }) {
  const { colors, radii, typography, spacing } = useTheme();
  const isUrdu = useIsUrdu();
  return (
    <View style={{ padding: spacing.md, gap: spacing.md, borderWidth: 1, borderColor: colors.surface.border, backgroundColor: colors.surface.raised, borderRadius: radii.lg }}>
      <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ width: 38, height: 38, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand.primary + '12' }}>
          <Icon size={19} color={colors.brand.primary} strokeWidth={1.9} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[typography.label, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{title}</Text>
          <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left' }]}>{description}</Text>
        </View>
      </View>
      <View style={{ gap: spacing.md }}>{children}</View>
    </View>
  );
}

export default function RegisterStep2() {
  const navigation = useNavigation();
  const { colors, radii, typography, spacing } = useTheme();
  const store = useRegisterStore();
  const t = useT();
  const isUrdu = useIsUrdu();
  const [shopName, setShopName] = useState(store.shopName);
  const [shopAddress, setShopAddress] = useState(store.shopAddress);
  const [shopPhone, setShopPhone] = useState(store.shopPhone);
  const [name, setName] = useState(store.name);
  const [email, setEmail] = useState(store.email);
  const [phone, setPhone] = useState(store.phone);
  const [password, setPassword] = useState(store.password);
  const [confirmPassword, setConfirmPassword] = useState(store.confirmPassword);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState(null);
  const register = useRegisterMutation();

  async function submit() {
    if (!shopName.trim()) {
      setError(t('auth.shopDetails.nameRequired'));
      return;
    }
    if (!name.trim() || !email.trim() || !password) {
      setError(t('auth.register1.errorRequired'));
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setError(t('auth.register1.errorPasswordLength'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.register1.errorPasswordMismatch'));
      return;
    }
    if (!agreed) {
      setError(t('auth.register3.errorAgree'));
      return;
    }

    setError(null);
    store.setFields({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      confirmPassword,
      shopName: shopName.trim(),
      shopAddress: shopAddress.trim(),
      shopPhone: shopPhone.trim(),
    });

    try {
      await register.mutateAsync({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        password,
        shopTypeCode: store.shopTypeCode,
        shopName: shopName.trim(),
        shopAddress: shopAddress.trim() || undefined,
        shopPhone: shopPhone.trim() || undefined,
        themePreset: store.themePreset || undefined,
      });
      store.reset();
    } catch (submitError) {
      const responseData = submitError?.response?.data;
      const responseMessage = typeof responseData?.message === 'string' ? responseData.message : null;

      if (responseMessage && /12\s*[-–]\s*128/i.test(responseMessage)) {
        setError(t('auth.register1.errorPasswordLength'));
        return;
      }

      setError(responseMessage || t('auth.register3.genericError'));
    }
  }

  return (
    <AnimatedScreen>
      <SafeAreaView style={{ flex: 1 }}>
        <RegisterWizardHeader step={1} />
        <KeyboardAwareView>
          <KeyboardAwareScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
            <Text style={[typography.body, { color: colors.ink.secondary, lineHeight: 21, textAlign: isUrdu ? 'right' : 'left' }]}>
              {t('auth.register.detailsIntro')}
            </Text>

            <FormSection icon={Store} title={t('auth.register.shopSection')} description={t('auth.register.shopSectionHint')}>
              <TextField fieldHeight={54} label={t('auth.register2.shopName')} value={shopName} onChangeText={setShopName} placeholder={t('auth.shopDetails.namePlaceholder')} returnKeyType="next" />
              <TextField label={t('auth.shopDetails.address')} value={shopAddress} onChangeText={setShopAddress} placeholder={t('auth.shopDetails.addressPlaceholder')} multiline style={{ minHeight: 64 }} />
              <TextField fieldHeight={54} label={t('auth.shopDetails.phone')} value={shopPhone} onChangeText={setShopPhone} keyboardType="phone-pad" placeholder={t('auth.shopDetails.phonePlaceholder')} />
            </FormSection>

            <FormSection icon={UserRound} title={t('auth.register.personalSection')} description={t('auth.register.personalSectionHint')}>
              <TextField fieldHeight={54} label={t('auth.register1.fullName')} value={name} onChangeText={setName} placeholder={t('auth.account.namePlaceholder')} returnKeyType="next" />
              <TextField fieldHeight={54} label={t('auth.register1.email')} value={email} onChangeText={setEmail} placeholder={t('auth.account.emailPlaceholder')} autoCapitalize="none" keyboardType="email-address" returnKeyType="next" />
              <TextField fieldHeight={54} label={t('auth.register1.phone')} value={phone} onChangeText={setPhone} placeholder={t('auth.shopDetails.phonePlaceholder')} keyboardType="phone-pad" />
              <TextField fieldHeight={54} label={t('auth.register1.password')} value={password} onChangeText={setPassword} placeholder={t('auth.account.passwordPlaceholder')} secureTextEntry />
              <TextField fieldHeight={54} label={t('auth.register1.confirmPassword')} value={confirmPassword} onChangeText={setConfirmPassword} placeholder={t('auth.account.confirmPlaceholder')} secureTextEntry />
            </FormSection>

            <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs }}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => setAgreed((value) => !value)} hitSlop={8} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 19, height: 19, borderRadius: radii.sm / 2, borderWidth: 1.5, borderColor: agreed ? colors.brand.primary : colors.surface.border, backgroundColor: agreed ? colors.brand.primary : colors.surface.raised, alignItems: 'center', justifyContent: 'center' }}>
                  {agreed ? <Check size={13} color={colors.ink.onBrand} strokeWidth={2.4} /> : null}
                </View>
              </Pressable>
              <Text style={[typography.caption, { color: colors.ink.secondary, flex: 1, textAlign: isUrdu ? 'right' : 'left', lineHeight: 19 }]}>
                {t('auth.register3.agreePrefix')}{' '}
                <Text style={{ color: colors.brand.primary, textDecorationLine: 'underline' }} onPress={() => navigation.navigate('LegalWebPage', { page: 'terms' })}>{t('auth.register3.termsOfService')}</Text>
                {' '}{t('auth.register3.and')}{' '}
                <Text style={{ color: colors.brand.primary, textDecorationLine: 'underline' }} onPress={() => navigation.navigate('LegalWebPage', { page: 'privacy' })}>{t('auth.register3.privacyPolicy')}</Text>
              </Text>
            </View>

            {error ? <Text accessibilityRole="alert" style={[typography.caption, { color: colors.semantic.danger, textAlign: isUrdu ? 'right' : 'left' }]}>{error}</Text> : null}
          </KeyboardAwareScrollView>
          <View style={{ padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.xs }}>
            <Button title={t('auth.register3.createAccount')} onPress={submit} loading={register.isPending} />
            <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xs }}>
              <LockKeyhole size={13} color={colors.ink.secondary} />
              <Text style={[typography.caption, { color: colors.ink.secondary }]}>{t('auth.register.accountPrivacyNote')}</Text>
            </View>
          </View>
        </KeyboardAwareView>
      </SafeAreaView>
    </AnimatedScreen>
  );
}
