import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Download, FileText, Globe2, ShieldCheck, UserRoundX } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Header } from '../../components/ui/Header';
import { Card } from '../../components/ui/Card';
import { ListRow } from '../../components/ui/ListRow';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { useTheme } from '../../theme';
import { useT, useIsUrdu } from '../../store/languageStore';

export default function LegalPrivacy() {
  const navigation = useNavigation();
  const { colors, radii, typography, spacing } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();
  const textAlign = isUrdu ? 'right' : 'left';
  const direction = isUrdu ? 'row-reverse' : 'row';
  const rows = [
    { key: 'privacy', title: t('auth.register3.privacyPolicy'), subtitle: t('settings.about.viewOnline'), icon: ShieldCheck, onPress: () => navigation.navigate('LegalWebPage', { page: 'privacy' }) },
    { key: 'terms', title: t('auth.register3.termsOfService'), subtitle: t('settings.about.viewOnline'), icon: FileText, onPress: () => navigation.navigate('LegalWebPage', { page: 'terms' }) },
    { key: 'delete', title: t('settings.about.deleteAccount'), subtitle: t('settings.about.deleteAccountDesc'), icon: UserRoundX, danger: true, onPress: () => navigation.navigate('LegalWebPage', { page: 'deleteAccount' }) },
    { key: 'center', title: t('settings.about.legalCenter'), subtitle: t('settings.about.legalCenterDesc'), icon: Globe2, onPress: () => navigation.navigate('LegalWebPage', { page: 'home' }) },
  ];
  return <AnimatedScreen><SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}><Header title={t('settings.legalPrivacy')} subtitle={t('settings.legalPrivacyDesc')} /><ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: spacing.lg }}><Text style={[typography.body, { color: colors.ink.secondary, textAlign }]}>{t('settings.legalPrivacyIntro')}</Text><View><SectionHeader title={t('settings.legalDocuments')} style={{ flexDirection: direction }} /><Card bordered={false} style={{ padding: 4 }}>{rows.map((row) => <ListRow key={row.key} onPress={row.onPress} style={{ flexDirection: direction, paddingVertical: 11 }} leading={<View style={{ width: 40, height: 40, borderRadius: radii.md, backgroundColor: row.danger ? colors.semantic.dangerBg : colors.brand.primary + '1A', alignItems: 'center', justifyContent: 'center' }}><row.icon size={19} color={row.danger ? colors.semantic.danger : colors.brand.primary} strokeWidth={1.8} /></View>} title={row.title} subtitle={row.subtitle} titleStyle={{ textAlign, color: row.danger ? colors.semantic.danger : colors.ink.primary }} subtitleStyle={{ textAlign }} showChevron />)}</Card></View><View><SectionHeader title={t('settings.yourData')} style={{ flexDirection: direction }} /><Card bordered={false} style={{ padding: 4 }}><ListRow onPress={() => navigation.navigate('PrivacyDataControl')} style={{ flexDirection: direction, paddingVertical: 11 }} leading={<View style={{ width: 40, height: 40, borderRadius: radii.md, backgroundColor: colors.brand.primary + '1A', alignItems: 'center', justifyContent: 'center' }}><Download size={19} color={colors.brand.primary} strokeWidth={1.8} /></View>} title={t('settings.profile.privacyData')} subtitle={t('settings.profile.privacyDataDesc')} titleStyle={{ textAlign }} subtitleStyle={{ textAlign }} showChevron /></Card></View></ScrollView></SafeAreaView></AnimatedScreen>;
}
