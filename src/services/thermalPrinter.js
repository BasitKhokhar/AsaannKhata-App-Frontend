import { PermissionsAndroid, Platform } from 'react-native';
import * as Print from 'expo-print';
import { File } from 'expo-file-system';
import { ThermalPrinter } from '../../modules/expo-usb-printer';
import { usePrinterStore } from '../store/printerStore';

const DIAGNOSTIC_TAG = '[PrinterDiagnostics]';
function printerLog(level, event, details = {}) {
  const safeDetails = { ...details };
  if (typeof safeDetails.message === 'string') safeDetails.message = safeDetails.message.replace(/\b(?:[\da-f]{2}:){5}[\da-f]{2}\b/gi, '[redacted-address]').slice(0, 300);
  const entry = { tag: DIAGNOSTIC_TAG, event, ...safeDetails };
  if (level === 'error') console.error(entry);
  else if (level === 'warn') console.warn(entry);
  else console.info(entry);
}

export const thermalAvailable = () => Platform.OS === 'android' && !!ThermalPrinter;
export function printerDevices() {
  if (!thermalAvailable()) return { usb: [], bluetooth: [], state: null };
  return { usb: ThermalPrinter.getUsbDevices().filter((device) => device.isPrinter), bluetooth: ThermalPrinter.getBluetoothDevices(), state: ThermalPrinter.getState() };
}
export function onPrinterChange(listener) { return ThermalPrinter?.addListener('onPrinterStatus', listener) || { remove() {} }; }
export async function allowBluetooth() {
  if (Platform.OS !== 'android') return false;
  if (Number(Platform.Version) < 31) return true;
  return await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT) === PermissionsAndroid.RESULTS.GRANTED;
}
export async function scanBlePrinters() {
  if (!thermalAvailable()) throw new Error('printer.unavailable');
  if (!await allowBluetooth()) throw new Error('printer.permission');
  const permission = Number(Platform.Version) >= 31 ? PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN : PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
  if (await PermissionsAndroid.request(permission) !== PermissionsAndroid.RESULTS.GRANTED) throw new Error('printer.permission');
  return printerJob(() => ThermalPrinter.scanBle());
}
export async function bleChannels(address) {
  if (!await allowBluetooth()) throw new Error('printer.permission');
  return printerJob(() => ThermalPrinter.getBleChannels(address));
}
export function printerError(error) {
  if (error?.message?.startsWith('printer.')) return error.message;
  const code = String(error?.code || '');
  if (code.includes('PRINT_INTERRUPTED') || code.includes('WRITE_FAILED')) return 'printer.interrupted';
  if (code.includes('PERMISSION')) return 'printer.permission';
  if (code.includes('NOT_FOUND') || code.includes('NOT_CONNECTED')) return 'printer.notConnected';
  if (code.includes('RENDER')) return 'receipt.failed';
  return 'printer.failed';
}
// Keep the friendly translated summary, but expose the native transport reason
// on print failures so a failed RFCOMM/GATT open or write is diagnosable.
export function printerErrorDetails(error) {
  const code = String(error?.code || '').trim();
  const message = String(error?.message || '').trim();
  if (message.startsWith('printer.')) return '';
  if (!code && !message) return '';
  return [error?.printerStage ? `Stage: ${error.printerStage}` : '', code, message].filter(Boolean).join('\n');
}
export async function connectPrinter(target) {
  if (!thermalAvailable()) throw new Error('printer.unavailable');
  if (!target) throw new Error('printer.notConnected');
  const details = { transport: target.kind, printerName: target.name || 'Unnamed printer' };
  printerLog('info', 'connect_started', details);
  try {
    let result;
    if (target.kind === 'ble') {
      if (!await allowBluetooth()) throw new Error('printer.permission');
      result = await ThermalPrinter.connectBle(target.address, target.service, target.characteristic);
    } else if (target.kind === 'bluetooth') {
      if (!await allowBluetooth()) throw new Error('printer.permission');
      result = await ThermalPrinter.connectBluetooth(target.address);
    } else {
      const matches = ThermalPrinter.getUsbDevices().filter((item) => item.isPrinter && item.vendorId === target.vendorId && item.productId === target.productId);
      const selected = matches.find((item) => item.deviceId === target.deviceId) || (matches.length === 1 ? matches[0] : null);
      if (!selected) throw new Error('printer.notConnected');
      if (!selected.hasPermission && !await ThermalPrinter.requestUsbPermission(selected.deviceId)) throw new Error('printer.permission');
      result = await ThermalPrinter.connectUsb(selected.deviceId);
    }
    printerLog('info', 'connect_succeeded', details);
    return result;
  } catch (error) {
    try { error.printerStage = 'connect'; } catch {}
    printerLog('error', 'connect_failed', { ...details, code: error.code || null, message: error.message || 'No native error message' });
    throw error;
  }
}
// Reject concurrent taps across screens; never silently enqueue duplicate bills.
export async function printerJob(action) {
  if (usePrinterStore.getState().busy) throw new Error('printer.busy');
  usePrinterStore.setState({ busy: true });
  try { return await action(); }
  finally { usePrinterStore.setState({ busy: false }); }
}
export async function testPrinter() {
  const { target, widthDots, cut } = usePrinterStore.getState();
  return printerJob(async () => {
    const details = { transport: target?.kind || 'none', printerName: target?.name || 'Unnamed printer', widthDots, cut };
    try {
      await connectPrinter(target);
      printerLog('info', 'test_write_started', details);
      await ThermalPrinter.printTest({ widthDots, cut, threshold: 180, dither: false, feedLines: 3 });
      printerLog('info', 'test_write_succeeded', details);
    } catch (error) {
      try { error.printerStage ||= 'test_print'; } catch {}
      printerLog('error', 'test_print_failed', { ...details, code: error.code || null, message: error.message || 'No native error message' });
      throw error;
    }
  });
}
export async function printThermalDocument(makeDocument) {
  const profile = usePrinterStore.getState();
  return printerJob(async () => {
    const details = { transport: profile.target?.kind || 'none', printerName: profile.target?.name || 'Unnamed printer', paper: profile.paper, widthDots: profile.widthDots, cut: profile.cut };
    let stage = 'connect';
    try {
      await connectPrinter(profile.target);
      stage = 'render_receipt';
      printerLog('info', 'receipt_render_started', details);
      const document = await makeDocument(profile.paper);
      const { uri } = await Print.printToFileAsync(document);
      stage = 'write_receipt';
      printerLog('info', 'receipt_write_started', details);
      try {
        // No retry after bytes may have reached paper. The user decides whether
        // to reprint after checking for a partial or complete physical receipt.
        await ThermalPrinter.printPdf(uri, { widthDots: profile.widthDots, cut: profile.cut, feedLines: 3, threshold: 180, dither: false });
        printerLog('info', 'receipt_write_succeeded', details);
      } finally {
        // Cache cleanup must not hide an interrupted-print error or turn a
        // successful physical print into an apparent failure and duplicate retry.
        try { const file = new File(uri); if (file.exists) file.delete(); } catch {}
      }
    } catch (error) {
      try { error.printerStage ||= stage; } catch {}
      printerLog('error', 'receipt_print_failed', { ...details, stage: error.printerStage, code: error.code || null, message: error.message || 'No native error message' });
      throw error;
    }
  });
}
export function cancelPrint() { ThermalPrinter?.cancel(); }
