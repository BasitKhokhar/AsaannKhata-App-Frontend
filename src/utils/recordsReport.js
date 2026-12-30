import * as Print from 'expo-print';
import { t } from '../store/languageStore';
import { saveReportPdf } from './reportDownload';
import { buildRecordsReportHtml } from './pdfReports';

export async function shareRecordsReport({ bills, shopName, periodLabel, colors }) {
  const labels = {
    title: t('records.salesReport'), details: t('records.reportBills'), invoice: t('records.invoice'),
    customer: t('records.customer'), date: t('records.date'), total: t('billing.total'),
    due: t('billing.remainingDue'), status: t('records.status'), Bills: t('records.reportBills'),
    Sales: t('records.reportSales'), Paid: t('records.reportPaid'), Due: t('records.reportDue'),
    PAID: t('records.paid'), PENDING: t('records.pending'),
  };
  const html = buildRecordsReportHtml({ bills, shopName, periodLabel, labels, colors });
  const { uri } = await Print.printToFileAsync({ html, width: 842, height: 595 });
  await saveReportPdf({ uri, fileName: `asaankhata-records-${new Date().toISOString().slice(0, 10)}-${Date.now()}.pdf`, title: t('records.downloadComplete'), body: t('records.tapToOpen') });
}
