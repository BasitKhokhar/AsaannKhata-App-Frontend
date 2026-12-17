import React, { useCallback, useEffect, useState } from 'react';
import * as Sentry from '@sentry/react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppState, I18nManager, Linking, Platform, View } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './src/services/queryClient';
import { useFonts } from 'expo-font';
import {
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
  IBMPlexSans_700Bold,
  NotoNaskhArabic_400Regular,
  NotoNaskhArabic_700Bold,
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_700Bold,
} from './src/theme/typography';

import { ThemeProvider, useTheme } from './src/theme';
import { useDbMigrations } from './src/db/migrator';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/authStore';
import { useCoinsStore } from './src/store/coinsStore';
import { useLanguageStore } from './src/store/languageStore';
import { useOnboardingStore } from './src/store/onboardingStore';
import { useShopStore } from './src/store/shopStore';
import { useThemeStore } from './src/store/themeStore';
import * as secureSession from './src/services/secureSession';
import { useSyncTriggers } from './src/sync/triggers';
import { initAds, preloadInterstitialAd, preloadRewardedAd } from './src/services/adsService';
import { initAnalytics } from './src/services/analyticsService';
import { initFcm, registerCurrentToken } from './src/services/fcmService';
import { syncLocalLowStockNotifications } from './src/services/localLowStockNotifications';
import { syncStockModeTutorialImages } from './src/services/stockModeTutorialImages';
import { handleInitialNotifeeNotification, subscribeToNotifeeEvents } from './src/services/notifeeService';
import { useNotificationPrefsStore } from './src/store/notificationPrefsStore';
import { shopRepository } from './src/db/repositories/shopRepository';
import { loginRevenueCat } from './src/services/revenueCat';
import { refreshEntitlement } from './src/hooks/useEntitlement';
import { Toast } from './src/components/ui/Toast';
import { ConfirmDialog } from './src/components/ui/ConfirmDialog';
import { AppErrorFallback } from './src/components/errors/AppErrorFallback';

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 280, fade: true });

export default function App() {
  return (
    <Sentry.ErrorBoundary
      fallback={({ resetError }) => <AppErrorFallback onRetry={resetError} />}
      showDialog={false}
    >
      <AppRoot />
    </Sentry.ErrorBoundary>
  );
}

