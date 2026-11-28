/**
 * Level 3 — Fill the Blank.
 *
 * A short letter or number sequence is missing one piece, e.g. "A, B, ?, D".
 * Three sparkling candidate bubbles sit at the bottom; the correct one slides
 * into the blank with a star burst and a spoken pronunciation.
 *
 * Five rounds, 1–3 stars, scores are 0–100.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { numberToWord } from '@/data/learningData';
import type { StarCount } from '@/types/game';
import { playSound, speak, stopSpeaking } from '@/utils/audio';

import {
  Burst,
  KID,
  LevelHud,
  candyColor,
  starsForScore,
  useGameTimers,
} from './gameUi';

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

export type Level3FillBlanksProps = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type SequenceKind = 'letter' | 'number';

type SequenceSeed = {
  values: string[];
  blankIndex: number;
  kind: SequenceKind;
};

type FillRound = {
  values: string[];
  blankIndex: number;
  answer: string;
  candidates: string[];
  kind: SequenceKind;
  /** "A, B, blank, D" — used for the voice prompt. */
  spoken: string;
  spokenAnswer: string;
};

/* -------------------------------------------------------------------------- */
/*                                  Content                                   */
/* -------------------------------------------------------------------------- */

const TOTAL_ROUNDS = 5;

const SEEDS: SequenceSeed[] = [
  { values: ['A', 'B', 'C', 'D'], blankIndex: 2, kind: 'letter' },
  { values: ['x', 'y', 'z'], blankIndex: 2, kind: 'letter' },
  { values: ['1', '2', '3', '4'], blankIndex: 2, kind: 'number' },
  { values: ['E', 'F', 'G', 'H'], blankIndex: 1, kind: 'letter' },
  { values: ['5', '6', '7', '8'], blankIndex: 3, kind: 'number' },
];

/** Two near-miss candidates that are not already part of the sequence. */
function letterDistractors(values: string[], answer: string): string[] {
  const lower = answer === answer.toLowerCase();
  const taken = new Set(values.map((value) => value.toUpperCase()));
  const base = answer.toUpperCase().charCodeAt(0);
  const pool: string[] = [];

  for (const offset of [2, -2, 3, -3, 4, -4, 5, -5]) {
    const code = base + offset;
    if (code < 65 || code > 90) {
      continue;
    }
    const letter = String.fromCharCode(code);
    if (taken.has(letter) || pool.includes(letter)) {
      continue;
    }
    pool.push(letter);
    if (pool.length === 2) {
      break;
    }
  }

  for (let code = 65; code <= 90 && pool.length < 2; code += 1) {
    const letter = String.fromCharCode(code);
    if (!taken.has(letter) && !pool.includes(letter)) {
      pool.push(letter);
    }
  }

  return pool.map((letter) => (lower ? letter.toLowerCase() : letter));
}

function numberDistractors(values: string[], answer: string): string[] {
  const value = Number(answer);
  const taken = new Set(values.map((entry) => Number(entry)));
  const pool: string[] = [];

  for (const offset of [2, -2, 3, -3, 4, -4, 5, -5]) {
    const candidate = value + offset;
    if (candidate < 1 || candidate > 100 || taken.has(candidate)) {
      continue;
    }
    pool.push(String(candidate));
    if (pool.length === 2) {
      break;
    }
  }

  for (let candidate = 1; candidate <= 100 && pool.length < 2; candidate += 1) {
    if (!taken.has(candidate) && !pool.includes(String(candidate))) {
      pool.push(String(candidate));
    }
  }

  return pool;
}

/** Put the answer at a different position each round. */
function arrangeCandidates(answer: string, distractors: string[], seed: number): string[] {
  const list = [answer, ...distractors];
  const swapAt = seed % list.length;
  const answerIndex = list.indexOf(answer);
  const copy = [...list];
  const current = copy[answerIndex];
  const target = copy[swapAt];
  if (current !== undefined && target !== undefined && answerIndex !== swapAt) {
    copy[swapAt] = current;
    copy[answerIndex] = target;
  }
  return copy;
}

function spokenSequence(values: string[], blankIndex: number, kind: SequenceKind): string {
  return values
    .map((value, index) => {
      if (index === blankIndex) {
        return 'blank';
      }
      if (kind === 'number') {
        try {
          return numberToWord(Number(value));
        } catch {
          return value;
        }
      }
      return value;
    })
    .join(', ');
}

