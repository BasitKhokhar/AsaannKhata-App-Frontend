import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useAuthStore } from '../store/authStore';
import { useOnboardingStore } from '../store/onboardingStore';
import { OnboardingStack } from './OnboardingStack';
import { AuthStack } from './AuthStack';
import { AppDrawer } from './AppDrawer';
import { logScreenView } from '../services/analyticsService';
import { useTheme } from '../theme';

const LAUNCH_SPLASH_MS = 2000;
// Match the image width configured for the native splash in app.config.js.
const FRAME = 168;
const LOGO_SIZE = 168;
const PROGRESS_WIDTH = 116;

function LaunchLogoSplash() {
  const { colors } = useTheme();
  const progress = useSharedValue(1);
  useEffect(() => {
    progress.value = withTiming(0, { duration: 1800 });
  }, [progress]);
  return <View style={styles.splash}>
    <View style={styles.frame}>
      <View style={styles.logoClip}>
        <Image source={require('../../assets/splash-icon-light.png')} style={styles.logo} resizeMode="contain" fadeDuration={0} accessibilityLabel="Asaan Dukaan" />
      </View>
      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressFill, useProgressStyle(progress)]} />
      </View>
    </View>
    <Text style={[styles.credit, { color: colors.ink.secondary }]}>Powered by Basit Dev</Text>
  </View>;
}

function useProgressStyle(progress) {
  return useAnimatedStyle(() => ({ width: `${(1 - progress.value) * 100}%` }));
}

// Swaps entire navigator trees based on state resolved before first paint
// (App.jsx holds the splash screen until fonts/migrations/session hydration
// are done) — simpler than gating individual routes for this many
// auth/onboarding/entitlement conditions.
export function RootNavigator() {
  const [showLaunchSplash, setShowLaunchSplash] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShowLaunchSplash(false), LAUNCH_SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);
  const isAuthenticated = useAuthStore((s) => !!s.accessToken);
  const hasSeenOnboarding = useOnboardingStore((s) => s.hasSeenOnboarding);

  // Automatic screen-view tracking — the exact onStateChange/getCurrentRoute
  // pattern React Navigation's own docs recommend for Firebase Analytics.
  const navigationRef = useRef(null);
  const routeNameRef = useRef();

  let content;
  if (isAuthenticated) {
    content = <AppDrawer />;
  } else if (!hasSeenOnboarding) {
    content = <OnboardingStack />;
  } else {
    content = <AuthStack />;
  }

  // Mount the splash as the sole screen for its full duration. Android native
  // navigation surfaces can be composited above a sibling absolute View,
  // which otherwise lets the first app screen show through the splash.
  if (showLaunchSplash) {
    return <LaunchLogoSplash />;
  }

  return (
    <>
      <NavigationContainer
        ref={navigationRef}
        onReady={() => {
          routeNameRef.current = navigationRef.current?.getCurrentRoute()?.name;
          if (routeNameRef.current) logScreenView(routeNameRef.current);
        }}
        onStateChange={() => {
          const previousRouteName = routeNameRef.current;
          const currentRouteName = navigationRef.current?.getCurrentRoute()?.name;
          if (currentRouteName && previousRouteName !== currentRouteName) {
            logScreenView(currentRouteName);
          }
          routeNameRef.current = currentRouteName;
        }}
      >
        {content}
      </NavigationContainer>
    </>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, width: '100%', backgroundColor: '#F7F9FC', alignItems: 'center', justifyContent: 'center' },
  frame: {
    width: FRAME,
    height: FRAME,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
  },
  logoClip: { width: LOGO_SIZE, height: LOGO_SIZE, borderRadius: 40, overflow: 'hidden' },
  logo: { width: '100%', height: '100%' },
  progressTrack: { position: 'absolute', bottom: -28, left: (FRAME - PROGRESS_WIDTH) / 2, width: PROGRESS_WIDTH, height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(18,166,110,0.2)' },
  progressFill: { height: '100%', backgroundColor: '#12A66E' },
  credit: { position: 'absolute', bottom: 30, fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
});