function AppRoot() {
  const [fontsLoaded] = useFonts({
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexSans_700Bold,
    NotoNaskhArabic_400Regular,
    NotoNaskhArabic_700Bold,
    NotoSansDevanagari_400Regular,
    NotoSansDevanagari_700Bold,
  });
  const { success: migrationsReady, error: migrationError } = useDbMigrations();

  const setSession = useAuthStore((s) => s.setSession);
  const setHydrated = useAuthStore((s) => s.setHydrated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const adminId = useAuthStore((s) => s.adminId);
  const activeShopId = useShopStore((s) => s.activeShopId);
  const lowStockAlerts = useNotificationPrefsStore((s) => s.lowStockAlerts);

  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    let mounted = true;

    if (!migrationsReady) return () => { mounted = false; };

    async function restoreStartupState() {
      // Zustand's AsyncStorage persistence hydrates asynchronously. Make every
      // preference that affects the first frame explicit startup work so the
      // native splash stays visible until the selected shop palette, mode,
      // language and onboarding state are already available to React.
      const sessionPromise = secureSession.loadSession().catch(() => null);
      await Promise.all([
        useThemeStore.persist.rehydrate(),
        useShopStore.persist.rehydrate(),
        useLanguageStore.persist.rehydrate(),
        useOnboardingStore.persist.rehydrate(),
      ].map((promise) => promise.catch(() => undefined)));

      // React Native applies a changed global layout direction after the app
      // restarts. Keep the persisted Arabic choice aligned with native RTL.
      I18nManager.allowRTL(true);
      I18nManager.forceRTL(useLanguageStore.getState().lang === 'ar');

      const session = await sessionPromise;
      if (!session) return;
      await useCoinsStore.persist.rehydrate().catch(() => undefined);
      if (!mounted) return;
      // Resolve the persisted shop against the restored account before the
      // native splash is hidden. This prevents a previous account's shop
      // palette (and shop-scoped data) from appearing for one frame.
      const cachedShops = shopRepository.listAll(session.adminId);
      const persistedShopId = useShopStore.getState().activeShopId;
      const ownedShop = cachedShops.find((shop) => String(shop.id) === String(persistedShopId));
      if (ownedShop) {
        useShopStore.getState().setActiveShopId(String(ownedShop.id));
      } else if (cachedShops[0]) {
        useShopStore.getState().setActiveShopId(String(cachedShops[0].id));
      } else {
        useShopStore.getState().setActiveShopId(null);
      }
      useCoinsStore.getState().setOwner(session.adminId);
      setSession(session);
      // Billing/network availability must not block offline startup.
      loginRevenueCat(session.adminId).catch(() => {});
    }

    restoreStartupState().finally(() => {
      if (mounted) {
        setHydrated(true);
        setSessionChecked(true);
      }
    });

    return () => { mounted = false; };
  }, [migrationsReady]);

  // Retry token registration once the signed-in account is available. Push
  // setup is account-scoped and must not depend on active-shop hydration or
  // cloud-sync entitlement.
  useEffect(() => {
    if (!adminId) return undefined;
    const syncTutorialImages = () => syncStockModeTutorialImages().catch(() => {
      if (__DEV__) console.warn('[stock-mode-tutorial-images] sync failed');
    });
    syncTutorialImages();
    registerCurrentToken().catch(() => {});
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        registerCurrentToken().catch(() => {});
        syncTutorialImages();
      }
    });
    return () => subscription.remove();
  }, [adminId]);

  useEffect(() => {
    if (!migrationsReady || !adminId || !activeShopId) return undefined;
    let cancelled = false;
    const sync = () => {
      if (!cancelled) {
        syncLocalLowStockNotifications({ shopId: activeShopId, enabled: lowStockAlerts }).catch((error) => {
          if (__DEV__) console.warn('[local-notifications] sync failed');
        });
      }
    };
    sync();
    const interval = setInterval(sync, 5 * 60 * 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => {
      cancelled = true;
      clearInterval(interval);
      subscription.remove();
    };
  }, [migrationsReady, adminId, activeShopId, lowStockAlerts]);

  useEffect(() => {
    const openNotificationTarget = (data = {}) => {
      if (data.source === 'report-download' && data.fileUri) {
        const openFile = async () => {
          const uri = data.fileUri.startsWith('file://') && Platform.OS === 'android'
            ? await FileSystem.getContentUriAsync(data.fileUri)
            : data.fileUri;
          await Linking.openURL(uri).catch(() => Sharing.shareAsync(data.fileUri, { mimeType: 'application/pdf', UTI: '.pdf', dialogTitle: data.fileName || 'Open report' }));
        };
        openFile().catch(() => { if (__DEV__) console.warn('[report-download] failed to open PDF'); });
        return;
      }
      const url = data.url || data.link || data.externalUrl || data.deepLink;
      if (typeof url !== 'string' || !/^(https?:|[a-z][a-z\d+.-]*:)/i.test(url)) return;
      Linking.openURL(url).catch(() => {
        if (__DEV__) console.warn('[backend-notifications] failed to open notification URL');
      });
    };
    const unsubscribe = subscribeToNotifeeEvents(openNotificationTarget);
    handleInitialNotifeeNotification(openNotificationTarget).catch(() => {
      if (__DEV__) console.warn('[backend-notifications] initial notification read failed');
    });
    return unsubscribe;
  }, []);

  const ready = fontsLoaded && migrationsReady && sessionChecked && isHydrated;

  useSyncTriggers(migrationsReady);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && useAuthStore.getState().adminId) {
        // Refresh immediately on every app resume so a Play Store renewal or
        // backend expiry is visible before the user starts working.
        refreshEntitlement(queryClient).catch(() => {
          // The hook/cache still provide the last safe local entitlement while offline.
        });
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    // Fire-and-forget: never gates `ready`/splash-hide on ad SDK init, since
    // ads are a free-tier extra, not something the app depends on to run.
    initAds().catch(() => {});
    // Analytics is also best-effort and must not block first paint.
    initAnalytics().catch(() => {});
  }, []);

  useEffect(() => {
    if (!adminId) return;
    initAds().then(() => {
      preloadInterstitialAd();
      preloadRewardedAd();
    }).catch(() => {});
  }, [adminId]);

  useEffect(() => {
    // Push permission belongs to the signed-in account flow. Do not ask on
    // onboarding/login startup; wait until authentication has succeeded.
    if (!adminId) return;
    initFcm().catch(() => {});
  }, [adminId]);

  const onLayoutRootView = useCallback(async () => {
    if (ready) {
      await SplashScreen.hideAsync();
    }
  }, [ready]);

  if (migrationError) {
    // Local DB failed to migrate — nothing in the app can work without it.
    // A dedicated recovery screen is a future improvement; for now this
    // avoids silently rendering an app with a broken data layer.
    throw migrationError;
  }

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <ThemedAppSurface>
              <ThemedStatusBar />
              <RootNavigator />
              <Toast />
              <ConfirmDialog />
            </ThemedAppSurface>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function ThemedAppSurface({ children }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.surface.bg).catch(() => {});
  }, [colors.surface.bg]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface.bg }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          backgroundColor: colors.surface.bg,
        }}
      />
      {children}
    </View>
  );
}

function ThemedStatusBar() {
  const { mode } = useTheme();
  return <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />;
}
