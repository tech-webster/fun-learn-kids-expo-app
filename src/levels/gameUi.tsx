/**
 * Shared presentation + animation helpers for the interactive mini-levels
 * (Level 1–3).
 *
 * Everything here is intentionally dependency-light: plain React Native views
 * for the chrome and `react-native-reanimated` for the celebratory bursts.
 * Copy, colours and touch sizes are tuned for pre-school fingers (≥56dp).
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { StarCount } from '@/types/game';
import { useAppTheme } from '@/utils/themeState';

/* -------------------------------------------------------------------------- */
/*                                   Tokens                                   */
/* -------------------------------------------------------------------------- */

export const KID = {
  cream: '#FFF8EC',
  paper: '#FFFFFF',
  ink: '#33244F',
  muted: '#7A6B96',
  line: '#F0E4D4',
  green: '#37C871',
  greenInk: '#146B3A',
  pink: '#FF6B9D',
  red: '#FF5A6E',
  gold: '#FFC93C',
  purple: '#7C4DFF',
  sky: '#4DB8FF',
  orange: '#FFA931',
} as const;

/** Bright, high-contrast bubble colours. */
export const CANDY_COLORS = [
  '#FF6B9D',
  '#FFA931',
  '#FFD93D',
  '#6ADB8B',
  '#4DB8FF',
  '#B388FF',
] as const;

/** Stable colour pick for a given seed (never random, so renders stay pure). */
export function candyColor(seed: number): string {
  const palette = CANDY_COLORS;
  const index = ((seed % palette.length) + palette.length) % palette.length;
  return palette[index] ?? palette[0];
}

/** Score → star rating. Completion always awards at least one star. */
export function starsForScore(score: number): StarCount {
  if (score >= 90) return 3;
  if (score >= 70) return 2;
  return 1;
}

/** Keep scores inside the 0–100 range used across the app. */
export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/* -------------------------------------------------------------------------- */
/*                                   Timers                                   */
/* -------------------------------------------------------------------------- */

type TimerHandle = ReturnType<typeof setTimeout>;

/**
 * Schedule UI timers that are automatically cancelled when the level unmounts.
 * Safe to call from press handlers (never during render).
 */
export function useGameTimers(): (callback: () => void, delay: number) => void {
  const timers = useRef<TimerHandle[]>([]);

  useEffect(() => {
    return () => {
      for (const timer of timers.current) {
        clearTimeout(timer);
      }
      timers.current = [];
    };
  }, []);

  return useCallback((callback: () => void, delay: number) => {
    const handle = setTimeout(() => {
      timers.current = timers.current.filter((timer) => timer !== handle);
      callback();
    }, delay);
    timers.current = [...timers.current, handle];
  }, []);
}

/* -------------------------------------------------------------------------- */
/*                                   Chrome                                   */
/* -------------------------------------------------------------------------- */

export function ExitButton({ onPress }: { onPress: () => void }) {
  const { isDark } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Exit level"
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.exitButton, isDark && styles.exitButtonDark, pressed && styles.exitButtonPressed]}
    >
      <View style={styles.exitGlossBevel} />
      <Text style={[styles.exitText, isDark && styles.exitTextDark]}>✕</Text>
    </Pressable>
  );
}

export type LevelHudProps = {
  title: string;
  emoji: string;
  /** Zero-based index of the current round. */
  round: number;
  totalRounds: number;
  /** Current score, 0–100. */
  score: number;
  onExit: () => void;
  accent?: string;
};

