import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { useAuthStore } from '../store/authStore';
import { useOnboardingStore } from '../store/onboardingStore';
import { OnboardingStack } from './OnboardingStack';
import { AuthStack } from './AuthStack';
import { AppDrawer } from './AppDrawer';
import { logScreenView } from '../services/analyticsService';
import { useTheme } from '../theme';

const LAUNCH_SPLASH_MS = 2000;
const FRAME = 228;
const RADIUS = 36;
const LOGO_SIZE = 200;
const LENGTH = (FRAME - RADIUS * 2) * 4 + 2 * Math.PI * RADIUS;
const AnimatedRect = Animated.createAnimatedComponent(Rect);

function LaunchLogoSplash() {
  const { colors } = useTheme();
  const progress = useSharedValue(1);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * progress.value }));
  useEffect(() => { progress.value = withTiming(0, { duration: 1500 }); }, [progress]);
  const logo = colors.mode === 'dark'
    ? require('../../assets/splash-icon.png')
    : require('../../assets/splash-icon-light.png');
  return <View style={[styles.splash, { backgroundColor: colors.surface.bg }]}>
    <View style={styles.frame}>
      <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityLabel="Asaan Dukaan" />
      <Svg pointerEvents="none" width={FRAME} height={FRAME} style={StyleSheet.absoluteFill} viewBox={`0 0 ${FRAME} ${FRAME}`}>
        <Defs>
          <LinearGradient id="launch-splash-border" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.brand.primary} />
            <Stop offset="0.55" stopColor={colors.brand.accent} />
            <Stop offset="1" stopColor={colors.brand.primary} />
          </LinearGradient>
        </Defs>
        <Rect x="2" y="2" width={FRAME - 4} height={FRAME - 4} rx={RADIUS} fill="none" stroke={colors.brand.primary} strokeOpacity="0.12" strokeWidth="7" />
        <Rect x="2" y="2" width={FRAME - 4} height={FRAME - 4} rx={RADIUS} fill="none" stroke={colors.brand.primary} strokeOpacity="0.28" strokeWidth="1.5" />
        <AnimatedRect x="2" y="2" width={FRAME - 4} height={FRAME - 4} rx={RADIUS} fill="none" stroke="url(#launch-splash-border)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${LENGTH} ${LENGTH}`} animatedProps={animatedProps} />
      </Svg>
    </View>
  </View>;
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
      {showLaunchSplash ? <LaunchLogoSplash /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  splash: { ...StyleSheet.absoluteFillObject, zIndex: 1000, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  frame: { width: FRAME, height: FRAME, alignItems: 'center', justifyContent: 'center' },
  logo: { width: LOGO_SIZE, height: LOGO_SIZE },
});
