import React, { useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import * as Print from 'expo-print';
import { BarChart3, CircleDollarSign, Download, Receipt, TrendingUp, Wallet } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Card } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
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
import { saveReportPdf } from '../../utils/reportDownload';
import { buildSalesReportHtml } from '../../utils/pdfReports';

export default function SalesReport() {
  const { colors, typography, spacing, radii } = useTheme(); const t = useT(); const isUrdu = useIsUrdu();
  const { width: windowWidth } = useWindowDimensions();
  const [dateRange, setDateRange] = useState(() => dateRangeForPreset('thisMonth')); const [dateRangeId, setDateRangeId] = useState('thisMonth'); const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const { data: report, isRefetching, refetch } = useSalesReport(dateRange); const periodLabel = dateRangeLabel(dateRange, dateRangeId, t); const align = isUrdu ? 'right' : 'left';
  const [exporting, setExporting] = useState(false);
  // Keep every day that has sales, collected revenue, or expenses. Credit-only
  // and partially paid bills can have sales without matching collected revenue;
  // dropping those dates makes the performance chart look incomplete.
  const trend = useMemo(() => (report?.dailyTrend || []).filter((point) => (
    Number(point.sales) > 0 || Number(point.revenue) > 0 || Number(point.expenses) > 0
  )), [report]);
  // Keep labels readable on narrow phones. Longer ranges become horizontally
  // scrollable instead of compressing every date into the viewport.
  const chartStep = Math.max(1, Math.ceil(trend.length / 8));
  const revenueData = trend.map((point, index) => ({ value: Number(point.revenue) || 0, label: index % chartStep === 0 ? point.label : '' }));
  const salesData = trend.map((point, index) => ({ value: Number(point.sales) || 0, label: index % chartStep === 0 ? point.label : '' }));
  const expenseData = trend.map((point, index) => ({ value: Number(point.expenses) || 0, label: index % chartStep === 0 ? point.label : '' }));
  const chartViewportWidth = Math.max(180, windowWidth - (spacing.lg * 4));
  const lineSpacing = trend.length > 1 ? Math.max(34, Math.min(52, chartViewportWidth / Math.min(8, trend.length - 1))) : 40;
  const chartWidth = Math.max(chartViewportWidth, 24 + (lineSpacing * Math.max(0, trend.length - 1)));
  const chartMaxValue = Math.max(1, ...trend.flatMap((point) => [Number(point.sales) || 0, Number(point.revenue) || 0])) * 1.15;
  const chartStepValue = chartMaxValue / 3;
  const expenseMaxValue = Math.max(1, ...trend.map((point) => Number(point.expenses) || 0)) * 1.15;
  const expenseStepValue = expenseMaxValue / 3;
  const barWidth = Math.max(10, Math.min(22, lineSpacing * 0.42));
  const barSpacing = Math.max(14, lineSpacing - barWidth);

  async function exportReport() {
    if (!report || exporting) return;
    setExporting(true);
    try {
      const html = buildSalesReportHtml({ report, periodLabel, labels: { title: t('reports.sales.reportTitle').replace('{period}', periodLabel), overview: t('reports.sales.periodSummary').replace('{period}', periodLabel), overviewHint: t('reports.sales.subtitle'), trend: t('reports.sales.salesTrend'), products: t('dashboard.topProducts'), empty: t('reports.sales.noSalesPeriod'), 'Total sales': t('reports.sales.totalSales'), Revenue: t('reports.sales.revenue'), 'Gross profit': t('reports.sales.grossProfit'), Bills: t('reports.sales.bills'), Expenses: t('reports.sales.expenses') } });
      const { uri } = await Print.printToFileAsync({ html, width: 612, height: 792 });
      await saveReportPdf({ uri, fileName: `asaankhata-sales-${new Date().toISOString().slice(0, 10)}-${Date.now()}.pdf`, title: t('reports.sales.downloadComplete'), body: t('reports.sales.tapToOpen') });
      showToast(t('reports.sales.downloadComplete'), 'success');
    } catch (error) { showToast(error?.message || t('reports.sales.exportFailed'), 'danger'); }
    finally { setExporting(false); }
  }

  const cards = [
    { key: 'sales', value: formatCurrency(report?.totalSales), label: t('reports.sales.totalSales'), icon: <TrendingUp size={18} color={colors.brand.primary} />, tone: 'primary' },
    { key: 'revenue', value: formatCurrency(report?.revenue), label: t('reports.sales.revenue'), icon: <Wallet size={18} color={colors.semantic.success} />, tone: 'success' },
    { key: 'profit', value: formatCurrency(report?.grossProfit), label: t('reports.sales.grossProfit'), icon: <CircleDollarSign size={18} color={colors.semantic.success} />, tone: 'success' },
    { key: 'bills', value: String(report?.billCount ?? 0), label: t('reports.sales.bills'), icon: <Receipt size={18} color={colors.brand.accent} />, tone: 'accent' },
    { key: 'expenses', value: formatCurrency(report?.expenseTotal), label: t('reports.sales.expenses'), icon: <BarChart3 size={18} color={colors.semantic.danger} />, tone: 'danger' },
  ];

  return <AnimatedScreen><SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.surface.bg }}>
    <Text style={[typography.h1, { color: colors.ink.primary, padding: spacing.lg, paddingBottom: spacing.sm, textAlign: align }]}>{t('nav.reports')}</Text>
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}><DateFilterSection selectedRange={periodLabel} onPress={() => setDateFilterOpen(true)} /></View>
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.md }} refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.brand.primary} />}>
      <Text style={[typography.body, { color: colors.ink.secondary, textAlign: align }]}>{t('reports.sales.periodSummary').replace('{period}', periodLabel)}</Text>
      <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: spacing.sm }}>{cards.map((card) => <StatCard key={card.key} icon={card.icon} value={card.value} label={card.label} tone={card.tone} style={{ width: '48.5%', flexBasis: '48.5%' }} />)}</View>
      <Card style={{ overflow: 'hidden' }}><View style={{ marginBottom: spacing.sm, minWidth: 0 }}><View style={{ minWidth: 0 }}><Text numberOfLines={2} style={[typography.h3, { color: colors.ink.primary, textAlign: align }]}>{t('reports.sales.salesTrend')}</Text><Text numberOfLines={2} style={[typography.caption, { color: colors.ink.secondary, textAlign: align, marginTop: 2 }]}>{t('reports.sales.salesTrendHint')}</Text></View><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}><Legend color={colors.brand.primary} label={t('reports.sales.totalSales')} colors={colors} typography={typography} /><Legend color={colors.semantic.success} label={t('reports.sales.revenue')} colors={colors} typography={typography} /></View></View>{trend.length ? <ChartViewport><LineChart width={chartWidth} data={salesData} data2={revenueData} color={colors.brand.primary} color2={colors.semantic.success} thickness={2.5} thickness2={2.5} curved dataPointsColor={colors.brand.primary} dataPointsColor2={colors.semantic.success} dataPointsRadius={3} dataPointsRadius2={3} spacing={lineSpacing} initialSpacing={8} maxValue={chartMaxValue} stepValue={chartStepValue} noOfSections={3} yAxisTextStyle={{ color: colors.ink.secondary, fontSize: 10 }} yAxisLabelWidth={28} yAxisThickness={0} xAxisThickness={0} xAxisLabelTextStyle={{ color: colors.ink.secondary, fontSize: 10 }} height={190} isAnimated animationDuration={650} /></ChartViewport> : <EmptyChart text={t('reports.sales.noSalesPeriod')} colors={colors} typography={typography} />}</Card>
      <Card style={{ overflow: 'hidden' }}><View style={{ marginBottom: spacing.sm, minWidth: 0 }}><Text numberOfLines={2} style={[typography.h3, { color: colors.ink.primary, textAlign: align }]}>{t('reports.sales.expenseTrend')}</Text><Text numberOfLines={2} style={[typography.caption, { color: colors.ink.secondary, textAlign: align, marginTop: 2 }]}>{t('reports.sales.expenseTrendHint')}</Text><Text numberOfLines={1} ellipsizeMode="tail" style={[typography.numericLarge, { color: colors.semantic.danger, textAlign: align, marginTop: spacing.sm }]}>{formatCurrency(report?.expenseTotal)}</Text></View>{trend.length ? <ChartViewport><BarChart width={chartWidth} data={expenseData} barWidth={barWidth} spacing={barSpacing} roundedTop barsOnTop frontColor={colors.semantic.danger} barBorderRadius={5} maxValue={expenseMaxValue} stepValue={expenseStepValue} noOfSections={3} yAxisTextStyle={{ color: colors.ink.secondary, fontSize: 9 }} yAxisLabelWidth={42} yAxisThickness={0} xAxisThickness={0} xAxisLabelTextStyle={{ color: colors.ink.secondary, fontSize: 10 }} height={160} isAnimated animationDuration={650} /></ChartViewport> : <EmptyChart text={t('reports.sales.noExpensesPeriod')} colors={colors} typography={typography} />}</Card>
      <Card><Text style={[typography.h3, { color: colors.ink.primary, textAlign: align, marginBottom: spacing.sm }]}>{t('dashboard.topProducts')}</Text>{(report?.topProducts || []).length ? report.topProducts.map((product) => <View key={product.name} style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', justifyContent: 'space-between', paddingVertical: spacing.xs }}><Text style={[typography.body, { color: colors.ink.primary, textAlign: align }]}>{product.name}</Text><Text style={[typography.bodyMedium, { color: colors.ink.primary }]}>{formatCurrency(product.total)}</Text></View>) : <Text style={[typography.caption, { color: colors.ink.secondary, textAlign: align }]}>{t('reports.sales.noSalesPeriod')}</Text>}</Card>
      <Button title={exporting ? t('reports.sales.exporting') : t('reports.sales.exportReport')} variant="outline" onPress={exportReport} loading={exporting} icon={exporting ? <ActivityIndicator color={colors.brand.primary} /> : <Download size={16} color={colors.brand.primary} strokeWidth={1.8} />} />
    </ScrollView>
  </SafeAreaView><BottomNav active="reports" /><DateFilterSheet visible={dateFilterOpen} onClose={() => setDateFilterOpen(false)} value={dateRange} showAllTime onSelect={(range, label) => { setDateRange(range); setDateRangeId(label); }} /></AnimatedScreen>;
}

function Legend({ color, label, colors, typography }) { return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} /><Text style={[typography.caption, { color: colors.ink.secondary }]}>{label}</Text></View>; }
function EmptyChart({ text, colors, typography }) { return <View style={{ height: 150, alignItems: 'center', justifyContent: 'center' }}><Text style={[typography.caption, { color: colors.ink.secondary }]}>{text}</Text></View>; }
function ChartViewport({ children }) { return <View style={{ width: '100%', overflow: 'hidden' }}><ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ paddingBottom: 4 }} nestedScrollEnabled>{children}</ScrollView></View>; }
