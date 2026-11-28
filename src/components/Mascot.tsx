/**
 * FunLearn Kids — Sparky the Rainbow Star Character.
 *
 * Sparky is a super colorful, vibrant cartoon mascot character drawn with
 * high-polish layered Views, animated with `react-native-reanimated`.
 *
 * Visual Improvements:
 * - Premium 3D sculpted star-candy body with multi-tier shading, glossy bevels & soft lighting.
 * - Big, expressive Disney/anime-style cartoon eyes with double sparkle catchlights, star pupils,
 *   and sweet blushing pastel-pink cheeks.
 * - Cheerful animated expressions, glowing halo ring, waving mitten hands, spinning antenna star,
 *   and rainbow belly stripes.
 * - Crisp, elegant speech bubble on tap.
 *
 * 100% Preserved:
 * - All expressions: `happy`, `excited`, `thinking`, `cheering`.
 * - All animations: bounce, wave, blink, spin, burst.
 * - All touch handlers, speech lines, sounds, and accessibility labels.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { playSound, speak } from '@/utils/audio';

export type MascotExpression = 'happy' | 'excited' | 'thinking' | 'cheering';

export type MascotProps = {
  expression?: MascotExpression;
  /** Extra handler invoked on every tap (after the built-in cheer). */
  onTap?: () => void;
  /** Rendered size in dp (default 176). */
  size?: number;
  /** Disable looping animation (parent setting "reduced motion"). */
  reducedMotion?: boolean;
  /** Override the spoken / bubbled line for a given expression. */
  speechLines?: Partial<Record<MascotExpression, string>>;
};

interface ExpressionMeta {
  line: string;
  bounceAmp: number;
  waves: boolean;
  spin: boolean;
}

const EXPRESSION_META: Record<MascotExpression, ExpressionMeta> = {
  happy: { line: "Hi! I'm Sparky! Let's play! 🌈", bounceAmp: 4, waves: false, spin: false },
  excited: { line: 'Wow! You are AMAZING! ⭐✨', bounceAmp: 10, waves: true, spin: false },
  thinking: { line: 'Hmm, let me think… 🤔💭', bounceAmp: 2, waves: false, spin: false },
  cheering: { line: 'HOORAY! Super duper job! 🎉🌟', bounceAmp: 12, waves: true, spin: true },
};

/* -------------------------------------------------------------------------- */
/*                          Animation helpers                                 */
/* -------------------------------------------------------------------------- */

function startIdleBounce(value: SharedValue<number>, amplitude: number): void {
  value.value = withRepeat(
    withSequence(
      withTiming(-amplitude, { duration: 480, easing: Easing.inOut(Easing.quad) }),
      withTiming(0, { duration: 480, easing: Easing.inOut(Easing.quad) }),
    ),
    -1,
  );
}

function stopIdleBounce(value: SharedValue<number>): void {
  cancelAnimation(value);
  value.value = 0;
}

function startWave(value: SharedValue<number>): void {
  value.value = withRepeat(
    withSequence(
      withTiming(28, { duration: 280, easing: Easing.out(Easing.quad) }),
      withTiming(-10, { duration: 280, easing: Easing.out(Easing.quad) }),
    ),
    -1,
    true,
  );
}

function stopWave(value: SharedValue<number>): void {
  cancelAnimation(value);
  value.value = 0;
}

function startBlink(value: SharedValue<number>): void {
  value.value = withRepeat(
    withSequence(
      withTiming(1, { duration: 2000 }),
      withTiming(0.1, { duration: 80 }),
      withTiming(1, { duration: 100 }),
    ),
    -1,
  );
}

function stopBlink(value: SharedValue<number>): void {
  cancelAnimation(value);
  value.value = 1;
}

function startPulse(value: SharedValue<number>, delay: number): void {
  value.value = withDelay(
    delay,
    withRepeat(
      withSequence(withTiming(1, { duration: 580 }), withTiming(0.3, { duration: 580 })),
      -1,
      true,
    ),
  );
}

function stopPulse(value: SharedValue<number>): void {
  cancelAnimation(value);
  value.value = 1;
}

function startSpin(value: SharedValue<number>): void {
  value.value = withRepeat(
    withTiming(360, { duration: 1200, easing: Easing.linear }),
    -1,
    false,
  );
}

