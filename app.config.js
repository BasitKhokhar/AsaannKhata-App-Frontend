require("dotenv").config();
const withKotlinSkipMetadataVersionCheck = require("./plugins/withKotlinSkipMetadataVersionCheck");
const withAndroidLargeScreenSupport = require("./plugins/withAndroidLargeScreenSupport");
const withAndroidReleaseHardening = require("./plugins/withAndroidReleaseHardening");

// Falls back to the Android emulator alias when EXPO_PUBLIC_API_BASE_URL
// isn't set. Set the real value in the EAS "development"/"preview"/
// "production" environment (eas.json already tags each build profile with
// its environment) so it's baked into `extra` at build time and readable
// at runtime even when a bundled .env isn't shipped with the build.
const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL || "http://10.0.2.2:5000";

const sentryDsn =
  process.env.SENTRY_DSN_URL ||
  process.env.SENTRY_DSN ||
  process.env.EXPO_PUBLIC_SENTRY_DSN ||
  process.env.SNETRY_DSN ||
  "";

const sentryPlugin = process.env.SENTRY_ORG && process.env.SENTRY_PROJECT
  ? ["@sentry/react-native", { organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT }]
  : "@sentry/react-native";

module.exports = ({ config }) => ({
  ...config,
  expo: {
    name: "Asaan Dukaan",
    slug: "asaandukaan",
    version: "1.0.0",
    // Do not lock orientation. Android 16 ignores orientation restrictions on
    // large screens, so the app must remain resizable on tablets/foldables.
    orientation: "default",
    icon: "./assets/icon.png",
    owner: "basit5000",
    // Fingerprint changes whenever native dependencies/configuration change,
    // preventing an OTA bundle from targeting an incompatible native build.
    runtimeVersion: { policy: "fingerprint" },
    updates: process.env.EXPO_ID
      ? {
          url: `https://u.expo.dev/${process.env.EXPO_ID}`,
          checkAutomatically: "ON_LOAD",
          fallbackToCacheTimeout: 0,
        }
      : undefined,
    userInterfaceStyle: "automatic",
    // Native window background behind the React tree and system bar insets.
    backgroundColor: "#F7F9FC",
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.asaandukaan.app",
    },
    android: {
      package: "com.asaandukaan.app",
      googleServicesFile: "./google-services.json",
      // Keep the visible app window above the software keyboard. Individual
      // form screens also use KeyboardAvoidingView + scrollable content.
      softwareKeyboardLayoutMode: "resize",
      // Play Data Safety hardening — this app's own backup story is the
      // server (cloud sync), not Android's auto-backup of local SQLite/
      // AsyncStorage, which could otherwise leak business data to a Google
      // Drive backup outside our control.
      allowBackup: false,
      // Camera and Bluetooth permissions are merged by their native modules.
      // USB permission is requested per attached device. BLE discovery requires location permission only on Android 11 and older.
      permissions: ["INTERNET", "POST_NOTIFICATIONS"],
      adaptiveIcon: {
        backgroundColor: "#151E33",
        foregroundImage: "./assets/android-icon-foreground.png",
        backgroundImage: "./assets/android-icon-background.png",
        monochromeImage: "./assets/android-icon-monochrome.png",
      },
    },
    web: {
      favicon: "./assets/favicon.png",
    },
    plugins: [
      "expo-system-ui",
      withAndroidLargeScreenSupport,
      "expo-asset",
      "@react-native-community/datetimepicker",
      "./modules/expo-usb-printer/app.plugin.js",
      ["expo-sqlite", { enableFTS: true }],
      ["expo-camera", { cameraPermission: "Allow AsaanDukaan to scan product barcodes.", recordAudioAndroid: false, barcodeScannerEnabled: true }],
      "expo-secure-store",
      "expo-font",
      // @react-native-firebase/messaging ships no config plugin of its own —
      // it only needs the native Firebase app instance this plugin sets up
      // plus the googleServicesFile above.
      "@react-native-firebase/app",
      sentryPlugin,
      [
        "expo-splash-screen",
        {
          // Keep the native launch mark and background consistent in every mode.
          backgroundColor: "#F7F9FC",
          image: "./assets/splash-icon-light.png",
          imageWidth: 168,
          resizeMode: "contain",
          dark: {
            backgroundColor: "#F7F9FC",
            image: "./assets/splash-icon-light.png",
          },
        },
      ],
      [
        "expo-image-picker",
        {
          photosPermission:
            "AsaanDukaan uses your photos to set product images and shop logos.",
        },
      ],
      "expo-sharing",
      "expo-file-system",
      [
        "react-native-google-mobile-ads",
        {
          androidAppId: process.env.GOOGLE_ADMOB_ANDROID_APP_ID,
        },
      ],
      [
        "expo-build-properties",
        {
          android: {
            compileSdkVersion: 36,
            targetSdkVersion: 36,
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
          },
        },
      ],
      withKotlinSkipMetadataVersionCheck,
      // Keep last so it cleans the final generated theme and switches release
      // R8 from its compatibility rules to the optimizing ruleset.
      withAndroidReleaseHardening,
    ],
    extra: {
      apiBaseUrl,
      googleAdmobAndroidAppId: process.env.GOOGLE_ADMOB_ANDROID_APP_ID,
      bannerAdUnitId: process.env.BANNER_AD_UNIT_ID,
      interstitialAdUnitId: process.env.INTERSTITIAL_AD_UNIT_ID,
      rewardAdUnitId: process.env.REWARD_AD_UNIT_ID,
      sentryDsn,
      revenueCatIosSdkKey: process.env.REVENUECAT_IOS_SDK_KEY,
      revenueCatAndroidSdkKey: process.env.REVENUECAT_ANDROID_SDK_KEY,
      eas: {
        projectId: process.env.EXPO_ID,
      },
    },
  },
});
