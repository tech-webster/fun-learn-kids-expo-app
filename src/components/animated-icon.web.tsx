import React, { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { prepareAudio } from '@/utils/audio';
import { markSplashComplete } from '@/utils/splashState';
import classes from './animated-icon.module.css';

export const SPLASH_DISPLAY_DURATION_MS = 900;
export const SPLASH_EXIT_DURATION_MS = 350;
const DURATION = 300;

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
    // Pre-warm TTS voice cache while splash is displayed
    void prepareAudio();

    // 1. Initial gentle scale entrance
    Animated.spring(scaleAnim, {
      toValue: 1.0,
      friction: 7,
      tension: 40,
      useNativeDriver: false,
    }).start();

    // 2. Hold on screen for 2.0s, then perform smooth exit fade-out
    const exitTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: SPLASH_EXIT_DURATION_MS,
          easing: Easing.out(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1.08,
          duration: SPLASH_EXIT_DURATION_MS,
          easing: Easing.out(Easing.ease),
          useNativeDriver: false,
        }),
      ]).start(() => {
        finishSplash();
      });
    }, SPLASH_DISPLAY_DURATION_MS);

    // 3. Guaranteed safety fallback: Never get stuck on screen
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
        <View style={styles.ambientGlow} />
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
        <Image
          style={styles.splashImage}
          source={require('@/assets/images/splash-icon.png')}
          contentFit="contain"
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
        <Image style={styles.image} source={require('@/assets/images/splash-icon.png')} contentFit="contain" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
    zIndex: 1000,
    position: 'absolute',
    top: 128 / 2 + 138,
  },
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
  },
  image: {
    position: 'absolute',
    width: 90,
    height: 90,
  },
  background: {
    width: 128,
    height: 128,
    position: 'absolute',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999999,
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
  splashImage: {
    width: 240,
    height: 240,
  },
});