function stopSpin(value: SharedValue<number>): void {
  cancelAnimation(value);
  value.value = 0;
}

function startBurst(value: SharedValue<number>): void {
  value.value = withSequence(
    withSpring(-20, { damping: 8, stiffness: 180 }),
    withSpring(0, { damping: 11, stiffness: 150 }),
  );
}

function startRainbow(value: SharedValue<number>): void {
  value.value = withRepeat(
    withSequence(
      withTiming(1, { duration: 400 }),
      withTiming(0, { duration: 400 }),
    ),
    -1,
    true,
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Component                                 */
/* -------------------------------------------------------------------------- */

const BASE = 176;

const RAINBOW_COLORS = ['#FF1744', '#FF9100', '#FFD600', '#00E676', '#00B0FF', '#D500F9'];

export default function Mascot({
  expression = 'happy',
  onTap,
  size = 176,
  reducedMotion = false,
  speechLines,
}: MascotProps) {
  const meta = EXPRESSION_META[expression] ?? EXPRESSION_META.happy;

  const idle = useSharedValue(0);
  const burst = useSharedValue(0);
  const wave = useSharedValue(0);
  const blink = useSharedValue(1);
  const spin = useSharedValue(0);
  const rainbow = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion || meta.bounceAmp === 0) {
      stopIdleBounce(idle);
      return;
    }
    startIdleBounce(idle, meta.bounceAmp);
    return () => stopIdleBounce(idle);
  }, [meta.bounceAmp, reducedMotion, idle]);

  useEffect(() => {
    if (reducedMotion || !meta.waves) {
      stopWave(wave);
      return;
    }
    startWave(wave);
    return () => stopWave(wave);
  }, [meta.waves, reducedMotion, wave]);

  useEffect(() => {
    if (reducedMotion || expression === 'cheering') {
      stopBlink(blink);
      return;
    }
    startBlink(blink);
    return () => stopBlink(blink);
  }, [reducedMotion, expression, blink]);

  useEffect(() => {
    if (reducedMotion || !meta.spin) {
      stopSpin(spin);
      return;
    }
    startSpin(spin);
    return () => stopSpin(spin);
  }, [meta.spin, reducedMotion, spin]);

  useEffect(() => {
    if (reducedMotion) return;
    startRainbow(rainbow);
    return () => { cancelAnimation(rainbow); };
  }, [reducedMotion, rainbow]);

  const bounceStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: idle.value + burst.value },
    ],
  }));

  const waveStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${wave.value}deg` }],
  }));

  const blinkStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: blink.value }],
  }));

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  // Speech bubble shown for a few seconds after a tap.
  const [bubble, setBubble] = useState<string | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (bubbleTimer.current) {
        clearTimeout(bubbleTimer.current);
      }
    },
    [],
  );

  const handleTap = useCallback(() => {
    startBurst(burst);

    const line = speechLines?.[expression] ?? meta.line;
    if (bubbleTimer.current) {
      clearTimeout(bubbleTimer.current);
    }
    setBubble(line);
    bubbleTimer.current = setTimeout(() => {
      bubbleTimer.current = null;
      setBubble(null);
    }, 2800);

    void playSound('pop');
    void speak(line);

    onTap?.();
  }, [burst, expression, meta.line, onTap, speechLines]);

  const scale = size / BASE;

  // Pick body color by expression with rich 3D shading
  const bodyColors = {
    happy: { body: '#FF6EC7', accent: '#FFD700', shadow: '#C2185B', bevel: '#FF80AB', glow: 'rgba(255, 110, 199, 0.3)' },
    excited: { body: '#FF2A55', accent: '#FFD600', shadow: '#C2185B', bevel: '#FF6B8B', glow: 'rgba(255, 42, 85, 0.35)' },
    thinking: { body: '#7C4DFF', accent: '#00E5FF', shadow: '#4A148C', bevel: '#B388FF', glow: 'rgba(124, 77, 255, 0.3)' },
    cheering: { body: '#FF9100', accent: '#FF1744', shadow: '#E65100', bevel: '#FFB74D', glow: 'rgba(255, 145, 0, 0.35)' },
  };
  const bc = bodyColors[expression] ?? bodyColors.happy;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Pressable
        onPress={handleTap}
        accessibilityRole="button"
        accessibilityLabel="Sparky the Rainbow Star. Tap for a cheer!"
        hitSlop={8}
        style={styles.pressable}
      >
        <View style={{ width: BASE, height: BASE, transform: [{ scale }] }}>
          {/* Speech bubble */}
          {bubble && (
            <View style={styles.bubbleWrap} pointerEvents="none">
              <View style={styles.bubble}>
                <Text style={styles.bubbleText}>{bubble}</Text>
              </View>
              <View style={styles.bubbleTail} />
            </View>
          )}

          <Animated.View style={[styles.canvas, bounceStyle]}>
            {/* Rainbow halo rings behind character */}
            <View style={[styles.haloRingGlow, { backgroundColor: bc.glow }]} />
            <View style={[styles.haloRing, { borderColor: bc.accent }]} />
            <View style={[styles.haloRingInner, { borderColor: bc.bevel }]} />

            {/* Antenna on top */}
            <View style={styles.antennaBase}>
              <View style={[styles.antennaStem, { backgroundColor: bc.accent }]} />
              <Animated.View style={[styles.antennaStar, spinStyle, { backgroundColor: bc.accent }]}>
                <Text style={styles.antennaStarIcon}>⭐</Text>
              </Animated.View>
            </View>

            {/* Left arm / wave */}
            <View style={[styles.armWrap, { left: 10, top: 108 }]} pointerEvents="none">
              <View style={[styles.arm, { backgroundColor: bc.body, borderBottomColor: bc.shadow }]}>
                <View style={[styles.hand, { backgroundColor: bc.accent }]}>
                  <Text style={styles.handEmoji}>✋</Text>
                </View>
              </View>
            </View>

            {/* Right arm waving */}
            <Animated.View
              style={[styles.armWrap, { right: 10, top: 108 }, waveStyle]}
              pointerEvents="none"
            >
              <View style={[styles.arm, { backgroundColor: bc.body, borderBottomColor: bc.shadow }]}>
                <View style={[styles.hand, { backgroundColor: bc.accent }]}>
                  <Text style={styles.handEmoji}>🤚</Text>
                </View>
              </View>
            </Animated.View>

            {/* Body — 3D Sculpted star-shaped plush body */}
            <View style={[styles.bodyOuter, { backgroundColor: bc.shadow }]}>
              <View style={[styles.body, { backgroundColor: bc.body }]}>
                {/* 3D Top Highlight Sheen */}
                <View style={[styles.bodyTopSheen, { backgroundColor: bc.bevel }]} />

                {/* Rainbow belly stripe */}
                <View style={styles.bellyStripes}>
                  {RAINBOW_COLORS.slice(0, 5).map((color, i) => (
                    <View key={i} style={[styles.bellyStripe, { backgroundColor: color }]} />
                  ))}
                </View>
              </View>
            </View>

            {/* Head / Face */}
            <View style={[styles.head, { backgroundColor: bc.body, borderColor: bc.bevel }]}>
              {/* Top glossy forehead sheen */}
              <View style={[styles.headTopSheen, { backgroundColor: bc.bevel }]} />

              {/* Rosy Pastel Cheeks */}
              <View style={[styles.cheek, { left: 8, backgroundColor: '#FF80AB' }]} />
              <View style={[styles.cheek, { right: 8, backgroundColor: '#FF80AB' }]} />

              {/* Eyes */}
              <Animated.View style={[StyleSheet.absoluteFill, blinkStyle]}>
                {expression === 'cheering' ? (
                  <>
                    {/* Closed happy arc eyes */}
                    <View style={[styles.eyeHappy, { left: 22, top: 36 }]} />
                    <View style={[styles.eyeHappy, { right: 22, top: 36 }]} />
                  </>
                ) : (
                  <>
                    <View style={[styles.eye, { left: 20, top: 28 }]}>
                      {expression === 'excited' ? (
                        <Text style={styles.starPupil}>⭐</Text>
                      ) : (
                        <View style={[styles.pupil, expression === 'thinking' && styles.pupilUp]}>
                          <View style={styles.glint} />
                          <View style={styles.glint2} />
                        </View>
                      )}
                    </View>
                    <View style={[styles.eye, { right: 20, top: 28 }]}>
                      {expression === 'excited' ? (
                        <Text style={styles.starPupil}>⭐</Text>
                      ) : (
                        <View style={[styles.pupil, expression === 'thinking' && styles.pupilUp]}>
                          <View style={styles.glint} />
                          <View style={styles.glint2} />
                        </View>
                      )}
                    </View>
                  </>
                )}
              </Animated.View>

              {/* Mouth */}
              {expression === 'happy' && <View style={styles.mouthSmile} />}
              {expression === 'thinking' && <View style={styles.mouthFlat} />}
              {(expression === 'excited' || expression === 'cheering') && (
                <View style={[styles.mouthOpen, expression === 'cheering' && styles.mouthOpenBig]}>
                  {expression === 'cheering' && <View style={styles.tongue} />}
                  <Text style={styles.mouthTeeth}>😁</Text>
                </View>
              )}

              {/* Cute 3D Button Nose */}
              <View style={[styles.nose, { backgroundColor: bc.accent }]} />

              {/* Rainbow hair spikes on forehead */}
              <View style={styles.hairSpikes}>
                {RAINBOW_COLORS.map((color, i) => (
                  <View
                    key={i}
                    style={[
                      styles.hairSpike,
                      {
                        backgroundColor: color,
                        height: 10 + (i % 3) * 5,
                        transform: [{ rotate: `${(i - 2.5) * 10}deg` }],
                      },
                    ]}
                  />
                ))}
              </View>
            </View>

            {/* Floating expression decorations */}
            {expression === 'thinking' && (
              <FloatingDecor emoji="💭" style={{ left: 2, top: 4 }} fontSize={26} reducedMotion={reducedMotion} />
            )}
            {expression === 'excited' && (
              <>
                <FloatingDecor emoji="✨" style={{ right: 4, top: 10 }} fontSize={22} reducedMotion={reducedMotion} />
                <FloatingDecor emoji="🌈" style={{ left: 2, top: 14 }} fontSize={18} reducedMotion={reducedMotion} delay={200} />
              </>
            )}
            {expression === 'cheering' && (
              <>
                <FloatingDecor emoji="⭐" style={{ right: 2, top: 6 }} fontSize={28} reducedMotion={reducedMotion} />
                <FloatingDecor emoji="🎉" style={{ left: 2, top: 14 }} fontSize={20} reducedMotion={reducedMotion} delay={250} />
                <FloatingDecor emoji="🌈" style={{ right: 10, top: 60 }} fontSize={16} reducedMotion={reducedMotion} delay={150} />
              </>
            )}
            {expression === 'happy' && (
              <FloatingDecor emoji="🌟" style={{ right: 6, top: 12 }} fontSize={18} reducedMotion={reducedMotion} />
            )}
          </Animated.View>
        </View>
      </Pressable>
    </View>
  );
}

function FloatingDecor({
  emoji,
  style,
  fontSize,
  reducedMotion,
  delay = 0,
}: {
  emoji: string;
  style?: { left?: number; right?: number; top?: number };
  fontSize: number;
  reducedMotion: boolean;
  delay?: number;
}) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      stopPulse(pulse);
      return;
    }
    startPulse(pulse, delay);
    return () => stopPulse(pulse);
  }, [delay, reducedMotion, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.Text style={[styles.decor, { fontSize }, style, pulseStyle]} pointerEvents="none">
      {emoji}
    </Animated.Text>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  pressable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas: {
    width: BASE,
    height: BASE,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Halo rings with gentle radial glow
  haloRingGlow: {
    position: 'absolute',
    width: 168,
    height: 168,
    borderRadius: 84,
    top: 4,
    left: 4,
  },
  haloRing: {
    position: 'absolute',
    width: 158,
    height: 158,
    borderRadius: 79,
    borderWidth: 3.5,
    borderStyle: 'dashed',
    top: 9,
    left: 9,
    opacity: 0.55,
  },
  haloRingInner: {
    position: 'absolute',
    width: 144,
    height: 144,
    borderRadius: 72,
    borderWidth: 2,
    top: 16,
    left: 16,
    opacity: 0.35,
  },

  // Antenna
  antennaBase: {
    position: 'absolute',
    top: 12,
    left: 80,
    alignItems: 'center',
    zIndex: 10,
  },
  antennaStem: {
    width: 5,
    height: 18,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  antennaStar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -5,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#FFD600',
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 3,
  },
  antennaStarIcon: {
    fontSize: 15,
  },

  // Arms
  armWrap: {
    position: 'absolute',
    width: 28,
    height: 48,
    zIndex: 1,
    alignItems: 'center',
  },
  arm: {
    width: 24,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderBottomWidth: 3.5,
  },
  hand: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: -4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  handEmoji: {
    fontSize: 15,
  },

  // Body
  bodyOuter: {
    position: 'absolute',
    left: 30,
    top: 100,
    width: 116,
    height: 66,
    borderRadius: 36,
    zIndex: 2,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  body: {
    position: 'absolute',
    left: 3,
    top: 3,
    right: 3,
    bottom: 5,
    borderRadius: 32,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyTopSheen: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 12,
    borderRadius: 6,
    opacity: 0.5,
  },
  bellyStripes: {
    position: 'absolute',
    flexDirection: 'row',
    bottom: 6,
    left: 12,
    right: 12,
    height: 11,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  bellyStripe: {
    flex: 1,
  },

  // Head
  head: {
    position: 'absolute',
    left: 32,
    top: 28,
    width: 112,
    height: 102,
    borderRadius: 56,
    zIndex: 3,
    borderWidth: 3.5,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  headTopSheen: {
    position: 'absolute',
    top: 2,
    left: 18,
    right: 18,
    height: 14,
    borderRadius: 7,
    opacity: 0.55,
  },

  // Hair spikes on forehead
  hairSpikes: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
  },
  hairSpike: {
    width: 7,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.7)',
  },

  // Eyes (Big, Anime/Cartoon Sparkling Eyes)
  eye: {
    position: 'absolute',
    width: 26,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E8EAF6',
    shadowColor: '#1A237E',
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  eyeHappy: {
    position: 'absolute',
    width: 24,
    height: 12,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomWidth: 4.5,
    borderBottomColor: '#263238',
    backgroundColor: 'transparent',
    top: 36,
  },
  pupil: {
    width: 15,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#1A1040',
    marginBottom: 2,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
  },
  pupilUp: { marginBottom: 6, marginLeft: -2 },
  glint: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#FFFFFF',
    marginLeft: 2,
    marginTop: 2,
  },
  glint2: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.85)',
    marginLeft: 8,
    marginTop: 1,
  },
  starPupil: {
    fontSize: 16,
    lineHeight: 16,
    marginBottom: 2,
  },

  // Cheeks
  cheek: {
    position: 'absolute',
    width: 22,
    height: 15,
    borderRadius: 11,
    top: 60,
    opacity: 0.75,
  },

  // Nose
  nose: {
    position: 'absolute',
    left: 49,
    top: 54,
    width: 14,
    height: 9,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    zIndex: 4,
  },

  // Mouths
  mouthSmile: {
    position: 'absolute',
    left: 36,
    top: 64,
    width: 40,
    height: 20,
    borderRadius: 20,
    borderColor: 'transparent',
    borderBottomWidth: 5,
    borderBottomColor: '#880E4F',
  },
  mouthFlat: {
    position: 'absolute',
    left: 42,
    top: 70,
    width: 28,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#4A148C',
  },
  mouthOpen: {
    position: 'absolute',
    left: 40,
    top: 60,
    width: 32,
    height: 22,
    borderRadius: 14,
    backgroundColor: '#880E4F',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mouthOpenBig: {
    left: 36,
    width: 40,
    height: 26,
    borderRadius: 16,
  },
  mouthTeeth: {
    fontSize: 10,
    lineHeight: 10,
  },
  tongue: {
    width: 16,
    height: 8,
    borderRadius: 5,
    backgroundColor: '#FF4081',
    marginTop: 10,
    position: 'absolute',
    bottom: 2,
  },

  // Decorations
  decor: { position: 'absolute', zIndex: 6 },

  // Speech bubble
  bubbleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -12,
    alignItems: 'center',
    zIndex: 10,
  },
  bubble: {
    maxWidth: '115%',
    backgroundColor: '#FFFFFF',
    borderColor: '#FF4081',
    borderWidth: 2.5,
    borderBottomWidth: 4,
    borderBottomColor: '#C2185B',
    borderRadius: 18,
    paddingVertical: 7,
    paddingHorizontal: 12,
    shadowColor: '#C2185B',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  bubbleTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#C2185B',
    marginTop: -1,
  },
  bubbleText: {
    color: '#4A148C',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
});
