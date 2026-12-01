import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { prepareAudio } from '@/utils/audio';
import { markSplashComplete } from '@/utils/splashState';

/**
 * Splash screen duration settings:
 * - SPLASH_DISPLAY_DURATION_MS: Duration (in ms) the logo is held on screen (900ms = 0.9s).
 * - SPLASH_EXIT_DURATION_MS: Duration (in ms) of the smooth zoom & fade transition.
 */
export const SPLASH_DISPLAY_DURATION_MS = 900;
export const SPLASH_EXIT_DURATION_MS = 350;

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const hasFinishedRef = useRef(false);

  const finishSplash = () => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    markSplashComplete();
    setVisible(false);
  };

  useEffect(() => {
    // 1. Hide native OS boot splash screen immediately and pre-warm TTS voices
    void SplashScreen.hideAsync().catch(() => {});
    void prepareAudio();

    // 2. Play gentle welcoming scale on initial entrance
    Animated.spring(scaleAnim, {
      toValue: 1.0,
      friction: 7,
      tension: 40,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    // 3. Hold the logo for the specified duration, then perform smooth exit fade-out
    const exitTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: SPLASH_EXIT_DURATION_MS,
          easing: Easing.out(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(scaleAnim, {
          toValue: 1.08,
          duration: SPLASH_EXIT_DURATION_MS,
          easing: Easing.out(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start(() => {
        finishSplash();
      });
    }, SPLASH_DISPLAY_DURATION_MS);

    // 4. Guaranteed safety net: Force transition even if animation callback gets throttled
    const safetyTimer = setTimeout(() => {
      finishSplash();
    }, SPLASH_DISPLAY_DURATION_MS + SPLASH_EXIT_DURATION_MS + 250);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(safetyTimer);
    };
  }, [fadeAnim, scaleAnim]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents={hasFinishedRef.current ? 'none' : 'box-none'}
      style={[
        styles.splashOverlay,
        {
          opacity: fadeAnim,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.splashContent,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Soft Ambient Halo */}
        <View style={styles.ambientGlow} />

        {/* Decorative Stars */}
        <View style={[styles.sparkleDecoration, styles.sparkleTopLeft]}>
          <Text style={styles.sparkleEmoji}>✨</Text>
        </View>
        <View style={[styles.sparkleDecoration, styles.sparkleTopRight]}>
          <Text style={styles.sparkleEmoji}>⭐</Text>
        </View>
        <View style={[styles.sparkleDecoration, styles.sparkleBottomLeft]}>
          <Text style={styles.sparkleEmoji}>🌟</Text>
        </View>
        <View style={[styles.sparkleDecoration, styles.sparkleBottomRight]}>
          <Text style={styles.sparkleEmoji}>✨</Text>
        </View>

        {/* FunLearn Kids Logo */}
        <Image
          style={styles.image}
          source={require('@/assets/images/splash-icon.png')}
          contentFit="contain"
          transition={200}
        />
      </Animated.View>
    </Animated.View>
  );
}

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <View style={styles.background} />
      <View style={styles.imageContainer}>
        <Image
          style={styles.animatedLogo}
          source={require('@/assets/images/splash-icon.png')}
          contentFit="contain"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    width: 201,
    height: 201,
    position: 'absolute',
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 128,
    height: 128,
    zIndex: 100,
  },
  image: {
    width: 240,
    height: 240,
  },
  animatedLogo: {
    width: 96,
    height: 96,
  },
  background: {
    borderRadius: 40,
    backgroundColor: '#E6F4FE',
    width: 128,
    height: 128,
    position: 'absolute',
  },
  splashContent: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  ambientGlow: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: '#FFFFFF',
    opacity: 0.8,
  },
  sparkleDecoration: {
    position: 'absolute',
    zIndex: 2,
  },
  sparkleTopLeft: {
    top: '32%',
    left: '18%',
  },
  sparkleTopRight: {
    top: '28%',
    right: '18%',
  },
  sparkleBottomLeft: {
    bottom: '30%',
    left: '20%',
  },
  sparkleBottomRight: {
    bottom: '32%',
    right: '20%',
  },
  sparkleEmoji: {
    fontSize: 26,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999999,
    elevation: 9999999,
  },
});