export function LevelHud({
  title,
  emoji,
  round,
  totalRounds,
  score,
  onExit,
  accent = '#00E5FF',
}: LevelHudProps) {
  const safeRound = Math.min(Math.max(round, 0), Math.max(totalRounds - 1, 0));
  const { isDark } = useAppTheme();

  return (
    <View style={styles.hud}>
      <View style={styles.hudTop}>
        <ExitButton onPress={onExit} />

        <View style={[styles.hudTitlePill, isDark && styles.hudTitlePillDark]}>
          <View style={styles.hudTitleGloss} />
          <Text style={[styles.hudTitle, isDark && styles.hudTitleDark]} numberOfLines={1}>
            {emoji} {title}
          </Text>
          <View style={[styles.hudRoundWrap, isDark && styles.hudRoundWrapDark]}>
            <Text style={[styles.hudRound, isDark && styles.hudRoundDark]} numberOfLines={1}>
              Round {safeRound + 1} of {totalRounds}
            </Text>
          </View>
        </View>

        <View
          style={[styles.scorePill, isDark && styles.scorePillDark]}
          accessibilityLabel={`Score ${score} out of 100`}
        >
          <View style={styles.scorePillGloss} />
          <Text style={styles.scoreStar}>⭐</Text>
          <Text style={[styles.scoreText, isDark && styles.scoreTextDark]}>{score}</Text>
        </View>
      </View>

      {/* Island Continuous Water Stream Trail (matching front page map) */}
      <View style={[styles.progressStreamBed, isDark && styles.progressStreamBedDark]}>
        <View style={styles.progressRow}>
          {Array.from({ length: Math.max(totalRounds, 1) }, (_, index) => {
            const done = index < safeRound;
            const current = index === safeRound;
            return (
              <View
                key={index}
                style={[
                  styles.progressSegment,
                  {
                    backgroundColor: done
                      ? '#00E676'
                      : current
                      ? (accent || '#00E5FF')
                      : isDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(255, 255, 255, 0.45)',
                  },
                ]}
              >
                {(done || current) && <View style={styles.progressSegmentGloss} />}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export type BigButtonProps = {
  title: string;
  subtitle?: string;
  color: string;
  textColor?: string;
  onPress: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** Oversized "3D" button used on level start screens. */
export function BigButton({
  title,
  subtitle,
  color,
  textColor = '#FFFFFF',
  onPress,
  accessibilityLabel,
  style,
}: BigButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.bigButton,
        { backgroundColor: color },
        pressed && styles.bigButtonPressed,
        style,
      ]}
    >
      <Text style={[styles.bigButtonTitle, { color: textColor }]} numberOfLines={1}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={[styles.bigButtonSubtitle, { color: textColor }]} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function HintBanner({ text }: { text: string }) {
  const { isDark } = useAppTheme();
  return (
    <View style={[styles.hintBanner, isDark && styles.hintBannerDark]} pointerEvents="none">
      <Text style={[styles.hintText, isDark && styles.hintTextDark]}>👆 {text}</Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Star burst                                  */
/* -------------------------------------------------------------------------- */

const BURST_EMOJIS = ['⭐', '✨', '💫', '🌟', '🎉'] as const;

type Particle = {
  emoji: string;
  angle: number;
  distance: number;
  delay: number;
  size: number;
  spin: number;
};

/** Deterministic particle layout (fixed per index, so render stays pure). */
function makeParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, index) => {
    const emoji = BURST_EMOJIS[index % BURST_EMOJIS.length] ?? '⭐';
    return {
      emoji,
      angle: (index / count) * Math.PI * 2 + 0.25,
      distance: 38 + (index % 4) * 12,
      delay: (index % 3) * 45,
      size: 15 + (index % 3) * 6,
      spin: (index % 2 === 0 ? 1 : -1) * (18 + (index % 4) * 6),
    };
  });
}

function startParticle(value: SharedValue<number>, delay: number): void {
  value.value = withDelay(
    delay,
    withTiming(1, { duration: 640, easing: Easing.out(Easing.cubic) }),
  );
}

function stopParticle(value: SharedValue<number>): void {
  cancelAnimation(value);
  value.value = 0;
}

function BurstParticle({ emoji, angle, distance, delay, size, spin }: Particle) {
  const progress = useSharedValue(0);

  useEffect(() => {
    startParticle(progress, delay);
    return () => stopParticle(progress);
  }, [delay, progress]);

  const particleStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateX: Math.cos(angle) * distance * progress.value },
      { translateY: Math.sin(angle) * distance * progress.value - 12 * progress.value },
      { scale: 0.4 + progress.value * 1.15 },
      { rotate: `${spin * progress.value}deg` },
    ],
  }));

  return (
    <Animated.Text
      style={[
        styles.particle,
        {
          fontSize: size,
          lineHeight: size,
          width: size,
          height: size,
          marginLeft: -size / 2,
          marginTop: -size / 2,
        },
        particleStyle,
      ]}
    >
      {emoji}
    </Animated.Text>
  );
}

const CONFETTI_COLORS = [
  '#FF1744', '#FFD600', '#00E676', '#2979FF',
  '#FF4081', '#7C4DFF', '#FF9100', '#00E5FF',
  '#E040FB', '#FFEA00', '#76FF03', '#F50057',
] as const;

type ConfettiPiece = {
  color: string;
  angle: number;
  distance: number;
  delay: number;
  width: number;
  height: number;
  spinZ: number;
  isCircle: boolean;
};

