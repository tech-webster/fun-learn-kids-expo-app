/**
 * FunLearn Kids — level completion celebration.
 *
 * An interactive, joyful celebration modal shown after finishing a level:
 * - Big vibrant "CONGRATULATIONS!" Ribbon banner with glowing sparkles.
 * - Cheerful animated confetti and floating balloons (🎈) in the background.
 * - Triumphant trophy (🏆) with celebratory particle bursts.
 * - Encouraging praise badges: "AMAZING JOB!", "YOU'RE A SUPERSTAR!", "FANTASTIC WORK!".
 * - Playful voice encouragement & audio celebration sound effect.
 * - 3 animated gold stars popping in with springy delight.
 * - Big, kid-friendly "Next Level ➔" button with tactile press feedback.
 * - "Play Again" and "Map" navigation options.
 */

import { useEffect, useMemo, useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { StarCount } from '@/types/game';
import { playCelebration, playSound, speak, triggerVibration } from '@/utils/audio';
import { useAppTheme } from '@/utils/themeState';

export type CelebrationModalProps = {
  visible: boolean;
  /** Title of the completed level, e.g. "Letters A–F". */
  levelTitle: string;
  /** Stars earned in this session (0-3). */
  stars: StarCount;
  /** Optional best score percentage shown under the stars. */
  score?: number;
  /** Whether another level follows (hides "Next Level" when false). */
  hasNext?: boolean;
  onReplay?: () => void;
  onNext?: () => void;
  /** Android back button / overlay tap → dismiss handler. */
  onRequestClose?: () => void;
};

const CONFETTI_EMOJIS = ['🎉', '✨', '⭐', '🎊', '🌟', '💫', '🎈', '🍭', '🥳', '🌈', '🎀', '💎'];

const ENCOURAGING_PRAISES: Record<StarCount, { badge: string; title: string; praise: string; spoken: string }> = {
  0: {
    badge: 'KEEP GOING! 💪',
    title: 'Good Effort!',
    praise: "You did great! Let's play again and win shiny gold stars!",
    spoken: "Good effort! Let's play again and win those stars together!",
  },
  1: {
    badge: 'FANTASTIC WORK! 👏',
    title: 'Well Done!',
    praise: "You're a Star Explorer! Play again to collect all 3 stars!",
    spoken: "Fantastic work! You finished the level! You are doing amazing!",
  },
  2: {
    badge: 'AMAZING JOB! 🌟',
    title: 'Superstar!',
    praise: "Almost perfect! You're super smart and doing so great!",
    spoken: "Amazing job! You're a superstar! Almost perfect!",
  },
  3: {
    badge: "YOU'RE A SUPERSTAR! 🏆",
    title: 'Superstar Champion!',
    praise: 'Wow! Triple Gold Stars! You mastered this entire level!',
    spoken: "Congratulations! Amazing job! You're a superstar! Fantastic work!",
  },
};

/* -------------------------------------------------------------------------- */
/*                          Animation recipes                                 */
/* -------------------------------------------------------------------------- */

function startStarPop(scale: SharedValue<number>, float: SharedValue<number>, index: number): void {
  const at = 300 + index * 320;
  scale.value = withDelay(
    at,
    withSequence(
      withSpring(1.5, { damping: 8, stiffness: 220 }),
      withSpring(1, { damping: 12, stiffness: 180 }),
    ),
  );
  float.value = withDelay(
    at,
    withRepeat(
      withSequence(withTiming(-8, { duration: 650 }), withTiming(0, { duration: 650 })),
      -1,
      true,
    ),
  );
}

function stopStarPop(scale: SharedValue<number>, float: SharedValue<number>): void {
  cancelAnimation(scale);
  cancelAnimation(float);
  scale.value = 0;
  float.value = 0;
}

function startConfetti(
  fall: SharedValue<number>,
  rotate: SharedValue<number>,
  sway: SharedValue<number>,
  piece: { delay: number; duration: number; spin: number; swayAmt: number },
): void {
  fall.value = withDelay(
    piece.delay,
    withRepeat(withTiming(920, { duration: piece.duration, easing: Easing.linear }), -1),
  );
  rotate.value = withDelay(
    piece.delay,
    withRepeat(withTiming(piece.spin, { duration: piece.duration / 2 }), -1, true),
  );
  sway.value = withDelay(
    piece.delay,
    withRepeat(
      withSequence(
        withTiming(piece.swayAmt, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        withTiming(-piece.swayAmt, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    ),
  );
}

function stopConfetti(fall: SharedValue<number>, rotate: SharedValue<number>, sway: SharedValue<number>): void {
  cancelAnimation(fall);
  cancelAnimation(rotate);
  cancelAnimation(sway);
  fall.value = -60;
  rotate.value = 0;
  sway.value = 0;
}

function startBalloonFloat(translateY: SharedValue<number>, delay: number, distance: number, dur: number): void {
  translateY.value = withDelay(
    delay,
    withRepeat(
      withSequence(
        withTiming(-distance, { duration: dur, easing: Easing.inOut(Easing.sin) }),
        withTiming(distance, { duration: dur, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    ),
  );
}

function stopBalloonFloat(translateY: SharedValue<number>): void {
  cancelAnimation(translateY);
  translateY.value = 0;
}

function stableFrac(seed: number): number {
  const x = Math.sin(seed) * 43758.5453;
  return x - Math.floor(x);
}

interface ConfettiSpec {
  id: string;
  emoji: string;
  leftPercent: number;
  size: number;
  duration: number;
  delay: number;
  spin: number;
  swayAmt: number;
}

function makeConfetti(): ConfettiSpec[] {
  return Array.from({ length: 24 }, (_, i) => ({
    id: `c${i}`,
    emoji: CONFETTI_EMOJIS[i % CONFETTI_EMOJIS.length] ?? '🎉',
    leftPercent: 3 + stableFrac(i * 1.7 + 0.3) * 94,
    size: 20 + stableFrac(i * 2.3 + 1.1) * 22,
    duration: 2100 + stableFrac(i * 3.1 + 2.7) * 1600,
    delay: stableFrac(i * 4.9 + 0.9) * 1400,
    spin: (i % 2 === 0 ? 1 : -1) * (25 + stableFrac(i * 5.7 + 3.3) * 40),
    swayAmt: 12 + stableFrac(i * 6.3 + 4.1) * 20,
  }));
}

export default function CelebrationModal({
  visible,
  levelTitle,
  stars,
  score,
  hasNext = false,
  onReplay,
  onNext,
  onRequestClose,
}: CelebrationModalProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const praiseInfo = ENCOURAGING_PRAISES[stars] ?? ENCOURAGING_PRAISES[3];

  const lastOpen = useRef(false);
  useEffect(() => {
    if (visible && !lastOpen.current) {
      lastOpen.current = true;
      triggerVibration('celebrate');
      void playCelebration();

      // Cheerful, encouraging voice for children
      const timer = setTimeout(() => {
        void speak(praiseInfo.spoken, {
          interrupt: true,
          pitch: 1.25,
          rate: 0.86,
        });
      }, 550);

      return () => clearTimeout(timer);
    } else if (!visible) {
      lastOpen.current = false;
    }
  }, [visible, praiseInfo]);

  const confetti = useMemo(() => makeConfetti(), []);

  const close = () => {
    void playSound('whoosh');
    onRequestClose?.();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={() => close()}
    >
      <View
        style={[
          styles.overlay,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          },
        ]}
      >
        {/* Animated Confetti & Sparkles Shower */}
        {confetti.map((piece) => (
          <ConfettiPiece key={piece.id} {...piece} active={visible} />
        ))}

        {/* Decorative Floating Colorful Balloons in the Background */}
        <FloatingBalloon emoji="🎈" left={18} top="14%" delay={100} distance={18} duration={1900} active={visible} />
        <FloatingBalloon emoji="🎈" right={20} top="16%" delay={350} distance={22} duration={2200} active={visible} />
        <FloatingBalloon emoji="🎈" left={32} bottom="18%" delay={200} distance={16} duration={2000} active={visible} />
        <FloatingBalloon emoji="🎈" right={34} bottom="20%" delay={500} distance={20} duration={2400} active={visible} />

        <Animated.View
          entering={FadeInDown.duration(450).springify().damping(12)}
          style={[styles.sheet, isDark && styles.sheetDark]}
        >
          {/* Back / Close button */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to game levels"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            onPress={close}
            style={({ pressed }) => [styles.closeBtn, isDark && styles.closeBtnDark, pressed && styles.closeBtnPressed]}
          >
            <Text style={[styles.closeBtnText, isDark && styles.closeBtnTextDark]}>✕</Text>
          </Pressable>

          {/* Top Big Vibrant "CONGRATULATIONS!" Ribbon Banner */}
          <Animated.View
            entering={FadeInUp.duration(400).delay(100)}
            style={styles.congratsRibbonWrap}
          >
            <View style={styles.congratsRibbon}>
              <Text style={styles.congratsSparkleLeft}>✨</Text>
              <Text style={styles.congratsTitle}>CONGRATULATIONS!</Text>
              <Text style={styles.congratsSparkleRight}>✨</Text>
            </View>
          </Animated.View>

          {/* Trophy & Animated Star Bursts Header */}
          <View style={styles.trophyContainer}>
            <Text style={styles.trophyGlow}>🌟</Text>
            <Text style={styles.mainTrophy}>🏆</Text>
            <Text style={styles.trophySparkle}>🎉</Text>
          </View>

          {/* Encouraging Praise Badge (e.g., "AMAZING JOB!", "YOU'RE A SUPERSTAR!", "FANTASTIC WORK!") */}
          <View style={styles.praiseBadgeWrap}>
            <Text style={styles.praiseBadgeText}>{praiseInfo.badge}</Text>
          </View>

          {/* Level Title */}
          <Text style={[styles.levelTitleText, isDark && styles.textDark]}>Level Completed: {levelTitle}</Text>

          {/* Encouraging Subtitle Message */}
          <Text style={[styles.praiseSubtitle, isDark && styles.praiseSubtitleDark]}>{praiseInfo.praise}</Text>

          {/* 3 Animated Popping Gold Stars */}
          <View style={styles.starRow}>
            {[0, 1, 2].map((i) => (
              <CelebrationStar key={i} index={i} earned={i < stars} active={visible} />
            ))}
          </View>

          {/* Score Badge */}
          {typeof score === 'number' && (
            <View style={styles.scorePill}>
              <Text style={styles.scorePillText}>⭐ Score: {Math.round(score)}% ⭐</Text>
            </View>
          )}

          {/* Interactive Action Buttons */}
          <View style={styles.buttonRow}>
            {hasNext ? (
              <Pressable
                onPress={() => {
                  void playSound('pop');
                  void playSound('celebrate');
                  triggerVibration('success');
                  onNext?.();
                }}
                style={({ pressed }) => [
                  styles.nextLevelButton,
                  pressed && styles.nextLevelButtonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Continue to Next Level"
              >
                <Text style={styles.nextLevelIcon}>🚀</Text>
                <View style={styles.nextLevelTextWrap}>
                  <Text style={styles.nextLevelTopLabel}>LET'S PLAY</Text>
                  <Text style={styles.nextLevelTitle}>Next Level ➔</Text>
                </View>
              </Pressable>
            ) : null}

            <View style={styles.secondaryButtonRow}>
              <Pressable
                onPress={() => {
                  void playSound('tap');
                  onReplay?.();
                }}
                style={({ pressed }) => [
                  styles.replayButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Play Again"
              >
                <Text style={styles.replayButtonText}>🔄 Play Again</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  void playSound('whoosh');
                  (onRequestClose ?? onNext)?.();
                }}
                style={({ pressed }) => [
                  styles.mapButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Back to Map"
              >
                <Text style={styles.mapButtonText}>🗺️ Map</Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Celebration star                              */
/* -------------------------------------------------------------------------- */

function CelebrationStar({
  index,
  earned,
  active,
}: {
  index: number;
  earned: boolean;
  active: boolean;
}) {
  const scale = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    if (!active || !earned) {
      stopStarPop(scale, float);
      return;
    }
    startStarPop(scale, float, index);
    return () => stopStarPop(scale, float);
  }, [active, earned, index, scale, float]);

  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: float.value }],
  }));

  if (!earned) {
    return <Text style={[styles.star, styles.starEmpty]}>☆</Text>;
  }
  return <Animated.Text style={[styles.star, popStyle]}>⭐</Animated.Text>;
}

/* -------------------------------------------------------------------------- */
/*                              Confetti piece                                */
/* -------------------------------------------------------------------------- */

function ConfettiPiece({
  emoji,
  leftPercent,
  size,
  duration,
  delay,
  spin,
  swayAmt,
  active,
}: {
  emoji: string;
  leftPercent: number;
  size: number;
  duration: number;
  delay: number;
  spin: number;
  swayAmt: number;
  active: boolean;
}) {
  const fall = useSharedValue(-60);
  const rotate = useSharedValue(0);
  const sway = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      stopConfetti(fall, rotate, sway);
      return;
    }
    startConfetti(fall, rotate, sway, { delay, duration, spin, swayAmt });
    return () => stopConfetti(fall, rotate, sway);
  }, [active, delay, duration, spin, swayAmt, fall, rotate, sway]);

  const fallStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: fall.value },
      { translateX: sway.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  return (
    <Animated.Text
      style={[
        styles.confetti,
        { left: `${leftPercent}%`, fontSize: size },
        fallStyle,
      ]}
      pointerEvents="none"
    >
      {emoji}
    </Animated.Text>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Floating Balloon                              */
/* -------------------------------------------------------------------------- */

function FloatingBalloon({
  emoji,
  left,
  right,
  top,
  bottom,
  delay,
  distance,
  duration,
  active,
}: {
  emoji: string;
  left?: number;
  right?: number;
  top?: number | string;
  bottom?: number | string;
  delay: number;
  distance: number;
  duration: number;
  active: boolean;
}) {
  const translateY = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      stopBalloonFloat(translateY);
      return;
    }
    startBalloonFloat(translateY, delay, distance, duration);
    return () => stopBalloonFloat(translateY);
  }, [active, delay, distance, duration, translateY]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.Text
      style={[
        styles.floatingBalloon,
        left !== undefined && { left },
        right !== undefined && { right },
        top !== undefined && { top: top as any },
        bottom !== undefined && { bottom: bottom as any },
        floatStyle,
      ]}
      pointerEvents="none"
    >
      {emoji}
    </Animated.Text>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(35, 14, 60, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  confetti: {
    position: 'absolute',
    top: -10,
    zIndex: 1,
  },
  floatingBalloon: {
    position: 'absolute',
    fontSize: 48,
    zIndex: 1,
    opacity: 0.9,
  },

  sheet: {
    width: '90%',
    maxWidth: 420,
    backgroundColor: '#FFFDF6',
    borderWidth: 4,
    borderColor: '#FFD700',
    borderRadius: 36,
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 24,
    paddingHorizontal: 20,
    position: 'relative',
    zIndex: 10,
    shadowColor: '#FFB300',
    shadowOpacity: 0.45,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFE8B2',
    borderWidth: 2,
    borderColor: '#FFCA28',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    shadowColor: '#8A4B00',
    shadowOpacity: 0.18,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1.5 },
    elevation: 3,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  closeBtnPressed: {
    transform: [{ scale: 0.92 }],
    opacity: 0.85,
    backgroundColor: '#FFD54F',
  },
  closeBtnText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#8A4B00',
    lineHeight: 20,
    textAlign: 'center',
  },

  // Big "CONGRATULATIONS!" Ribbon
  congratsRibbonWrap: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 6,
  },
  congratsRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FF2A6D',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#FF80AB',
    borderBottomWidth: 4,
    borderBottomColor: '#C2185B',
    shadowColor: '#FF2A6D',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  congratsTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  congratsSparkleLeft: {
    fontSize: 18,
  },
  congratsSparkleRight: {
    fontSize: 18,
  },

  // Trophy & Mascot area
  trophyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    marginBottom: 4,
  },
  mainTrophy: {
    fontSize: 64,
    lineHeight: 70,
  },
  trophyGlow: {
    fontSize: 28,
  },
  trophySparkle: {
    fontSize: 32,
  },

  // Encouraging Praise Badge
  praiseBadgeWrap: {
    backgroundColor: '#FFF9C4',
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FBC02D',
    marginBottom: 6,
  },
  praiseBadgeText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#E65100',
    letterSpacing: 0.5,
  },

  levelTitleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#8D6E63',
    marginBottom: 4,
  },
  praiseSubtitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
    color: '#4E342E',
    textAlign: 'center',
    paddingHorizontal: 10,
    marginBottom: 8,
  },

  // 3 Animated Stars Row
  starRow: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  star: {
    fontSize: 54,
    lineHeight: 62,
  },
  starEmpty: {
    color: '#E0D0C0',
  },

  scorePill: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 4,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#A5D6A7',
    marginTop: 4,
    marginBottom: 8,
  },
  scorePillText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#2E7D32',
  },

  // Action Buttons
  buttonRow: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },

  // High-Energy "Next Level" Button
  nextLevelButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#00E676', // Bright Emerald
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#69F0AE',
    borderBottomWidth: 6,
    borderBottomColor: '#00B248',
    shadowColor: '#00E676',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  nextLevelButtonPressed: {
    transform: [{ translateY: 3 }],
    borderBottomWidth: 3,
  },
  nextLevelIcon: {
    fontSize: 32,
  },
  nextLevelTextWrap: {
    alignItems: 'flex-start',
  },
  nextLevelTopLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#004D20',
    letterSpacing: 0.8,
  },
  nextLevelTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },

  // Replay & Map Row
  secondaryButtonRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
  },
  replayButton: {
    flex: 1,
    backgroundColor: '#FFB300', // Sunshine Amber
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFE082',
    borderBottomWidth: 4,
    borderBottomColor: '#FFA000',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFB300',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  replayButtonText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#5D4037',
  },
  mapButton: {
    flex: 1,
    backgroundColor: '#42A5F5', // Sky Blue
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#90CAF9',
    borderBottomWidth: 4,
    borderBottomColor: '#1E88E5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#42A5F5',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  mapButtonText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  buttonPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
    opacity: 0.9,
  },
  sheetDark: {
    backgroundColor: '#16112C',
    borderColor: '#FFD700',
    shadowColor: '#000000',
  },
  textDark: {
    color: '#FFFFFF',
  },
  praiseSubtitleDark: {
    color: '#D8CCE8',
  },
  closeBtnDark: {
    backgroundColor: '#271F42',
    borderColor: '#4A3B72',
  },
  closeBtnTextDark: {
    color: '#D1C8F5',
  },
});
