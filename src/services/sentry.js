import Constants from 'expo-constants';
import * as Sentry from '@sentry/react-native';

const sentryDsn =
  Constants.expoConfig?.extra?.sentryDsn ||
  process.env.SENTRY_DSN_URL ||
  process.env.SENTRY_DSN ||
  process.env.EXPO_PUBLIC_SENTRY_DSN;

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    enabled: true,
    debug: false,
    enableNative: true,
    enableNativeCrashHandling: true,
    environment: __DEV__ ? 'development' : 'production',
    sendDefaultPii: false,
  });
}
