/**
 * FunLearn Kids — Full-Screen HD Animated Introductory Front Page.
 *
 * Guaranteed 100% Full-Screen display on all devices (Desktop PC, Tablet, and Mobile):
 * - Positioned fixed with 100vw x 100vh on Web, ensuring zero margins or container clipping.
 * - Full-screen 3D cartoon landscape scenery covers edge-to-edge.
 * - Dynamic layout scaling:
 *   - On Desktop PC: Wide panoramic two-column layout utilizing the full widescreen display.
 *   - On Mobile: Perfectly proportioned vertical layout fitting 100% of the screen height and width.
 * - Clean original design with single interactive 3D "Tap to Play" button.
 * - Child-friendly background music plays as soon as the page opens.
 * - The game opens strictly when the user taps the "Tap to Play" button.
 */

import React, { useEffect, useRef } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  playIntroPageWelcome,
  playSound,
  speak,
  startBackgroundMusic,
  triggerVibration,
  unlockAudioContext,
} from '@/utils/audio';
import { hideIntroScreen } from '@/utils/introState';
import { isSplashActive, subscribeSplashState } from '@/utils/splashState';

export type WelcomeIntroScreenProps = {
  /** Called when user taps the Play button to enter the main game */
  onPlay?: () => void;
};

export default function WelcomeIntroScreen({ onPlay }: WelcomeIntroScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Responsive layout: widescreen stage for desktop/tablet, touch-friendly scroll for mobile
  const isPC = windowWidth >= 768 && windowWidth > windowHeight;

  // Bouncing and pulsing animations for the Play button
  const pulseScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.4);
  const sparkleRotate = useSharedValue(0);

  // Cloud and mascot floating animations
  const cloud1X = useSharedValue(-20);
  const cloud2X = useSharedValue(20);
  const mascotBob = useSharedValue(0);
  const balloonFloat = useSharedValue(0);
  const isTransitioningRef = useRef(false);
  const voiceStartedRef = useRef(false);

  useEffect(() => {
    // Gentle breathing / pulse on Play button
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 650 }),
        withTiming(0.97, { duration: 600 }),
      ),
      -1,
      true,
    );

    // Glowing border pulse
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.9, { duration: 650 }),
        withTiming(0.35, { duration: 600 }),
      ),
      -1,
      true,
    );

    // Sparkle gentle rotation
    sparkleRotate.value = withRepeat(
      withTiming(360, { duration: 8000 }),
      -1,
      false,
    );

    // Clouds drifting
    cloud1X.value = withRepeat(
      withSequence(
        withTiming(25, { duration: 4200 }),
        withTiming(-20, { duration: 4200 }),
      ),
      -1,
      true,
    );

    cloud2X.value = withRepeat(
      withSequence(
        withTiming(-22, { duration: 4800 }),
        withTiming(20, { duration: 4800 }),
      ),
      -1,
      true,
    );

    // Mascot gentle floating
    mascotBob.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 1800 }),
        withTiming(4, { duration: 1800 }),
      ),
      -1,
      true,
    );

    // Balloon gentle swaying
    balloonFloat.value = withRepeat(
      withSequence(
        withTiming(-14, { duration: 2500 }),
        withTiming(4, { duration: 2500 }),
      ),
      -1,
      true,
    );
  }, [balloonFloat, cloud1X, cloud2X, glowOpacity, mascotBob, pulseScale, sparkleRotate]);

  // Play the welcome voice immediately as soon as the splash screen completes,
  // with a Web user-gesture fallback if the browser blocks pre-gesture autoplay.
  useEffect(() => {
    let initialAttempted = false;
    let bgmTimer: ReturnType<typeof setTimeout> | null = null;

    const startAudio = (fromGesture = false) => {
      if (isTransitioningRef.current || voiceStartedRef.current) return;
      if (!fromGesture && initialAttempted) return;
      if (!fromGesture) {
        initialAttempted = true;
      }

      unlockAudioContext();
      if (Platform.OS !== 'web') {
        voiceStartedRef.current = true;
      }
      void playIntroPageWelcome({
        onStart: () => {
          voiceStartedRef.current = true;
        },
      });

      if (!bgmTimer) {
        bgmTimer = setTimeout(() => {
          bgmTimer = null;
          if (!isTransitioningRef.current) {
            startBackgroundMusic();
          }
        }, 80);
      }
    };

    let unsubSplash: (() => void) | null = null;
    if (isSplashActive()) {
      unsubSplash = subscribeSplashState((active) => {
        if (!active) {
          startAudio(false);
        }
      });
    } else {
      startAudio(false);
    }

    // On Web, unlock AudioContext on first pointer touch, and if pre-gesture speech
    // was blocked by browser autoplay policy, trigger intro speech on first click/key
    // outside interactive play/card buttons.
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      const cleanupListeners = () => {
        if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
          window.removeEventListener('pointerdown', onUnlockTouch);
          window.removeEventListener('touchstart', onUnlockTouch);
          window.removeEventListener('click', onFirstGesture);
          window.removeEventListener('keydown', onFirstGesture);
        }
      };
      const onUnlockTouch = () => {
        unlockAudioContext();
      };
      const onFirstGesture = (event?: Event) => {
        unlockAudioContext();
        if (isSplashActive()) {
          return;
        }
        const isTapToPlayTarget =
          typeof Element !== 'undefined' &&
          event?.target instanceof Element &&
          Boolean(event.target.closest('[data-testid="tap-to-play-button"]'));
        if (!voiceStartedRef.current && !isTransitioningRef.current && !isTapToPlayTarget) {
          startAudio(true);
        }
        cleanupListeners();
      };
      window.addEventListener('pointerdown', onUnlockTouch, { passive: true });
      window.addEventListener('touchstart', onUnlockTouch, { passive: true });
      window.addEventListener('click', onFirstGesture, { passive: true });
      window.addEventListener('keydown', onFirstGesture, { passive: true });

      return () => {
        if (unsubSplash) unsubSplash();
        if (bgmTimer) clearTimeout(bgmTimer);
        cleanupListeners();
      };
    }

    return () => {
      if (unsubSplash) unsubSplash();
      if (bgmTimer) clearTimeout(bgmTimer);
    };
  }, []);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const animatedGlowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const animatedSparkleStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sparkleRotate.value}deg` }],
  }));

  const animatedCloud1Style = useAnimatedStyle(() => ({
    transform: [{ translateX: cloud1X.value }],
  }));

  const animatedCloud2Style = useAnimatedStyle(() => ({
    transform: [{ translateX: cloud2X.value }],
  }));

  const animatedMascotStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: mascotBob.value }],
  }));

  const animatedBalloonStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: balloonFloat.value }],
  }));

  // The game opens ONLY after the user taps the 'Tap to Play' button
  const handlePlayPress = () => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    voiceStartedRef.current = true;

    unlockAudioContext();
    startBackgroundMusic();
    triggerVibration('medium');
    void playSound('celebrate');

    // Open the game
    hideIntroScreen();
    if (onPlay) {
      onPlay();
    }
  };

  // Speaks the card title immediately with pleasant sound feedback (does NOT open the game)
  const handleCardTap = (cardTitle: string) => {
    voiceStartedRef.current = true;
    unlockAudioContext();
    triggerVibration('selection');
    void speak(cardTitle, {
      interrupt: true,
      rate: 0.98,
      pitch: 1.1,
      language: 'en-IN',
    });
    void playSound('pop');
  };

  // Speaks cheerful greeting immediately when tapping the hero card
  const handleMascotTap = () => {
    voiceStartedRef.current = true;
    unlockAudioContext();
    triggerVibration('selection');
    void speak('Hello! Tap to Play!', {
      interrupt: true,
      rate: 1.0,
      pitch: 1.1,
      language: 'en-IN',
    });
    void playSound('pop');
  };

  return (
    <View style={styles.rootContainer}>
      {/* ------------------------------------------------------------------ */}
      {/*        Full-Screen Ultra-HD Landscape Scenery Background           */}
      {/* ------------------------------------------------------------------ */}
      <Image
        source={require('@/assets/images/kids-frontpage-bg.jpg')}
        style={styles.bgImage}
        resizeMode="cover"
      />

      {/* Floating Animated Clouds */}
      <Animated.View style={[styles.floatingCloud, styles.cloudTopLeft, animatedCloud1Style]} pointerEvents="none">
        <Text style={styles.cloudEmoji}>☁️</Text>
      </Animated.View>
      <Animated.View style={[styles.floatingCloud, styles.cloudTopRight, animatedCloud2Style]} pointerEvents="none">
        <Text style={styles.cloudEmoji}>☁️</Text>
      </Animated.View>

      {/* Floating Hot Air Balloon */}
      <Animated.View style={[styles.floatingBalloon, animatedBalloonStyle]} pointerEvents="none">
        <Text style={styles.balloonEmoji}>🎈</Text>
      </Animated.View>

      {/* ------------------------------------------------------------------ */}
      {/*            Responsive Layout Container (PC vs Mobile)              */}
      {/* ------------------------------------------------------------------ */}
      {isPC ? (
        /* ================================================================ */
        /*              PC / Desktop Widescreen Full-Page Stage             */
        /* ================================================================ */
        <View
          pointerEvents="box-none"
          style={[
            styles.pcFullContainer,
            {
              paddingTop: Math.max(insets.top, 24),
              paddingBottom: Math.max(insets.bottom, 24),
            },
          ]}
        >
          {/* Top Title Bar across PC */}
          <View style={styles.pcHeaderBanner}>
            <View style={styles.pcTitleBadge}>
              <Text style={styles.pcTitleMain}>🌈 Kids Learning 🌈</Text>
              <View style={styles.pcWoodSign}>
                <Text style={styles.pcWoodText}>✨ Through Play! ✨</Text>
              </View>
            </View>
          </View>

          {/* Panoramic Center Stage */}
          <View pointerEvents="box-none" style={styles.pcStageRow}>
            {/* Left: 3D Mascot Illustration Card */}
            <Animated.View style={[styles.pcMascotCard, animatedMascotStyle]}>
              <Pressable
                onPress={handleMascotTap}
                style={({ pressed }) => [styles.mascotPressable, pressed && styles.cardPressed]}
                accessibilityRole="image"
                accessibilityLabel="Barnaby Bear and Friends"
              >
                <Image
                  source={require('@/assets/images/kids-mascot-duo.jpg')}
                  style={styles.pcMascotImage}
                  resizeMode="contain"
                />
              </Pressable>
            </Animated.View>

            {/* Right: Learning Platform Card & 4 Adventure Islands */}
            <View pointerEvents="box-none" style={styles.pcRightColumn}>
              {/* Educational Intro Banner */}
              <View style={styles.platformBanner}>
                <Text style={styles.platformBannerTitle}>
                  An Interactive Learning Platform for Preschool Kids
                </Text>
                <Text style={styles.platformBannerSub}>
                  Learn Alphabets, Numbers, Colors, Shapes and more through Fun Games!
                </Text>
              </View>

              {/* 4 Interactive Feature Cards */}
              <View style={styles.pcCardsGrid}>
                {/* 1. Alphabet Games */}
                <Pressable
                  onPress={() => handleCardTap('Alphabet Games!')}
                  style={({ pressed }) => [styles.featureCard, styles.cardAlphabet, pressed && styles.cardPressed]}
                >
                  <Text style={styles.cardEmoji}>🅰️🅱️</Text>
                  <Text style={styles.cardTitle}>Alphabet</Text>
                  <Text style={styles.cardSubtitle}>Games</Text>
                </Pressable>

                {/* 2. Numbers Fun */}
                <Pressable
                  onPress={() => handleCardTap('Numbers Fun!')}
                  style={({ pressed }) => [styles.featureCard, styles.cardNumbers, pressed && styles.cardPressed]}
                >
                  <Text style={styles.cardEmoji}>1️⃣2️⃣</Text>
                  <Text style={styles.cardTitle}>Numbers</Text>
                  <Text style={styles.cardSubtitle}>Fun</Text>
                </Pressable>

                {/* 3. Colors & Shapes */}
                <Pressable
                  onPress={() => handleCardTap('Colors and Shapes!')}
                  style={({ pressed }) => [styles.featureCard, styles.cardColors, pressed && styles.cardPressed]}
                >
                  <Text style={styles.cardEmoji}>🎨🔷</Text>
                  <Text style={styles.cardTitle}>Colors &</Text>
                  <Text style={styles.cardSubtitle}>Shapes</Text>
                </Pressable>

                {/* 4. Smart Puzzles */}
                <Pressable
                  onPress={() => handleCardTap('Smart Puzzles!')}
                  style={({ pressed }) => [styles.featureCard, styles.cardPuzzle, pressed && styles.cardPressed]}
                >
                  <Text style={styles.cardEmoji}>🔍⭐</Text>
                  <Text style={styles.cardTitle}>Smart</Text>
                  <Text style={styles.cardSubtitle}>Puzzles</Text>
                </Pressable>
              </View>

              {/* Primary "Tap to Play" Button - opens the game */}
              <View style={styles.pcPlaySection}>
                <Animated.View style={[styles.playButtonWrapper, animatedButtonStyle]}>
                  <Animated.View style={[styles.playButtonGlow, animatedGlowStyle]} />
                  <Pressable
                    onPress={handlePlayPress}
                    hitSlop={{ top: 15, bottom: 15, left: 20, right: 20 }}
                    style={({ pressed }) => [
                      styles.playButton,
                      styles.pcPlayButton,
                      pressed && styles.playButtonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Tap to Play Game"
                    testID="tap-to-play-button"
                  >
                    <View style={styles.buttonGloss} pointerEvents="none" />
                    <Animated.View style={[styles.sparkleWrap, animatedSparkleStyle]}>
                      <Text style={styles.sparkleIcon}>✨</Text>
                    </Animated.View>
                    <View style={styles.playIconBadge}>
                      <Text style={styles.playTriangle}>▶</Text>
                    </View>
                    <View style={styles.buttonTextColumn}>
                      <Text style={styles.playMainText}>Tap to Play</Text>
                      <Text style={styles.playSubText}>Start Your Adventure!</Text>
                    </View>
                    <Text style={styles.playArrow}>➔</Text>
                  </Pressable>
                </Animated.View>
              </View>
            </View>
          </View>
        </View>
      ) : (
        /* ================================================================ */
        /*              Mobile Full-Screen Proportional Layout              */
        /* ================================================================ */
        <ScrollView
          style={styles.mobileScroll}
          contentContainerStyle={[
            styles.mobileFullContainer,
            {
              paddingTop: Math.max(insets.top, 16),
              paddingBottom: Math.max(insets.bottom, 24),
              minHeight: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          {/* Top Title Banner */}
          <View style={styles.mobileTitleBlock}>
            <Text style={styles.mobileTitleMain}>🌈 Kids Learning 🌈</Text>
            <View style={styles.mobileWoodSign}>
              <Text style={styles.mobileWoodText}>✨ Through Play! ✨</Text>
            </View>
          </View>

          {/* 3D Mascot Duo Hero */}
          <Animated.View style={[styles.mobileMascotCard, animatedMascotStyle]}>
            <Pressable
              onPress={handleMascotTap}
              style={({ pressed }) => [styles.mascotPressable, pressed && styles.cardPressed]}
              accessibilityRole="image"
              accessibilityLabel="Barnaby Bear and Friends"
            >
              <Image
                source={require('@/assets/images/kids-mascot-duo.jpg')}
                style={styles.mobileMascotImage}
                resizeMode="contain"
              />
            </Pressable>
          </Animated.View>

          {/* Preschool Platform Card */}
          <View style={styles.platformBannerMobile}>
            <Text style={styles.platformBannerTitleMobile}>
              An Interactive Learning Platform for Preschool Kids
            </Text>
            <Text style={styles.platformBannerSubMobile}>
              Learn Alphabets, Numbers, Colors, Shapes and more through Fun Games!
            </Text>
          </View>

          {/* 4 Interactive Feature Cards Row */}
          <View style={styles.mobileCardsGrid}>
            <Pressable
              onPress={() => handleCardTap('Alphabet Games!')}
              style={({ pressed }) => [styles.mobileFeatureCard, styles.cardAlphabet, pressed && styles.cardPressed]}
            >
              <Text style={styles.mobileCardEmoji}>🅰️</Text>
              <Text style={styles.mobileCardTitle}>Alphabet</Text>
            </Pressable>

            <Pressable
              onPress={() => handleCardTap('Numbers Fun!')}
              style={({ pressed }) => [styles.mobileFeatureCard, styles.cardNumbers, pressed && styles.cardPressed]}
            >
              <Text style={styles.mobileCardEmoji}>🔢</Text>
              <Text style={styles.mobileCardTitle}>Numbers</Text>
            </Pressable>

            <Pressable
              onPress={() => handleCardTap('Colors and Shapes!')}
              style={({ pressed }) => [styles.mobileFeatureCard, styles.cardColors, pressed && styles.cardPressed]}
            >
              <Text style={styles.mobileCardEmoji}>🎨</Text>
              <Text style={styles.mobileCardTitle}>Colors</Text>
            </Pressable>

            <Pressable
              onPress={() => handleCardTap('Smart Puzzles!')}
              style={({ pressed }) => [styles.mobileFeatureCard, styles.cardPuzzle, pressed && styles.cardPressed]}
            >
              <Text style={styles.mobileCardEmoji}>🔍</Text>
              <Text style={styles.mobileCardTitle}>Puzzles</Text>
            </Pressable>
          </View>

          {/* Primary "Tap to Play" Button - opens the game */}
          <View style={styles.mobilePlaySection}>
            <Animated.View style={[styles.playButtonWrapper, animatedButtonStyle]}>
              <Animated.View style={[styles.playButtonGlow, animatedGlowStyle]} />
              <Pressable
                onPress={handlePlayPress}
                hitSlop={{ top: 15, bottom: 15, left: 20, right: 20 }}
                style={({ pressed }) => [
                  styles.playButton,
                  styles.mobilePlayButton,
                  pressed && styles.playButtonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Tap to Play Game"
                testID="tap-to-play-button"
              >
                <View style={styles.buttonGloss} pointerEvents="none" />
                <Animated.View style={[styles.sparkleWrap, animatedSparkleStyle]}>
                  <Text style={styles.sparkleIcon}>✨</Text>
                </Animated.View>
                <View style={styles.playIconBadge}>
                  <Text style={styles.playTriangle}>▶</Text>
                </View>
                <View style={styles.buttonTextColumn}>
                  <Text style={styles.playMainText}>Tap to Play</Text>
                  <Text style={styles.playSubText}>Start Your Adventure!</Text>
                </View>
                <Text style={styles.playArrow}>➔</Text>
              </Pressable>
            </Animated.View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  rootContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#E6F4FE',
    zIndex: 999999,
    overflow: 'hidden',
  },

  bgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },

  // Floating background decorations
  floatingCloud: {
    position: 'absolute',
    opacity: 0.9,
  },
  cloudTopLeft: {
    top: '4%',
    left: '6%',
  },
  cloudTopRight: {
    top: '6%',
    right: '8%',
  },
  cloudEmoji: {
    fontSize: 54,
  },
  floatingBalloon: {
    position: 'absolute',
    top: '16%',
    right: '5%',
    opacity: 0.85,
  },
  balloonEmoji: {
    fontSize: 40,
  },

  /* -------------------------------------------------------------------------- */
  /*                             PC Widescreen Styles                           */
  /* -------------------------------------------------------------------------- */
  pcFullContainer: {
    width: Platform.OS === 'web' ? ('100vw' as any) : '100%',
    height: Platform.OS === 'web' ? ('100vh' as any) : '100%',
    paddingHorizontal: 48,
    justifyContent: 'space-between',
    zIndex: 10,
    ...(Platform.OS === 'web' ? { boxSizing: 'border-box' as any } : {}),
  },
  pcHeaderBanner: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  pcTitleBadge: {
    alignItems: 'center',
  },
  pcTitleMain: {
    fontSize: 44,
    fontWeight: '900',
    color: '#FFD600',
    letterSpacing: 1.5,
    ...Platform.select({
      web: {
        textShadow: '0 4px 8px rgba(0,0,0,0.5)',
      },
      default: {
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 3 },
        textShadowRadius: 8,
      },
    }),
  },
  pcWoodSign: {
    backgroundColor: '#FF1744',
    borderRadius: 20,
    borderWidth: 3.5,
    borderColor: '#FF80AB',
    paddingHorizontal: 32,
    paddingVertical: 4,
    shadowColor: '#B71C1C',
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  pcWoodText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },

  pcStageRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 40,
    paddingVertical: 8,
  },
  pcMascotCard: {
    flex: 1,
    maxWidth: 440,
    height: '92%',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 32,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    padding: 12,
    shadowColor: '#002B49',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotPressable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pcMascotImage: {
    width: '100%',
    height: '94%',
  },

  pcRightColumn: {
    flex: 1.3,
    maxWidth: 620,
    height: '95%',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  platformBanner: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#FFD54F',
    paddingHorizontal: 20,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  platformBannerTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#6A1B9A',
    textAlign: 'center',
  },
  platformBannerSub: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4E342E',
    textAlign: 'center',
    marginTop: 2,
  },

  pcCardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  featureCard: {
    width: '48%',
    borderRadius: 20,
    borderWidth: 3,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  cardAlphabet: {
    backgroundColor: '#FFF0F5',
    borderColor: '#FF4081',
  },
  cardNumbers: {
    backgroundColor: '#FFF8E1',
    borderColor: '#FFB300',
  },
  cardColors: {
    backgroundColor: '#F3E5F5',
    borderColor: '#AB47BC',
  },
  cardPuzzle: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  cardEmoji: {
    fontSize: 30,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#263238',
  },
  cardSubtitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#546E7A',
  },
  cardPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },

  pcPlaySection: {
    alignItems: 'center',
    marginTop: 6,
  },

  /* -------------------------------------------------------------------------- */
  /*                            Mobile Portrait Styles                          */
  /* -------------------------------------------------------------------------- */
  mobileScroll: {
    flex: 1,
    width: '100%',
    zIndex: 10,
  },
  mobileFullContainer: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    alignItems: 'center',
    flexGrow: 1,
    gap: 12,
    zIndex: 10,
    ...(Platform.OS === 'web' ? { boxSizing: 'border-box' as any } : {}),
  },
  mobileTitleBlock: {
    alignItems: 'center',
    gap: 2,
  },
  mobileTitleMain: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FFD600',
    letterSpacing: 1,
    ...Platform.select({
      web: { textShadow: '0 3px 6px rgba(0,0,0,0.5)' },
      default: {
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 6,
      },
    }),
  },
  mobileWoodSign: {
    backgroundColor: '#FF1744',
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#FF80AB',
    paddingHorizontal: 18,
    paddingVertical: 2,
  },
  mobileWoodText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  mobileMascotCard: {
    width: '92%',
    maxWidth: 320,
    height: '34%',
    maxHeight: 240,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#FFFFFF',
    padding: 8,
    shadowColor: '#002B49',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileMascotImage: {
    width: '100%',
    height: '100%',
  },

  platformBannerMobile: {
    width: '94%',
    maxWidth: 340,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FFD54F',
    paddingHorizontal: 14,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  platformBannerTitleMobile: {
    fontSize: 13,
    fontWeight: '900',
    color: '#6A1B9A',
    textAlign: 'center',
  },
  platformBannerSubMobile: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4E342E',
    textAlign: 'center',
    marginTop: 1,
  },

  mobileCardsGrid: {
    width: '96%',
    maxWidth: 360,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  mobileFeatureCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 2,
    paddingVertical: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  mobileCardEmoji: {
    fontSize: 20,
    marginBottom: 2,
  },
  mobileCardTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#37474F',
  },

  mobilePlaySection: {
    width: '100%',
    alignItems: 'center',
    marginTop: 6,
  },

  /* -------------------------------------------------------------------------- */
  /*                            Primary Button Styles                           */
  /* -------------------------------------------------------------------------- */
  playButtonWrapper: {
    position: 'relative',
    alignItems: 'center',
  },
  pcPlayButton: {
    paddingVertical: 14,
    paddingHorizontal: 36,
    minWidth: 320,
  },
  mobilePlayButton: {
    paddingVertical: 10,
    paddingHorizontal: 22,
    minWidth: 250,
  },
  playButtonGlow: {
    position: 'absolute',
    top: -6,
    bottom: -6,
    left: -6,
    right: -6,
    borderRadius: 42,
    backgroundColor: '#FFD600',
    ...Platform.select({
      web: { filter: 'blur(10px)' },
      default: {
        shadowColor: '#FF9100',
        shadowOpacity: 1,
        shadowRadius: 22,
        elevation: 12,
      },
    }),
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF9100',
    borderRadius: 36,
    borderWidth: 3.5,
    borderColor: '#FFD600',
    gap: 10,
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 20px rgba(255, 145, 0, 0.6), inset 0 2px 4px rgba(255, 255, 255, 0.4)',
        cursor: 'pointer',
      },
      default: {
        shadowColor: '#E65100',
        shadowOpacity: 0.5,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 5 },
        elevation: 10,
      },
    }),
  },
  buttonGloss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  playButtonPressed: {
    transform: [{ scale: 0.95 }],
    backgroundColor: '#E65100',
    opacity: 0.95,
  },
  playIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFEB3B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  playTriangle: {
    fontSize: 16,
    color: '#8E24AA',
    fontWeight: '900',
    marginLeft: 2,
  },
  buttonTextColumn: {
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  playMainText: {
    fontSize: 21,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.6,
    lineHeight: 23,
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 3,
  },
  playSubText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F8BBD0',
    letterSpacing: 0.4,
    lineHeight: 12,
  },
  playArrow: {
    fontSize: 21,
    fontWeight: '900',
    color: '#FFEB3B',
    marginLeft: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  sparkleWrap: {
    marginRight: -2,
  },
  sparkleIcon: {
    fontSize: 19,
  },
});
