import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { BarChart3, Download, Receipt, TrendingUp, Wallet } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Header } from '../../components/ui/Header';
import { Card } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { BottomNav } from '../../components/ui/BottomNav';
import { DateFilterSection } from '../../components/ui/DateFilterSection';
import { DateFilterSheet } from '../../components/ui/DateFilterSheet';
import { useTheme } from '../../theme';
import { useSalesReport } from '../../hooks/useSalesReport';
import { formatCurrency } from '../../utils/money';
import { useT, useIsUrdu } from '../../store/languageStore';
import { dateRangeForPreset, dateRangeLabel } from '../../utils/dateRanges';
import { showToast } from '../../store/toastStore';

export default function SalesReport() {
  const { colors, typography, spacing } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();
  const [dateRange, setDateRange] = useState(() => dateRangeForPreset('thisMonth'));
  const [dateRangeId, setDateRangeId] = useState('thisMonth');
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const { data: report, isRefetching, refetch } = useSalesReport(dateRange);
  const periodLabel = dateRangeLabel(dateRange, dateRangeId, t);
  const direction = isUrdu ? 'row-reverse' : 'row';
  const align = isUrdu ? 'right' : 'left';
  const trend = useMemo(() => (report?.dailyTrend || []).filter((point) => Number.isFinite(Number(point.revenue))), [report]);
  const revenueChart = trend.map((point) => ({ value: Math.max(0, Number(point.revenue)), label: point.label, frontColor: colors.brand.primary }));
  const profitChart = trend.map((point) => ({ value: Number(point.profit), label: point.label, frontColor: Number(point.profit) < 0 ? colors.semantic.danger : colors.semantic.success }));

  async function exportReport() {
    if (!report) return;
    try {
      const rows = (report.topProducts || []).map((product) => `<tr><td>${product.name}</td><td style="text-align:right">${formatCurrency(product.total)}</td></tr>`).join('');
      const html = `<html><body style="font-family:Arial;padding:24px"><h2>${t('reports.sales.reportTitle').replace('{period}', periodLabel)}</h2><p>${t('reports.sales.revenue')}: <b>${formatCurrency(report.revenue)}</b></p><p>${t('reports.sales.bills')}: <b>${report.billCount}</b></p><p>${t('reports.sales.netProfit')}: <b>${formatCurrency(report.netProfit)}</b></p><h3>${t('dashboard.topProducts')}</h3><table style="width:100%">${rows}</table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri);
    } catch (error) {
      showToast(error?.message || t('reports.sales.exportFailed'), 'danger');
    }
  }

  const cards = [
    { key: 'sales', value: formatCurrency(report?.revenue), label: t('reports.sales.totalSales'), icon: <TrendingUp size={18} color={colors.brand.primary} />, tone: 'primary' },
    { key: 'bills', value: String(report?.billCount ?? 0), label: t('reports.sales.bills'), icon: <Receipt size={18} color={colors.brand.accent} />, tone: 'accent' },
    { key: 'profit', value: formatCurrency(report?.grossProfit), label: t('reports.sales.grossProfit'), icon: <Wallet size={18} color={colors.semantic.success} />, tone: 'success' },
    { key: 'net', value: formatCurrency(report?.netProfit), label: t('reports.sales.netProfit'), icon: <BarChart3 size={18} color={colors.semantic.warning} />, tone: 'primary' },
  ];

  return <AnimatedScreen><SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
    <Header title={t('nav.reports')} subtitle={t('reports.sales.subtitle')} />
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}><DateFilterSection selectedRange={periodLabel} onPress={() => setDateFilterOpen(true)} /></View>
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.md }} refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.brand.primary} />}>
      <Text style={[typography.body, { color: colors.ink.secondary, textAlign: align }]}>{t('reports.sales.periodSummary').replace('{period}', periodLabel)}</Text>
      <View style={{ flexDirection: direction, flexWrap: 'wrap', gap: spacing.sm }}>{cards.map((card) => <StatCard key={card.key} icon={card.icon} value={card.value} label={card.label} tone={card.tone} style={{ width: '48.5%', flexBasis: '48.5%' }} />)}</View>
      <Card><SectionHeader title={t('reports.sales.revenueChart')} style={{ flexDirection: direction }} />{revenueChart.length ? <BarChart data={revenueChart} barWidth={22} spacing={18} roundedTop hideRules hideYAxisText yAxisThickness={0} xAxisThickness={0} xAxisLabelTextStyle={{ color: colors.ink.secondary, fontSize: 10 }} height={170} noOfSections={3} /> : <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: align }]}>{t('reports.sales.noSalesPeriod')}</Text>}</Card>
      <Card><SectionHeader title={t('reports.sales.profitChart')} style={{ flexDirection: direction }} />{profitChart.some((point) => point.value !== 0) ? <BarChart data={profitChart} barWidth={22} spacing={18} roundedTop hideRules hideYAxisText yAxisThickness={0} xAxisThickness={0} xAxisLabelTextStyle={{ color: colors.ink.secondary, fontSize: 10 }} height={170} noOfSections={3} /> : <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: align }]}>{t('reports.sales.noSalesPeriod')}</Text>}</Card>
      <Card><SectionHeader title={t('dashboard.topProducts')} style={{ flexDirection: direction }} />{(report?.topProducts || []).length ? report.topProducts.map((product) => <View key={product.name} style={{ flexDirection: direction, justifyContent: 'space-between', paddingVertical: spacing.xs }}><Text style={[typography.body, { color: colors.ink.primary, textAlign: align }]}>{product.name}</Text><Text style={[typography.bodyMedium, { color: colors.ink.primary }]}>{formatCurrency(product.total)}</Text></View>) : <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: align }]}>{t('reports.sales.noSalesPeriod')}</Text>}</Card>
      <Button title={t('reports.sales.exportReport')} variant="outline" onPress={exportReport} icon={<Download size={16} color={colors.brand.primary} strokeWidth={1.8} />} />
    </ScrollView>
  </SafeAreaView><BottomNav active="reports" /><DateFilterSheet visible={dateFilterOpen} onClose={() => setDateFilterOpen(false)} value={dateRange} showAllTime onSelect={(range, label) => { setDateRange(range); setDateRangeId(label); }} /></AnimatedScreen>;
}
