import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Rect } from 'react-native-svg';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { NATIVE_SPLASH_BACKGROUND } from '../../theme/colors';

const AUTO_ADVANCE_MS = 1450;
const BORDER_DURATION_MS = 1200;
const FRAME_SIZE = 154;
const FRAME_RADIUS = 24;
const FRAME_LENGTH = (FRAME_SIZE - FRAME_RADIUS * 2) * 4 + 2 * Math.PI * FRAME_RADIUS;
const AnimatedRect = Animated.createAnimatedComponent(Rect);

export default function Splash() {
  const navigation = useNavigation();
  const borderProgress = useSharedValue(1);

  const borderProps = useAnimatedProps(() => ({
    strokeDashoffset: FRAME_LENGTH * borderProgress.value,
  }));

  useEffect(() => {
    borderProgress.value = withTiming(0, { duration: BORDER_DURATION_MS });
    const timer = setTimeout(() => navigation.replace('Onboarding1'), AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [borderProgress, navigation]);

  return (
    <View style={styles.screen}>
      <View style={styles.logoFrame}>
        <Image source={require('../../../assets/splash-icon.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Asaan Dukaan" />
        <Svg pointerEvents="none" width={FRAME_SIZE} height={FRAME_SIZE} style={styles.border} viewBox={`0 0 ${FRAME_SIZE} ${FRAME_SIZE}`}>
          <AnimatedRect
            x="2"
            y="2"
            width={FRAME_SIZE - 4}
            height={FRAME_SIZE - 4}
            rx={FRAME_RADIUS}
            fill="none"
            stroke="#12A66E"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={`${FRAME_LENGTH} ${FRAME_LENGTH}`}
            animatedProps={borderProps}
          />
        </Svg>
      </View>
      <Text style={styles.credit}>Made by Basit Dev</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: NATIVE_SPLASH_BACKGROUND, alignItems: 'center', justifyContent: 'center' },
  logoFrame: { width: FRAME_SIZE, height: FRAME_SIZE, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 96, height: 96 },
  border: { position: 'absolute', left: 0, top: 0 },
  credit: { position: 'absolute', bottom: 30, color: 'rgba(255,255,255,0.72)', fontSize: 12, letterSpacing: 0.5 },
});
