import React, { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Database, Trash2 } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Header } from '../../components/ui/Header';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useTheme } from '../../theme';
import { useT, useIsUrdu } from '../../store/languageStore';
import { showConfirm } from '../../store/confirmStore';
import { showToast } from '../../store/toastStore';
import { clearAllLocalBusinessData } from '../../db/clearLocalData';
import { useSyncStore } from '../../store/syncStore';

const localQueryRoots = new Set([
  'bill', 'bills', 'categories', 'customer', 'customers', 'dashboardStats',
  'expenses', 'product', 'products', 'profitMarginTrend', 'receiptProfile',
  'salesByCategory', 'salesByProduct', 'salesReport', 'salesTrend',
  'stockTransactions', 'syncStatus',
]);

export default function LocalDataManagement() {
  const { colors, typography, spacing, radii } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState(false);
  const isSyncing = useSyncStore((s) => s.isSyncing);

  async function handleDelete() {
    if (isDeleting) return;
    if (isSyncing) { showToast(t('settings.deleteLocalDataSyncInProgress'), 'warning'); return; }
    const confirmed = await showConfirm({
      title: t('settings.deleteLocalDataConfirmTitle'),
      message: t('settings.deleteLocalDataConfirmMessage'),
      confirmLabel: t('settings.deleteLocalDataConfirmAction'),
      cancelLabel: t('common.cancel'),
      isUrgent: true,
      icon: <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.semantic.dangerBg, alignItems: 'center', justifyContent: 'center' }}><Trash2 size={25} color={colors.semantic.danger} /></View>,
    });
    if (!confirmed) return;
    setIsDeleting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 0));
      clearAllLocalBusinessData();
      queryClient.removeQueries({ predicate: (query) => localQueryRoots.has(query.queryKey[0]) });
      showToast(t('settings.localDataDeleted'), 'success');
    } catch (error) {
      showToast(t(error.code === 'SYNC_IN_PROGRESS' ? 'settings.deleteLocalDataSyncInProgress' : 'settings.localDataDeleteFailed'), 'danger');
    } finally { setIsDeleting(false); }
  }

  return (
    <AnimatedScreen>
      <Header title={t('settings.localData.title')} subtitle={t('settings.localData.subtitle')} />
      <View style={{ flex: 1, padding: spacing.lg, gap: spacing.lg }}>
        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.md }}>
            <View style={{ width: 48, height: 48, borderRadius: radii.lg, backgroundColor: colors.semantic.dangerBg, alignItems: 'center', justifyContent: 'center' }}><Database size={24} color={colors.semantic.danger} /></View>
            <Text style={[typography.h2, { color: colors.ink.primary, flex: 1, textAlign: isUrdu ? 'right' : 'left' }]}>{t('settings.localData.cardTitle')}</Text>
          </View>
          <Text style={[typography.body, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left' }]}>{t('settings.localData.description')}</Text>
          <View style={{ padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.semantic.warningBg }}><Text style={[typography.caption, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{t('settings.localData.warning')}</Text></View>
        </Card>
        <Button title={t('settings.deleteLocalDataConfirmAction')} variant="danger" loading={isDeleting} disabled={isDeleting} onPress={handleDelete} icon={<Trash2 size={17} color={colors.semantic.danger} />} />
        {isDeleting ? <ActivityIndicator color={colors.semantic.danger} /> : null}
      </View>
    </AnimatedScreen>
  );
}
