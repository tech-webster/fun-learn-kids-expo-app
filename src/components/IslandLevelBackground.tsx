/**
 * FunLearn Kids — Island Level Background.
 *
 * Implements the immersive Realistic Tropical Island environment inside all game levels:
 * - High-resolution realistic tropical island artwork (matching the front page island map).
 * - Translucent sunny lagoon mist overlay preserving high text contrast & legibility.
 * - Animated shimmering water glints (✨) pulsing over the tropical waters.
 * - Gentle ambient island breeze particles (sun sparkles, drifting tropical clouds).
 * - Full Dark Mode support with starry nighttime lagoon ambiance.
 */

import React, { useEffect } from 'react';
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/utils/themeState';

/**
 * Animated Water Shimmer Glint on the turquoise ocean waters
 */
export function WaterGlint({
  xRatio,
  yRatio,
  delay = 0,
  size = 20,
}: {
  xRatio: number;
  yRatio: number;
  delay?: number;
  size?: number;
}) {
  const scale = useSharedValue(0.6);
  const opacity = useSharedValue(0.15);

  useEffect(() => {
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.25, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.55, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.9, { duration: 1500 }),
          withTiming(0.15, { duration: 1500 }),
        ),
        -1,
        true,
      ),
    );
  }, [delay, scale, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.waterGlintWrap,
        {
          left: `${xRatio * 100}%`,
          top: `${yRatio * 100}%`,
          marginLeft: -size / 2,
          marginTop: -size / 2,
        },
        animStyle,
      ]}
      pointerEvents="none"
    >
      <Text style={[styles.waterGlintEmoji, { fontSize: size }]}>✨</Text>
    </Animated.View>
  );
}

/**
 * Drifting Tropical Cloud
 */
function DriftingCloud({
  topRatio,
  duration,
  startLeft,
  fontSize = 32,
  screenWidth = 480,
}: {
  topRatio: number;
  duration: number;
  startLeft: number;
  fontSize?: number;
  screenWidth?: number;
}) {
  const transX = useSharedValue(startLeft);

  useEffect(() => {
    transX.value = withRepeat(
      withSequence(
        withTiming(screenWidth + 60, { duration, easing: Easing.linear }),
        withTiming(-80, { duration: 0 }),
      ),
      -1,
      false,
    );
  }, [duration, screenWidth, startLeft, transX]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: transX.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.cloudWrap,
        { top: `${topRatio * 100}%` },
        animStyle,
      ]}
      pointerEvents="none"
    >
      <Text style={[styles.cloudEmoji, { fontSize }]}>☁️</Text>
    </Animated.View>
  );
}

export type IslandLevelBackgroundProps = {
  isDark?: boolean;
  children?: React.ReactNode;
};

export default function IslandLevelBackground({
  isDark: propIsDark,
  children,
}: IslandLevelBackgroundProps) {
  const { isDark: themeIsDark } = useAppTheme();
  const isDark = propIsDark ?? themeIsDark;
  const { width } = useWindowDimensions();
  const effectiveWidth = Platform.OS === 'web' ? Math.min(width, 480) : width;

  return (
    <View style={styles.container} pointerEvents="box-none">
      {/* 1. Realistic 3D Tropical Island Artwork */}
      <Image
        source={require('@/assets/images/island_level_bg.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      {/* 2. Soft Translucent Scenic Glass Overlay (guarantees crisp contrast for all game text & cards) */}
      <View
        style={[
          styles.overlay,
          isDark ? styles.overlayDark : styles.overlayLight,
        ]}
        pointerEvents="none"
      />

      {/* 3. Subtle Sunny Top Vignette / Lagoon Tint */}
      <View
        style={[
          styles.vignette,
          isDark ? styles.vignetteDark : styles.vignetteLight,
        ]}
        pointerEvents="none"
      />

      {/* 4. Sparkling Water Glints across the tropical ocean */}
      <WaterGlint xRatio={0.18} yRatio={0.16} delay={0} size={22} />
      <WaterGlint xRatio={0.82} yRatio={0.22} delay={600} size={24} />
      <WaterGlint xRatio={0.12} yRatio={0.52} delay={1200} size={18} />
      <WaterGlint xRatio={0.88} yRatio={0.64} delay={400} size={20} />
      <WaterGlint xRatio={0.25} yRatio={0.82} delay={900} size={26} />
      <WaterGlint xRatio={0.78} yRatio={0.88} delay={1400} size={22} />

      {/* 5. Drifting Tropical Atmosphere Clouds */}
      <DriftingCloud topRatio={0.06} duration={28000} startLeft={-20} fontSize={28} screenWidth={effectiveWidth} />
      <DriftingCloud topRatio={0.34} duration={38000} startLeft={180} fontSize={24} screenWidth={effectiveWidth} />

      {/* 6. Children / Game View content on top */}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    zIndex: 0,
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlayLight: {
    // Gentle sunny lagoon mist: lets the island artwork show through richly while enhancing readability
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  overlayDark: {
    // Nighttime tropical island lagoon
    backgroundColor: 'rgba(10, 16, 32, 0.68)',
  },
  vignette: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 140,
  },
  vignetteLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  vignetteDark: {
    backgroundColor: 'rgba(5, 10, 24, 0.45)',
  },
  waterGlintWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  waterGlintEmoji: {
    textShadowColor: 'rgba(255, 255, 255, 0.95)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  cloudWrap: {
    position: 'absolute',
    opacity: 0.38,
    zIndex: 1,
  },
  cloudEmoji: {
    textShadowColor: 'rgba(255, 255, 255, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