function buildRounds(): FillRound[] {
  return SEEDS.slice(0, TOTAL_ROUNDS).map((seed, roundIndex) => {
    const values = [...seed.values];
    const answer = values[seed.blankIndex] ?? values[0] ?? 'A';
    const distractors =
      seed.kind === 'number'
        ? numberDistractors(values, answer)
        : letterDistractors(values, answer);

    return {
      values,
      blankIndex: seed.blankIndex,
      answer,
      candidates: arrangeCandidates(answer, distractors, roundIndex),
      kind: seed.kind,
      spoken: spokenSequence(values, seed.blankIndex, seed.kind),
      spokenAnswer: seed.kind === 'number' ? numberToWord(Number(answer)) : answer,
    };
  });
}

const ROUNDS = buildRounds();

/* -------------------------------------------------------------------------- */
/*                           Animation recipes                                */
/* -------------------------------------------------------------------------- */

function startFloating(
  bob: SharedValue<number>,
  sway: SharedValue<number>,
  phase: number,
): void {
  const duration = 1400 + (phase % 3) * 240;
  bob.value = withRepeat(
    withSequence(
      withTiming(-7, { duration, easing: Easing.inOut(Easing.quad) }),
      withTiming(3, { duration, easing: Easing.inOut(Easing.quad) }),
    ),
    -1,
    true,
  );
  sway.value = withRepeat(
    withSequence(
      withTiming(4, { duration: duration + 260, easing: Easing.inOut(Easing.quad) }),
      withTiming(-4, { duration: duration + 260, easing: Easing.inOut(Easing.quad) }),
    ),
    -1,
    true,
  );
}

function stopFloating(bob: SharedValue<number>, sway: SharedValue<number>): void {
  cancelAnimation(bob);
  cancelAnimation(sway);
  bob.value = 0;
  sway.value = 0;
}

function startWiggle(value: SharedValue<number>): void {
  value.value = withSequence(
    withTiming(-9, { duration: 55 }),
    withTiming(8, { duration: 55 }),
    withTiming(-6, { duration: 55 }),
    withTiming(5, { duration: 55 }),
    withTiming(0, { duration: 55 }),
  );
}

function startPopIn(value: SharedValue<number>): void {
  value.value = withSpring(1, { damping: 11, stiffness: 190, mass: 0.7 });
}

function stopPopIn(value: SharedValue<number>): void {
  cancelAnimation(value);
  value.value = 0;
}

/* -------------------------------------------------------------------------- */
/*                                  Screen                                    */
/* -------------------------------------------------------------------------- */

