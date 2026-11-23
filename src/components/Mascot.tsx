/**
 * FunLearn Kids — Sparky the Rainbow Star Character.
 *
 * Sparky is a super colorful, vibrant cartoon character drawn entirely with
 * Views (no image assets needed), animated with `react-native-reanimated`.
 *
 * Features:
 * - Rainbow-colored star-shaped body with vivid gradient-like colors
 * - Big sparkly eyes with star pupils
 * - Rainbow antenna on top
 * - Colorful zigzag arms/hands
 * - Floating rainbow sparkles and stars around the character
 * - Bouncing, spinning, waving animations
 * - Speech bubble on tap
 *
 * Expressions: `happy`, `excited`, `thinking`, `cheering`.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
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
/*                          Animation helpers                                  */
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

  // Pick body color by expression
  const bodyColors = {
    happy: { body: '#FF6EC7', accent: '#FFD700', shadow: '#E040FB' },
    excited: { body: '#FF1744', accent: '#FFD600', shadow: '#FF9100' },
    thinking: { body: '#7C4DFF', accent: '#00B0FF', shadow: '#651FFF' },
    cheering: { body: '#FF9100', accent: '#FF1744', shadow: '#FFD600' },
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
            {/* Rainbow halo ring behind character */}
            <View style={[styles.haloRing, { borderColor: bc.accent }]} />
            <View style={[styles.haloRingInner, { borderColor: bc.shadow }]} />

            {/* Antenna on top */}
            <View style={styles.antennaBase}>
              <View style={[styles.antennaStem, { backgroundColor: bc.accent }]} />
              <Animated.View style={[styles.antennaStar, spinStyle, { backgroundColor: bc.accent }]}>
                <Text style={styles.antennaStarIcon}>⭐</Text>
              </Animated.View>
            </View>

            {/* Left arm / wave */}
            <View style={[styles.armWrap, { left: 10, top: 108 }]} pointerEvents="none">
              <View style={[styles.arm, { backgroundColor: bc.body }]}>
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
              <View style={[styles.arm, { backgroundColor: bc.body }]}>
                <View style={[styles.hand, { backgroundColor: bc.accent }]}>
                  <Text style={styles.handEmoji}>🤚</Text>
                </View>
              </View>
            </Animated.View>

            {/* Body — bright star-shaped body */}
            <View style={[styles.bodyOuter, { backgroundColor: bc.shadow }]}>
              <View style={[styles.body, { backgroundColor: bc.body }]}>
                {/* Rainbow belly stripe */}
                <View style={styles.bellyStripes}>
                  {RAINBOW_COLORS.slice(0, 5).map((color, i) => (
                    <View key={i} style={[styles.bellyStripe, { backgroundColor: color }]} />
                  ))}
                </View>
              </View>
            </View>

            {/* Head */}
            <View style={[styles.head, { backgroundColor: bc.body }]}>
              {/* Cheeks */}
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
                    <View style={[styles.eye, { left: 20, top: 30 }]}>
                      {expression === 'excited' ? (
                        <Text style={styles.starPupil}>⭐</Text>
                      ) : (
                        <View style={[styles.pupil, expression === 'thinking' && styles.pupilUp]}>
                          <View style={styles.glint} />
                          <View style={styles.glint2} />
                        </View>
                      )}
                    </View>
                    <View style={[styles.eye, { right: 20, top: 30 }]}>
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

              {/* Nose */}
              <View style={[styles.nose, { backgroundColor: bc.accent }]} />

              {/* Rainbow hair spikes on top */}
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

/* -------------------------------------------------------------------------- */
/*                             Floating decoration                            */
/* -------------------------------------------------------------------------- */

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

  // Halo rings
  haloRing: {
    position: 'absolute',
    width: 158,
    height: 158,
    borderRadius: 79,
    borderWidth: 4,
    borderStyle: 'dashed',
    top: 9,
    left: 9,
    opacity: 0.4,
  },
  haloRingInner: {
    position: 'absolute',
    width: 144,
    height: 144,
    borderRadius: 72,
    borderWidth: 2.5,
    top: 16,
    left: 16,
    opacity: 0.25,
  },

  // Antenna
  antennaBase: {
    position: 'absolute',
    top: 14,
    left: 80,
    alignItems: 'center',
    zIndex: 10,
  },
  antennaStem: {
    width: 5,
    height: 18,
    borderRadius: 3,
  },
  antennaStar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  antennaStarIcon: {
    fontSize: 14,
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
  },
  hand: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: -4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  handEmoji: {
    fontSize: 14,
  },

  // Body
  bodyOuter: {
    position: 'absolute',
    left: 30,
    top: 102,
    width: 116,
    height: 64,
    borderRadius: 36,
    zIndex: 2,
  },
  body: {
    position: 'absolute',
    left: 4,
    top: 4,
    right: 4,
    bottom: 4,
    borderRadius: 32,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellyStripes: {
    position: 'absolute',
    flexDirection: 'row',
    bottom: 6,
    left: 10,
    right: 10,
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  bellyStripe: {
    flex: 1,
  },

  // Head
  head: {
    position: 'absolute',
    left: 32,
    top: 30,
    width: 112,
    height: 100,
    borderRadius: 56,
    zIndex: 3,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
    overflow: 'hidden',
  },

  // Hair spikes on forehead
  hairSpikes: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
  },
  hairSpike: {
    width: 7,
    borderRadius: 4,
  },

  // Eyes
  eye: {
    position: 'absolute',
    width: 24,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
  },
  eyeHappy: {
    position: 'absolute',
    width: 24,
    height: 12,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomWidth: 4,
    borderBottomColor: '#3A2A1A',
    backgroundColor: 'transparent',
    top: 36,
  },
  pupil: {
    width: 13,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#1A1040',
    marginBottom: 3,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
  },
  pupilUp: { marginBottom: 7, marginLeft: -3 },
  glint: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    marginLeft: 2,
    marginTop: 2,
  },
  glint2: {
    width: 2.5,
    height: 2.5,
    borderRadius: 1.25,
    backgroundColor: 'rgba(255,255,255,0.7)',
    marginLeft: 7,
    marginTop: 1,
  },
  starPupil: {
    fontSize: 15,
    lineHeight: 15,
    marginBottom: 3,
  },

  // Cheeks
  cheek: {
    position: 'absolute',
    width: 20,
    height: 14,
    borderRadius: 10,
    top: 60,
    opacity: 0.65,
  },

  // Nose
  nose: {
    position: 'absolute',
    left: 50,
    top: 54,
    width: 12,
    height: 8,
    borderRadius: 6,
    zIndex: 4,
  },

  // Mouths
  mouthSmile: {
    position: 'absolute',
    left: 36,
    top: 65,
    width: 40,
    height: 20,
    borderRadius: 20,
    borderColor: 'transparent',
    borderBottomWidth: 5,
    borderBottomColor: '#E040FB',
  },
  mouthFlat: {
    position: 'absolute',
    left: 42,
    top: 70,
    width: 28,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#7C4DFF',
  },
  mouthOpen: {
    position: 'absolute',
    left: 40,
    top: 60,
    width: 32,
    height: 22,
    borderRadius: 14,
    backgroundColor: '#E040FB',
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
    top: -8,
    alignItems: 'center',
    zIndex: 10,
  },
  bubble: {
    maxWidth: '110%',
    backgroundColor: '#FFFFFF',
    borderColor: '#FF6EC7',
    borderWidth: 2.5,
    borderRadius: 16,
    paddingVertical: 7,
    paddingHorizontal: 12,
    shadowColor: '#E040FB',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  bubbleTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FF6EC7',
    marginTop: -1,
  },
  bubbleText: {
    color: '#7C4DFF',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },
});
