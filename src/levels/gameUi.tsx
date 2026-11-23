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
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.exitButton, isDark && styles.exitButtonDark, pressed && styles.pressed]}
    >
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
  accent = KID.purple,
}: LevelHudProps) {
  const safeRound = Math.min(Math.max(round, 0), Math.max(totalRounds - 1, 0));
  const { isDark } = useAppTheme();

  return (
    <View style={styles.hud}>
      <View style={styles.hudTop}>
        <ExitButton onPress={onExit} />

        <View style={styles.hudTitleWrap}>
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
          style={[styles.scorePill, isDark && styles.scorePillDark, { borderColor: accent }]}
          accessibilityLabel={`Score ${score} out of 100`}
        >
          <Text style={styles.scoreStar}>⭐</Text>
          <Text style={[styles.scoreText, isDark && styles.scoreTextDark]}>{score}</Text>
        </View>
      </View>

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
                  backgroundColor: done || current ? accent : isDark ? '#2E2248' : '#EADFF0',
                  opacity: current ? 1 : done ? 0.75 : 1,
                },
              ]}
            />
          );
        })}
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
    gap: 12,
  },
  hudTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  hudTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#2D124D',
    letterSpacing: 0.2,
  },
  hudRoundWrap: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 10,
    marginTop: 3,
    borderWidth: 1.5,
    borderColor: '#D8B4FE',
  },
  hudRound: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#7C3AED',
  },
  exitButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFF0F5',
    borderWidth: 2.5,
    borderColor: '#FF4081',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF4081',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  exitText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#E91E63',
  },
  scorePill: {
    minWidth: 72,
    minHeight: 52,
    paddingHorizontal: 10,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: '#FFB300',
    backgroundColor: '#FFFDE7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: '#FF8F00',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  scoreStar: {
    fontSize: 18,
    lineHeight: 22,
  },
  scoreText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#E65100',
  },
  progressRow: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 10,
    borderRadius: 6,
  },

  bigButton: {
    minHeight: 64,
    borderRadius: 22,
    borderBottomWidth: 6,
    borderBottomColor: 'rgba(0, 0, 0, 0.16)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigButtonPressed: {
    transform: [{ translateY: 3 }],
    borderBottomWidth: 3,
    opacity: 0.94,
  },
  bigButtonTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '900',
    letterSpacing: 1,
  },
  bigButtonSubtitle: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '800',
    opacity: 0.9,
  },

  hintBanner: {
    alignSelf: 'center',
    marginTop: 6,
    maxWidth: '94%',
    backgroundColor: '#FFF3C4',
    borderWidth: 2,
    borderColor: KID.gold,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  hintText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#7A5200',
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
  hudTitleDark: {
    color: '#FFFFFF',
  },
  hudRoundWrapDark: {
    backgroundColor: '#261B46',
    borderColor: '#4E367C',
  },
  hudRoundDark: {
    color: '#C4B5FD',
  },
  exitButtonDark: {
    backgroundColor: '#2B1626',
    borderColor: '#FF4081',
    shadowColor: '#000000',
  },
  exitTextDark: {
    color: '#FF6B9D',
  },
  scorePillDark: {
    backgroundColor: '#2A1F0E',
    shadowColor: '#000000',
  },
  scoreTextDark: {
    color: '#FFD54F',
  },
  hintBannerDark: {
    backgroundColor: 'rgba(26, 20, 52, 0.95)',
    borderColor: '#FFD700',
  },
  hintTextDark: {
    color: '#FFE082',
  },
});