function makeConfettiPieces(count: number): ConfettiPiece[] {
  return Array.from({ length: count }, (_, index) => {
    const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
    const angle = (index / count) * Math.PI * 2 + ((index * 7) % 11) * 0.1;
    const distance = 80 + (index % 6) * 35;
    const delay = (index % 4) * 35;
    const isCircle = index % 3 === 0;
    const width = isCircle ? 12 : 8 + (index % 3) * 3;
    const height = isCircle ? 12 : 14 + (index % 4) * 4;
    return {
      color,
      angle,
      distance,
      delay,
      width,
      height,
      spinZ: (index % 2 === 0 ? 1 : -1) * (540 + (index % 4) * 90),
      isCircle,
    };
  });
}

function ConfettiRibbon({
  color,
  angle,
  distance,
  delay,
  width,
  height,
  spinZ,
  isCircle,
}: ConfettiPiece) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: 950, easing: Easing.out(Easing.quad) }),
    );
    return () => {
      cancelAnimation(progress);
      progress.value = 0;
    };
  }, [delay, progress]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const travelX = Math.cos(angle) * distance * p;
    // Shoot upward first, then drift downward with gravity
    const travelY = Math.sin(angle) * (distance * 0.8) * p + 90 * p * p - 60 * p;
    return {
      opacity: p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25,
      transform: [
        { translateX: travelX },
        { translateY: travelY },
        { scale: 0.5 + p * 0.7 },
        { rotateZ: `${spinZ * p}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.confettiRibbon,
        {
          width,
          height,
          backgroundColor: color,
          borderRadius: isCircle ? width / 2 : 2.5,
          marginLeft: -width / 2,
          marginTop: -height / 2,
        },
        style,
      ]}
    />
  );
}

function WoohooCenterBadge({ label = '🎉 WOOHOO! ⭐' }: { label?: string }) {
  const scale = useSharedValue(0);

  useEffect(() => {
    scale.value = withTiming(1, {
      duration: 450,
      easing: Easing.out(Easing.back(2.2)),
    });
    return () => {
      cancelAnimation(scale);
      scale.value = 0;
    };
  }, [scale]);

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.woohooBadge, badgeStyle]}>
      <Text style={styles.woohooBadgeText}>{label}</Text>
    </Animated.View>
  );
}

/**
 * GrandCelebrationConfetti — Huge, festive confetti explosion with flying paper ribbons,
 * glowing stars, and a bouncing "WOOHOO!" celebration badge.
 */
export function GrandCelebrationConfetti({
  burstKey = 0,
  count = 32,
  badgeText = '🎉 WOOHOO! CORRECT! ⭐',
  style,
}: {
  burstKey?: number | string;
  count?: number;
  badgeText?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const pieces = useMemo(() => makeConfettiPieces(count), [count]);
  const emojiParticles = useMemo(() => makeParticles(16), []);

  return (
    <View style={[StyleSheet.absoluteFill, styles.burstFill, style]} pointerEvents="none">
      {pieces.map((piece, index) => (
        <ConfettiRibbon key={`ribbon-${burstKey}-${index}`} {...piece} />
      ))}
      {emojiParticles.map((particle, index) => (
        <BurstParticle key={`emoji-${burstKey}-${index}`} {...particle} />
      ))}
      <WoohooCenterBadge key={`badge-${burstKey}`} label={badgeText} />
    </View>
  );
}

/**
 * A short star/confetti burst centred on its parent. Bump `burstKey` to replay
 * the animation (each particle is remounted, restarting its driver).
 */
export function Burst({
  burstKey = 0,
  count = 10,
  style,
}: {
  burstKey?: number | string;
  count?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const particles = useMemo(() => makeParticles(count), [count]);

  return (
    <View style={[StyleSheet.absoluteFill, styles.burstFill, style]} pointerEvents="none">
      {particles.map((particle, index) => (
        <BurstParticle key={`${burstKey}-${index}`} {...particle} />
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },

  hud: {
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  hudTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hudTitlePill: {
    flex: 1,
    minWidth: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 22,
    borderWidth: 2.5,
    borderBottomWidth: 4.5,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 5,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
    position: 'relative',
    overflow: 'hidden',
  },
  hudTitlePillDark: {
    backgroundColor: 'rgba(22, 28, 52, 0.96)',
    borderColor: '#F59E0B',
    borderBottomColor: '#B45309',
    shadowColor: '#000',
  },
  hudTitleGloss: {
    position: 'absolute',
    top: 0,
    left: 8,
    right: 8,
    height: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  hudTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#78350F',
    letterSpacing: 0.2,
    textShadowColor: 'rgba(255, 255, 255, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  hudTitleDark: {
    color: '#FDE68A',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
  },
  hudRoundWrap: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFD54F',
    paddingHorizontal: 8,
    paddingVertical: 1.5,
    borderRadius: 10,
    marginTop: 2,
    borderWidth: 1,
    borderColor: '#FFF9C4',
    borderBottomWidth: 2,
    borderBottomColor: '#F59E0B',
  },
  hudRoundWrapDark: {
    backgroundColor: '#7C4DFF',
    borderColor: '#B388FF',
    borderBottomColor: '#512DA8',
  },
  hudRound: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#78350F',
  },
  hudRoundDark: {
    color: '#FFFFFF',
  },
  exitButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FF3D00',
    borderWidth: 2.5,
    borderBottomWidth: 4.5,
    borderColor: '#FFE082',
    borderBottomColor: '#C62828',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C62828',
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
    position: 'relative',
    overflow: 'hidden',
  },
  exitButtonDark: {
    backgroundColor: '#D81B60',
    borderColor: '#FFE082',
    borderBottomColor: '#880E4F',
  },
  exitButtonPressed: {
    transform: [{ translateY: 3 }],
    borderBottomWidth: 2,
    opacity: 0.92,
  },
  exitGlossBevel: {
    position: 'absolute',
    top: 3,
    left: 8,
    right: 8,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  exitText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 2,
  },
  exitTextDark: {
    color: '#FFFFFF',
  },
  scorePill: {
    minWidth: 74,
    minHeight: 50,
    paddingHorizontal: 11,
    borderRadius: 22,
    borderWidth: 2.5,
    borderBottomWidth: 4.5,
    borderColor: '#FFD700',
    borderBottomColor: '#FF9100',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    shadowColor: '#FF9100',
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
    position: 'relative',
    overflow: 'hidden',
  },
  scorePillDark: {
    backgroundColor: 'rgba(22, 28, 52, 0.96)',
    borderColor: '#FFD700',
    borderBottomColor: '#FF9100',
  },
  scorePillGloss: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  scoreStar: {
    fontSize: 18,
    lineHeight: 22,
  },
  scoreText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#B45309',
  },
  scoreTextDark: {
    color: '#FDE68A',
  },
  progressStreamBed: {
    marginTop: 8,
    backgroundColor: 'rgba(0, 180, 216, 0.22)',
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    borderBottomColor: 'rgba(0, 140, 180, 0.45)',
    borderRadius: 14,
    padding: 3,
    shadowColor: '#00E5FF',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  progressStreamBedDark: {
    backgroundColor: 'rgba(10, 30, 60, 0.45)',
    borderColor: 'rgba(0, 229, 255, 0.35)',
    borderBottomColor: 'rgba(0, 140, 180, 0.6)',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 5,
  },
  progressSegment: {
    flex: 1,
    height: 9,
    borderRadius: 5,
    overflow: 'hidden',
    position: 'relative',
  },
  progressSegmentGloss: {
    position: 'absolute',
    top: 0,
    left: 2,
    right: 2,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 2,
  },

  bigButton: {
    minHeight: 64,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderBottomWidth: 7,
    borderBottomColor: 'rgba(0, 0, 0, 0.24)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  bigButtonPressed: {
    transform: [{ translateY: 3 }],
    borderBottomWidth: 4,
    opacity: 0.94,
  },
  bigButtonTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  bigButtonSubtitle: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '800',
    opacity: 0.95,
  },

  hintBanner: {
    alignSelf: 'center',
    marginTop: 6,
    maxWidth: '94%',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 2.5,
    borderBottomWidth: 4,
    borderColor: '#FFE082',
    borderBottomColor: '#FFB300',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    shadowColor: '#FFB300',
    shadowOpacity: 0.22,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  hintText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#4E342E',
    textAlign: 'center',
  },

  burstFill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    textAlign: 'center',
  },
  hintBannerDark: {
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    borderColor: '#FFD54F',
    borderBottomColor: '#FF8F00',
  },
  hintTextDark: {
    color: '#FFE082',
  },
  confettiRibbon: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  woohooBadge: {
    position: 'absolute',
    top: '40%',
    alignSelf: 'center',
    backgroundColor: '#FFD600',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#FFFFFF',
    shadowColor: '#FF6F00',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  woohooBadgeText: {
    color: '#3E2723',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
});
