import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { displayReportDownloadedNotification } from '../services/notifeeService';

const REPORT_FOLDER_KEY = 'reports.savedFolderUri';

function safeFileName(name) {
  return String(name || 'asaankhata-report.pdf').replace(/[^a-z0-9._-]+/gi, '-');
}

async function writePdfToFolder(sourceUri, fileName, directoryUri) {
  const targetUri = await FileSystem.StorageAccessFramework.createFileAsync(directoryUri, fileName, 'application/pdf');
  try {
    await FileSystem.copyAsync({ from: sourceUri, to: targetUri });
  } catch {
    const base64 = await FileSystem.readAsStringAsync(sourceUri, { encoding: FileSystem.EncodingType.Base64 });
    await FileSystem.writeAsStringAsync(targetUri, base64, { encoding: FileSystem.EncodingType.Base64 });
  }
  return targetUri;
}

export async function saveReportPdf({ uri, fileName, title, body }) {
  const cleanName = safeFileName(fileName);
  let savedUri = uri;

  if (Platform.OS === 'android') {
    let directoryUri = await AsyncStorage.getItem(REPORT_FOLDER_KEY);
    if (!directoryUri) {
      const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (permission.granted) {
        directoryUri = permission.directoryUri;
        await AsyncStorage.setItem(REPORT_FOLDER_KEY, directoryUri);
      }
    }
    if (directoryUri) {
      try {
        savedUri = await writePdfToFolder(uri, cleanName, directoryUri);
      } catch {
        await AsyncStorage.removeItem(REPORT_FOLDER_KEY);
        const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (permission.granted) {
          await AsyncStorage.setItem(REPORT_FOLDER_KEY, permission.directoryUri);
          savedUri = await writePdfToFolder(uri, cleanName, permission.directoryUri);
        }
      }
    }
  }

  if (savedUri === uri) {
    const destination = `${FileSystem.documentDirectory}${cleanName}`;
    await FileSystem.copyAsync({ from: uri, to: destination }).catch(async () => {
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      await FileSystem.writeAsStringAsync(destination, base64, { encoding: FileSystem.EncodingType.Base64 });
    });
    savedUri = destination;
  }

  // Notification delivery is best-effort: a user who denied notifications must
  // still get a successful saved file and the in-app success toast.
  await displayReportDownloadedNotification({ fileUri: savedUri, title, body, fileName: cleanName }).catch(() => {});
  return savedUri;
}

