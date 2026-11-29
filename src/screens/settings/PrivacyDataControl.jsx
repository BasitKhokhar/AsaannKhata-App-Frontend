import React, { useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, Text, View } from 'react-native';
import { CheckCircle2, Download, ShieldCheck } from 'lucide-react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Header } from '../../components/ui/Header';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../theme';
import { useT, useIsUrdu } from '../../store/languageStore';
import { authApi } from '../../services/authApi';
import { showToast } from '../../store/toastStore';

export default function PrivacyDataControl() {
  const { colors, typography, spacing, radii } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();
  const [isExporting, setIsExporting] = useState(false);
  const align = isUrdu ? 'right' : 'left';
  const direction = isUrdu ? 'row-reverse' : 'row';

  async function downloadData() {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const data = await authApi.exportData();
      const json = JSON.stringify(data, null, 2);
      const fileName = `asaankhata-my-data-${new Date().toISOString().slice(0, 10)}.json`;

      if (Platform.OS === 'android') {
        const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (permission.granted) {
          const uri = await FileSystem.StorageAccessFramework.createFileAsync(permission.directoryUri, fileName, 'application/json');
          await FileSystem.writeAsStringAsync(uri, json, { encoding: FileSystem.EncodingType.UTF8 });
          showToast(t('settings.profile.dataDownloaded'), 'success');
          return;
        }
      }

      const uri = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(uri, json, { encoding: FileSystem.EncodingType.UTF8 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: t('settings.profile.saveData'), UTI: 'public.json' });
        showToast(t('settings.profile.dataReady'), 'success');
      } else {
        showToast(`${t('settings.profile.dataSaved')} ${fileName}`, 'success');
      }
    } catch (error) {
      if (__DEV__) console.warn('Data export failed:', error?.message);
      showToast(t('settings.profile.dataExportFailed'), 'danger');
    } finally {
      setIsExporting(false);
    }
  }

  const included = [
    t('settings.profile.exportAccount'),
    t('settings.profile.exportCatalog'),
    t('settings.profile.exportSales'),
    t('settings.profile.exportBilling'),
  ];

  return (
    <AnimatedScreen>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}>
        <Header title={t('settings.profile.privacyData')} subtitle={t('settings.profile.privacyDataDesc')} />
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: spacing.lg }}>
          <Text style={[typography.body, { color: colors.ink.secondary, textAlign: align }]}>{t('settings.profile.privacyIntro')}</Text>
          <Card style={{ gap: spacing.md }}>
            <View style={{ alignItems: 'center', gap: spacing.sm }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.brand.primary + '1A', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldCheck size={30} color={colors.brand.primary} />
              </View>
              <Text style={[typography.h3, { color: colors.ink.primary, textAlign: 'center' }]}>{t('settings.profile.downloadDataTitle')}</Text>
              <Text style={[typography.body, { color: colors.ink.secondary, textAlign: 'center' }]}>{t('settings.profile.downloadDataDesc')}</Text>
            </View>
            <View style={{ gap: spacing.sm }}>
              {included.map((item) => <View key={item} style={{ flexDirection: direction, alignItems: 'center', gap: spacing.sm }}><CheckCircle2 size={17} color={colors.brand.primary} /><Text style={[typography.body, { color: colors.ink.primary, flex: 1, textAlign: align }]}>{item}</Text></View>)}
            </View>
            <Button title={isExporting ? t('settings.profile.preparingData') : t('settings.profile.downloadData')} onPress={downloadData} loading={isExporting} icon={isExporting ? <ActivityIndicator color={colors.ink.onBrand} /> : <Download size={18} color={colors.ink.onBrand} />} />
            <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: align }]}>{t('settings.profile.exportNote')}</Text>
          </Card>
        </ScrollView>
      </SafeAreaView>
    </AnimatedScreen>
  );
}
