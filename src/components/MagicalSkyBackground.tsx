/**
 * FunLearn Kids — Tropical Ocean & Island Sky Background.
 *
 * Designed to seamlessly match the "Climb the Island!" Mountain Waterfall Map:
 * - Daytime: Sunny tropical azure sky at the top, soft cumulus clouds, radiant golden sun,
 *   and ocean waters extending to the horizon.
 * - Night / Dark Mode: Deep starry twilight ocean with shimmering moonlit water reflections.
 */

import React, { useEffect } from 'react';
import { Dimensions, Platform, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export type MagicalSkyBackgroundProps = {
  isDark?: boolean;
};

// Fluffy cartoon clouds configuration along the sky horizon
interface CloudConfig {
  id: number;
  top: number;
  left?: number;
  right?: number;
  scale: number;
  driftRange: number;
  duration: number;
  delay: number;
  opacity: number;
}

const CLOUDS_DATA: CloudConfig[] = [
  { id: 1, top: 25, left: -25, scale: 1.05, driftRange: 20, duration: 8000, delay: 0, opacity: 0.92 },
  { id: 2, top: 75, right: -30, scale: 0.95, driftRange: -24, duration: 8800, delay: 400, opacity: 0.88 },
  { id: 3, top: 160, left: -20, scale: 1.15, driftRange: 22, duration: 9200, delay: 200, opacity: 0.90 },
  { id: 4, top: 240, right: -25, scale: 1.0, driftRange: -18, duration: 8400, delay: 600, opacity: 0.86 },
];

function FloatingCloud({ cloud }: { cloud: CloudConfig }) {
  const driftX = useSharedValue(0);

  useEffect(() => {
    driftX.value = withDelay(
      cloud.delay,
      withRepeat(
        withSequence(
          withTiming(cloud.driftRange, { duration: cloud.duration, easing: Easing.inOut(Easing.sin) }),
          withTiming(-cloud.driftRange, { duration: cloud.duration, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );
  }, [cloud]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: driftX.value }, { scale: cloud.scale }],
  }));

  return (
    <Animated.View
      style={[
        styles.cloudWrapper,
        {
          top: cloud.top,
          left: cloud.left,
          right: cloud.right,
          opacity: cloud.opacity,
        },
        animStyle,
      ]}
      pointerEvents="none"
    >
      <View style={styles.cloudPill}>
        <View style={styles.cloudPuffLarge} />
        <View style={styles.cloudPuffMedium} />
        <View style={styles.cloudPuffSmall} />
      </View>
    </Animated.View>
  );
}

/**
 * Radiant Golden Tropical Sun with gentle pulsating sunbeam halo
 */
function TropicalSun({ isDark }: { isDark: boolean }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.96, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, [pulse]);

  const sunAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  if (isDark) {
    return (
      <View style={styles.moonWrap} pointerEvents="none">
        <Text style={{ fontSize: 36 }}>🌙</Text>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.sunWrap, sunAnimStyle]} pointerEvents="none">
      <View style={styles.sunRays} />
      <Text style={styles.sunEmoji}>☀️</Text>
    </Animated.View>
  );
}

/**
 * Distant Sailboat gliding on the ocean horizon
 */
function DistantSailboat() {
  const drift = useSharedValue(0);

  useEffect(() => {
    drift.value = withRepeat(
      withSequence(
        withTiming(16, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
        withTiming(-16, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, [drift]);

  const boatStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drift.value }],
  }));

  return (
    <Animated.View style={[styles.sailboatWrap, boatStyle]} pointerEvents="none">
      <Text style={{ fontSize: 18, opacity: 0.85 }}>⛵</Text>
    </Animated.View>
  );
}

export function MagicalSkyBackground({ isDark = false }: MagicalSkyBackgroundProps) {
  // Tropical Ocean & Sky Palette
  // Sunny daytime: deep cerulean top -> brilliant azure -> tropical turquoise ocean
  // Dark mode: mystical deep indigo ocean with bioluminescent cyan tones
  const gradientColors = isDark
    ? (['#061124', '#091A36', '#0E2952', '#143C74', '#1A4D94'] as const)
    : (['#0277BD', '#0288D1', '#2196F3', '#2BA1EB', '#2BA1EB'] as const);
  const gradientLocations = isDark
    ? ([0, 0.25, 0.5, 0.75, 1.0] as const)
    : ([0, 0.12, 0.22, 0.32, 1.0] as const);

  return (
    <View style={styles.fullScreen} pointerEvents="none">
      {/* 1. Base Tropical Ocean & Sky Gradient */}
      <LinearGradient
        colors={gradientColors}
        locations={gradientLocations}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.absoluteFillView}
      />

      {/* 2. Radiant Tropical Sun / Crescent Moon */}
      <TropicalSun isDark={isDark} />

      {/* 3. Fluffy Drifting Cumulus Clouds */}
      <View style={styles.absoluteFillView} pointerEvents="none">
        {CLOUDS_DATA.map((cloud) => (
          <FloatingCloud key={cloud.id} cloud={cloud} />
        ))}
      </View>

      {/* 4. Distant Ocean Sailboat */}
      <DistantSailboat />
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    zIndex: -1,
  },
  absoluteFillView: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  // Fluffy Cartoon Clouds
  cloudWrapper: {
    position: 'absolute',
    zIndex: 2,
  },
  cloudPill: {
    width: 130,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#01579B',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  cloudPuffLarge: {
    position: 'absolute',
    top: -22,
    left: 36,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
  },
  cloudPuffMedium: {
    position: 'absolute',
    top: -14,
    left: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  cloudPuffSmall: {
    position: 'absolute',
    top: -12,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },

  // Tropical Sun
  sunWrap: {
    position: 'absolute',
    top: 36,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  sunRays: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255, 235, 59, 0.22)',
  },
  sunEmoji: {
    fontSize: 44,
  },
  moonWrap: {
    position: 'absolute',
    top: 40,
    right: 30,
    zIndex: 1,
  },

  // Distant Sailboat
  sailboatWrap: {
    position: 'absolute',
    top: 180,
    right: 36,
    zIndex: 1,
  },

  // Ocean Ripples
  oceanRipplesContainer: {
    position: 'absolute',
    top: 320,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  waveRipplesText: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.28,
    letterSpacing: 18,
  },
});