export default function Level3FillBlanks({
  onComplete,
  onExit,
}: Level3FillBlanksProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const gameWidth = Platform.OS === 'web' ? Math.min(width, 480) : width;
  const schedule = useGameTimers();

  const [roundIndex, setRoundIndex] = useState(0);
  const [filled, setFilled] = useState<string | null>(null);
  const [wrongInRound, setWrongInRound] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [hintCandidate, setHintCandidate] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [shake, setShake] = useState<{ value: string; nonce: number } | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [locked, setLocked] = useState(false);
  const [score, setScore] = useState(0);

  const scoreRef = useRef(0);
  const finishedRef = useRef(false);

  const round = ROUNDS[roundIndex];
  const tokenSize = Math.max(56, Math.min(72, (gameWidth - 92) / 4));
  const bubbleSize = Math.max(72, Math.min(92, (gameWidth - 88) / 3));

  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  // Read the sequence aloud at the start of every round.
  useEffect(() => {
    if (!round) {
      return;
    }
    void speak(`What comes next? ${round.spoken}`);
  }, [round]);

  // Gentle nudge after a long pause.
  useEffect(() => {
    if (!round || locked) {
      return;
    }
    const handle = setTimeout(() => {
      setHint('Look at the pattern. Try the sparkly bubble!');
      setHintCandidate(round.answer);
      void speak('Look at the pattern. Try the sparkly bubble at the bottom.');
    }, 9000);
    return () => clearTimeout(handle);
  }, [locked, round]);

  const advanceRound = useCallback(
    (finalScore: number) => {
      if (roundIndex + 1 >= TOTAL_ROUNDS) {
        if (finishedRef.current) {
          return;
        }
        finishedRef.current = true;
        setFeedback('Level complete! 🏆');
        schedule(() => onComplete(starsForScore(finalScore), finalScore), 900);
        return;
      }

      setRoundIndex((index) => index + 1);
      setFilled(null);
      setWrongInRound(0);
      setHint(null);
      setHintCandidate(null);
      setFeedback(null);
      setShake(null);
      setLocked(false);
    },
    [onComplete, roundIndex, schedule],
  );

  const handleCandidatePress = useCallback(
    (value: string) => {
      if (!round || locked) {
        return;
      }
      setHint(null);
      setHintCandidate(null);

      if (value !== round.answer) {
        const nextWrong = wrongInRound + 1;
        setWrongInRound(nextWrong);
        setFeedback(null);
        setShake({ value, nonce: Date.now() });
        void playSound('tap');

        if (nextWrong >= 2) {
          setHint('Here is a hint! Try the sparkling bubble.');
          setHintCandidate(round.answer);
          void speak('Here is a hint. Try the sparkling bubble.');
        } else {
          const previous =
            round.values[Math.max(round.blankIndex - 1, 0)] ?? round.values[0] ?? '';
          void speak(`Not that one. What comes after ${previous}?`);
        }
        return;
      }

      setLocked(true);
      setFilled(value);
      setBurstKey((key) => key + 1);

      const points = Math.max(10, 20 - wrongInRound * 5);
      const nextScore = Math.min(100, scoreRef.current + points);
      scoreRef.current = nextScore;
      setScore(nextScore);
      setFeedback(`Yes! ${round.answer} fits perfectly!`);
      void playSound('pop');
      void speak(`Yes! ${round.spokenAnswer}. ${round.spoken}.`);
      schedule(() => advanceRound(nextScore), 1800);
    },
    [advanceRound, locked, round, schedule, wrongInRound],
  );

  const statusText = feedback ?? hint;

  const sequence = useMemo(() => {
    if (!round) {
      return [];
    }
    return round.values.map((value, index) => ({
      value,
      isBlank: index === round.blankIndex,
      key: `${roundIndex}-${index}`,
    }));
  }, [round, roundIndex]);

  if (!round) {
    return null;
  }

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 10 },
      ]}
    >
      <LevelHud
        title="Level 3: Fill the Blank"
        emoji="🧩"
        round={roundIndex}
        totalRounds={TOTAL_ROUNDS}
        score={score}
        onExit={onExit}
        accent={KID.purple}
      />

      <View style={styles.gamePanel}>
        <View style={styles.promptBubble}>
          <Text style={styles.promptTitle}>What comes next?</Text>
          <Text style={styles.promptSmall}>Look at the pattern.</Text>
        </View>

        <View style={styles.sequenceCard}>
          <View style={styles.sequenceRow}>
            {sequence.map((token) =>
              token.isBlank ? (
                <BlankToken
                  key={`blank-${roundIndex}`}
                  filled={filled}
                  size={tokenSize}
                  burstKey={burstKey}
                />
              ) : (
                <View
                  key={token.key}
                  style={[
                    styles.token,
                    styles.filledToken,
                    { width: tokenSize, height: tokenSize * 1.1 },
                  ]}
                >
                  <Text
                    style={[
                      styles.tokenText,
                      {
                        fontSize:
                          token.value.length > 1 ? tokenSize * 0.36 : tokenSize * 0.46,
                      },
                    ]}
                  >
                    {token.value}
                  </Text>
                </View>
              ),
            )}
          </View>
        </View>

        <View style={styles.statusRow}>
          {statusText ? (
            <View
              style={[
                styles.statusChip,
                feedback ? styles.statusChipGood : null,
              ]}
            >
              <Text style={[styles.statusText, feedback ? styles.statusTextGood : null]}>
                {feedback ? `🌟 ${statusText}` : `👆 ${statusText}`}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.tray}>
          <Text style={styles.trayLabel}>Tap the missing piece</Text>
          <View style={styles.candidateRow}>
            {round.candidates.map((value, index) => (
              <CandidateBubble
                key={`${roundIndex}-${value}`}
                value={value}
                color={candyColor(index + roundIndex)}
                phase={index + roundIndex}
                size={bubbleSize}
                disabled={locked}
                used={filled === value}
                hinted={hintCandidate === value && filled === null}
                shakeSignal={shake?.value === value ? shake.nonce : 0}
                onPress={() => handleCandidatePress(value)}
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Sequence UI                                */
/* -------------------------------------------------------------------------- */

function BlankToken({
  filled,
  size,
  burstKey,
}: {
  filled: string | null;
  size: number;
  burstKey: number;
}) {
  const pop = useSharedValue(0);

  useEffect(() => {
    if (filled) {
      startPopIn(pop);
      return () => stopPopIn(pop);
    }
  }, [filled, pop]);

  const fillStyle = useAnimatedStyle(() => ({
    opacity: filled ? Math.min(1, pop.value * 1.6) : 1,
    transform: filled
      ? [{ translateY: (1 - pop.value) * 46 }, { scale: 0.55 + pop.value * 0.45 }]
      : [{ translateY: 0 }, { scale: 1 }],
  }));

  return (
    <View style={[styles.tokenSlot, { width: size, height: size * 1.1 }]}>
      {filled ? (
        <Animated.View
          style={[
            styles.token,
            styles.tokenCorrect,
            { width: size, height: size * 1.1 },
            fillStyle,
          ]}
        >
          <Text style={[styles.tokenText, { fontSize: size * 0.46 }]}>{filled}</Text>
        </Animated.View>
      ) : (
        <View
          style={[
            styles.token,
            styles.tokenBlank,
            { width: size, height: size * 1.1 },
          ]}
        >
          <Text style={styles.blankMark}>?</Text>
        </View>
      )}
      {filled ? <Burst burstKey={burstKey} count={12} /> : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Candidate                                   */
/* -------------------------------------------------------------------------- */

type CandidateBubbleProps = {
  value: string;
  color: string;
  phase: number;
  size: number;
  disabled: boolean;
  used: boolean;
  hinted: boolean;
  shakeSignal: number;
  onPress: () => void;
};

function CandidateBubble({
  value,
  color,
  phase,
  size,
  disabled,
  used,
  hinted,
  shakeSignal,
  onPress,
}: CandidateBubbleProps) {
  const bob = useSharedValue(0);
  const sway = useSharedValue(0);
  const wiggle = useSharedValue(0);
  const lastShake = useRef(0);

  useEffect(() => {
    startFloating(bob, sway, phase);
    return () => stopFloating(bob, sway);
  }, [bob, phase, sway]);

  useEffect(() => {
    if (shakeSignal > 0 && shakeSignal !== lastShake.current) {
      lastShake.current = shakeSignal;
      startWiggle(wiggle);
    }
  }, [shakeSignal, wiggle]);

  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bob.value },
      { translateX: sway.value + wiggle.value },
      { scale: used ? 0.9 : 1 },
    ],
    opacity: used ? 0.4 : 1,
  }));

  return (
    <Animated.View style={[{ width: size, height: size }, bubbleStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Answer ${value}`}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.candidate,
          {
            backgroundColor: color,
            borderColor: hinted ? KID.gold : 'rgba(255, 255, 255, 0.75)',
            borderWidth: hinted ? 5 : 4,
          },
          pressed && !disabled ? styles.candidatePressed : null,
        ]}
      >
        <View style={styles.bubbleShine} />
        <Text
          style={[styles.candidateText, { fontSize: value.length > 1 ? size * 0.36 : size * 0.46 }]}
          numberOfLines={1}
        >
          {value}
        </Text>
        {hinted ? (
          <Text style={styles.candidateHint} pointerEvents="none">
            👆
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  gamePanel: {
    flex: 1,
    marginHorizontal: 10,
    marginTop: 4,
    borderRadius: 28,
    backgroundColor: '#FFFDF8',
    borderWidth: 3,
    borderColor: '#E7DCFF',
    padding: 12,
    overflow: 'hidden',
  },
  promptBubble: {
    alignSelf: 'center',
    backgroundColor: '#F1E9FF',
    borderWidth: 3,
    borderColor: KID.purple,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 8,
    alignItems: 'center',
  },
  promptTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#5B2BB8',
  },
  promptSmall: {
    marginTop: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#8B71C4',
  },

  sequenceCard: {
    marginTop: 12,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#EFE4D6',
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  sequenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  tokenSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  token: {
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  filledToken: {
    backgroundColor: '#FFB84D',
  },
  tokenCorrect: {
    backgroundColor: KID.green,
  },
  tokenBlank: {
    backgroundColor: '#FFF6D6',
    borderColor: KID.gold,
    borderStyle: 'dashed',
    borderWidth: 4,
  },
  tokenText: {
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.16)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
  blankMark: {
    fontSize: 32,
    fontWeight: '900',
    color: '#C79A00',
  },

  statusRow: {
    height: 58,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  statusChip: {
    maxWidth: '96%',
    backgroundColor: '#FFF3C4',
    borderWidth: 2,
    borderColor: KID.gold,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  statusChipGood: {
    backgroundColor: '#E5FBEC',
    borderColor: KID.green,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#7A5200',
    textAlign: 'center',
  },
  statusTextGood: {
    color: KID.greenInk,
  },

  tray: {
    marginTop: 'auto',
    backgroundColor: '#F8F4FF',
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#E7DCFF',
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  trayLabel: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '900',
    color: '#6A4CA8',
    marginBottom: 10,
  },
  candidateRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  candidate: {
    flex: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3B1B4E',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  candidatePressed: {
    transform: [{ scale: 0.93 }],
  },
  candidateText: {
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.18)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
  candidateHint: {
    position: 'absolute',
    top: -12,
    right: -4,
    fontSize: 20,
  },
  bubbleShine: {
    position: 'absolute',
    top: '13%',
    left: '17%',
    width: '28%',
    height: '17%',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    transform: [{ rotate: '-20deg' }],
  },
});
