/**
 * FunLearn Kids — Level 4: Color Pick.
 *
 * Teaches the 10 core colors (red, blue, yellow, green, orange, pink, purple,
 * black, white, brown) through big, friendly colored buckets with everyday
 * object examples, then finishes with a magical color-mixing round.
 *
 * - 5 rounds: "Find the red color!" → "Can you tap the yellow sun?" …
 *   and a final round about mixing two colors.
 * - Immediate voice + sparkle-burst feedback; wrong taps wiggle and teach the
 *   tapped colour's name, so the child can retry without punishment.
 * - Star reward through `onComplete(stars, score)` when all rounds are done.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  cancelAnimation,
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
import {
  playAnswerFeedback,
  playCelebration,
  playSound,
  speak,
  stopSpeaking,
} from '@/utils/audio';
import {
  LevelHud,
  Burst,
  clampScore,
  starsForScore,
  useGameTimers,
} from './gameUi';

/* -------------------------------------------------------------------------- */
/*                                    Data                                    */
/* -------------------------------------------------------------------------- */

interface ColorExample {
  emoji: string;
  label: string;
}

interface ColorItem {
  name: string;
  /** Fill colour of the bucket (hex). */
  hex: string;
  /** Border that stays visible around light fills such as white. */
  borderHex: string;
  /** Readable text colour drawn on top of the bucket fill. */
  textHex: string;
  examples: ColorExample[];
}

const COLOR_ITEMS: ColorItem[] = [
  {
    name: 'Red',
    hex: '#E53935',
    borderHex: '#B71C1C',
    textHex: '#FFFFFF',
    examples: [
      { emoji: '🍎', label: 'Red Apple' },
      { emoji: '🍓', label: 'Red Strawberry' },
    ],
  },
  {
    name: 'Blue',
    hex: '#1E88E5',
    borderHex: '#0D47A1',
    textHex: '#FFFFFF',
    examples: [
      { emoji: '🐳', label: 'Blue Whale' },
      { emoji: '💧', label: 'Blue Raindrop' },
    ],
  },
  {
    name: 'Yellow',
    hex: '#FDD835',
    borderHex: '#F9A825',
    textHex: '#5D4037',
    examples: [
      { emoji: '☀️', label: 'Yellow Sun' },
      { emoji: '🍌', label: 'Yellow Banana' },
    ],
  },
  {
    name: 'Green',
    hex: '#43A047',
    borderHex: '#1B5E20',
    textHex: '#FFFFFF',
    examples: [
      { emoji: '🐸', label: 'Green Frog' },
      { emoji: '🐢', label: 'Green Turtle' },
    ],
  },
  {
    name: 'Orange',
    hex: '#FB8C00',
    borderHex: '#E65100',
    textHex: '#FFFFFF',
    examples: [
      { emoji: '🍊', label: 'Orange Fruit' },
      { emoji: '🥕', label: 'Orange Carrot' },
    ],
  },
  {
    name: 'Pink',
    hex: '#EC407A',
    borderHex: '#AD1457',
    textHex: '#FFFFFF',
    examples: [
      { emoji: '🐷', label: 'Pink Pig' },
      { emoji: '🍦', label: 'Pink Ice Cream' },
    ],
  },
  {
    name: 'Purple',
    hex: '#8E24AA',
    borderHex: '#4A148C',
    textHex: '#FFFFFF',
    examples: [
      { emoji: '🍇', label: 'Purple Grapes' },
      { emoji: '🍆', label: 'Purple Eggplant' },
    ],
  },
  {
    name: 'Black',
    hex: '#263238',
    borderHex: '#000000',
    textHex: '#FFFFFF',
    examples: [
      { emoji: '🦇', label: 'Black Bat' },
      { emoji: '🕷️', label: 'Black Spider' },
    ],
  },
  {
    name: 'White',
    hex: '#FAFAFA',
    borderHex: '#90A4AE',
    textHex: '#37474F',
    examples: [
      { emoji: '☁️', label: 'White Cloud' },
      { emoji: '🐑', label: 'White Sheep' },
    ],
  },
  {
    name: 'Brown',
    hex: '#6D4C41',
    borderHex: '#3E2723',
    textHex: '#FFFFFF',
    examples: [
      { emoji: '🍫', label: 'Brown Chocolate' },
      { emoji: '🐻', label: 'Brown Bear' },
    ],
  },
];

const COLORS_BY_NAME = new Map(COLOR_ITEMS.map((item) => [item.name, item]));

function colorItem(name: string): ColorItem {
  return COLORS_BY_NAME.get(name) ?? COLOR_ITEMS[0];
}

type Round =
  | {
      kind: 'find';
      target: string;
      options: string[];
      prompt: string;
    }
  | {
      kind: 'mix';
      first: string;
      second: string;
      answer: string;
      options: string[];
      prompt: string;
      praise: string;
    };

/** Five rounds: four colour-finding games plus the colour-mixing finale. */
function buildRounds(): Round[] {
  return [
    {
      kind: 'find',
      target: 'Red',
      options: ['Red', 'Blue', 'Yellow'],
      prompt: 'Find the red color!',
    },
    {
      kind: 'find',
      target: 'Yellow',
      options: ['Yellow', 'Green', 'Purple'],
      prompt: 'Can you tap the yellow sun?',
    },
    {
      kind: 'find',
      target: 'Green',
      options: ['Green', 'Black', 'Pink', 'White'],
      prompt: 'Where is the green frog? Tap the green color!',
    },
    {
      kind: 'find',
      target: 'Pink',
      options: ['Pink', 'Orange', 'Brown', 'Blue'],
      prompt: 'Find the pink color!',
    },
    {
      kind: 'mix',
      first: 'Red',
      second: 'Yellow',
      answer: 'Orange',
      options: ['Orange', 'Green', 'Purple'],
      prompt: 'Red plus Yellow makes… which color?',
      praise: 'Wow! Red and yellow together make orange!',
    },
  ];
}

export type Level4ColorPickProps = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

/* -------------------------------------------------------------------------- */
/*                              Animation helpers                             */
/*                                                                            */
/* Shared values are mutated only inside these module-level helpers so the    */
/* component hooks stay free of imperative writes (React 19 immutability).    */
/* -------------------------------------------------------------------------- */

function popBounce(scale: SharedValue<number>): void {
  'worklet';
  scale.value = withSequence(
    withSpring(1.12, { damping: 4, stiffness: 320 }),
    withSpring(1, { damping: 8 }),
  );
}

function wiggleRotate(rotate: SharedValue<number>): void {
  'worklet';
  rotate.value = withSequence(
    withTiming(-10, { duration: 90 }),
    withTiming(10, { duration: 90 }),
    withTiming(-6, { duration: 90 }),
    withTiming(0, { duration: 90 }),
  );
}

function floatLoop(rise: SharedValue<number>, offset: number): void {
  'worklet';
  rise.value = withDelay(
    offset,
    withRepeat(
      withSequence(
        withTiming(-10, { duration: 1300 }),
        withTiming(0, { duration: 1300 }),
      ),
      -1,
      true,
    ),
  );
}

function stopFloat(rise: SharedValue<number>): void {
  cancelAnimation(rise);
  rise.value = 0;
}

/* -------------------------------------------------------------------------- */
/*                              Sub-components                                */
/* -------------------------------------------------------------------------- */

/** Big colored bucket card with an object example. */
function ColorBucket({
  item,
  disabled,
  onPress,
}: {
  item: ColorItem;
  disabled: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const rise = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: rise.value }],
  }));

  useEffect(() => {
    floatLoop(rise, ((item.name.length * 137) % 500));
    return () => stopFloat(rise);
  }, [rise, item.name]);

  const primaryExample = item.examples[0];

  return (
    <Animated.View style={[animatedStyle, styles.bucketWrap]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.name} color bucket. Example: ${primaryExample.label}.`}
        disabled={disabled}
        onPress={() => {
          popBounce(scale);
          onPress();
        }}
        style={({ pressed }) => [styles.bucket, pressed && styles.pressed]}>
        <View
          style={[
            styles.bucketBody,
            { backgroundColor: item.hex, borderColor: item.borderHex },
          ]}>
          <Text style={styles.bucketEmoji}>{primaryExample.emoji}</Text>
          <Text style={[styles.bucketExampleLabel, { color: item.textHex }]}>
            {primaryExample.label}
          </Text>
        </View>
        <View style={styles.bucketBase}>
          <Text style={[styles.bucketName, { color: item.borderHex }]}>
            {item.name}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Main component                                */
/* -------------------------------------------------------------------------- */

export default function Level4ColorPick({
  onComplete,
  onExit,
}: Level4ColorPickProps) {
  const insets = useSafeAreaInsets();
  const schedule = useGameTimers();

  const rounds = useMemo(() => buildRounds(), []);
  const totalRounds = rounds.length;

  const [roundIndex, setRoundIndex] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [correctCount, setCorrectCount] = useState(0);
  const [score, setScore] = useState(0);
  const [wrongName, setWrongName] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // remounts the sparkle burst
  const [finished, setFinished] = useState(false);

  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${shake.value}deg` }],
  }));

  const round = rounds[roundIndex];

  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  // Welcome + round prompt voice-over.
  useEffect(() => {
    const current = rounds[roundIndex];
    if (!current) {
      return;
    }
    if (roundIndex === 0) {
      void speak('Level 4! Let us learn colors! Tap the right bucket!', {
        interrupt: true,
      });
      schedule(() => void speak(current.prompt, { interrupt: true }), 1400);
    } else {
      schedule(() => void speak(current.prompt, { interrupt: true }), 150);
    }
  }, [roundIndex, rounds, schedule]);

  /** Finish the level: celebrate, then hand the result to the parent. */
  const handleFinish = useCallback(
    (finalScore: number) => {
      setFinished(true);
      playSound('unlock');
      playCelebration();
      void speak('Hooray! You finished the color level! You know all ten colors!', {
        interrupt: true,
      });
      schedule(() => onComplete(starsForScore(finalScore), clampScore(finalScore)), 1400);
    },
    [onComplete, schedule],
  );

  const handleBucketPress = useCallback(
    (tappedName: string) => {
      if (!round || feedback !== 'none' || finished) {
        return;
      }

      if (round.kind === 'find') {
        if (tappedName === round.target) {
          const target = colorItem(round.target);
          const nextCorrect = correctCount + 1;
          setFeedback('correct');
          setAttempt((prev) => prev + 1);
          setCorrectCount(nextCorrect);
          setScore(clampScore(Math.round((nextCorrect / totalRounds) * 100)));
          playAnswerFeedback(true);
          void speak(
            `Yes! ${round.target}! ${target.examples[0].label} is ${round.target.toLowerCase()}!`,
            { interrupt: true },
          );
          schedule(() => {
            if (roundIndex + 1 >= totalRounds) {
              handleFinish(Math.round((nextCorrect / totalRounds) * 100));
              return;
            }
            setFeedback('none');
            setRoundIndex((prev) => prev + 1);
          }, 2100);
        } else {
          const tapped = colorItem(tappedName);
          setFeedback('wrong');
          setWrongName(tappedName);
          wiggleRotate(shake);
          playAnswerFeedback(false);
          void speak(`That is ${tapped.name}. Try again! Find ${round.target}!`, {
            interrupt: true,
          });
          schedule(() => {
            setFeedback('none');
            setWrongName(null);
          }, 1500);
        }
        return;
      }

      // Colour-mixing round.
      if (tappedName === round.answer) {
        const nextCorrect = correctCount + 1;
        setFeedback('correct');
        setAttempt((prev) => prev + 1);
        setCorrectCount(nextCorrect);
        setScore(clampScore(Math.round((nextCorrect / totalRounds) * 100)));
        playAnswerFeedback(true);
        void speak(`${round.praise} Magic!`, { interrupt: true });
        schedule(
          () => handleFinish(Math.round((nextCorrect / totalRounds) * 100)),
          2400,
        );
      } else {
        const tapped = colorItem(tappedName);
        setFeedback('wrong');
        setWrongName(tappedName);
        wiggleRotate(shake);
        playAnswerFeedback(false);
        void speak(`Not ${tapped.name}. Mix again! ${round.prompt}`, { interrupt: true });
        schedule(() => {
          setFeedback('none');
          setWrongName(null);
        }, 1700);
      }
    },
    [
      correctCount,
      feedback,
      finished,
      handleFinish,
      round,
      roundIndex,
      schedule,
      shake,
      totalRounds,
    ],
  );

  if (!round) {
    return null;
  }

  const columns = round.options.length > 3 ? 2 : 3;

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 12 },
      ]}>
      <LevelHud
        title="Level 4: Color Pick"
        emoji="🎨"
        round={roundIndex}
        totalRounds={totalRounds}
        score={score}
        onExit={onExit}
        accent="#7C4DFF"
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Prompt card */}
        <Animated.View key={`prompt-${roundIndex}`} entering={FadeInDown}>
          <View style={styles.promptCard}>
            {round.kind === 'mix' ? (
              <View style={styles.mixRow}>
                <View style={[styles.mixDot, { backgroundColor: colorItem(round.first).hex }]} />
                <Text style={styles.mixSign}>+</Text>
                <View style={[styles.mixDot, { backgroundColor: colorItem(round.second).hex }]} />
                <Text style={styles.mixSign}>=</Text>
                <Text style={styles.mixQuestion}>❓</Text>
              </View>
            ) : null}
            <Text style={styles.promptText}>🔊 {round.prompt}</Text>
          </View>
        </Animated.View>

        {/* Buckets */}
        <Animated.View
          key={`round-${roundIndex}-${attempt}`}
          entering={FadeInDown}
          style={[shakeStyle, styles.shakeWrap]}>
          <View style={[styles.bucketGrid, { maxWidth: columns === 2 ? 420 : 520 }]}>
            {round.options.map((optionName) => (
              <View
                key={optionName}
                style={{ width: columns === 2 ? '46%' : '30%', aspectRatio: 0.92 }}>
                <ColorBucket
                  item={colorItem(optionName)}
                  disabled={feedback !== 'none' || finished}
                  onPress={() => handleBucketPress(optionName)}
                />
              </View>
            ))}
          </View>
          {feedback === 'correct' ? (
            <Burst burstKey={`${roundIndex}-${attempt}`} count={10} />
          ) : null}
        </Animated.View>

        {feedback === 'wrong' ? (
          <Text style={styles.wrongHint}>
            {wrongName ? `Oops! ${wrongName} is not the one!` : 'Oops!'} Listen and try
            again 💛
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  promptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 4,
    borderColor: '#CE93D8',
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: 'center',
    marginVertical: 10,
    width: '100%',
    maxWidth: 460,
  },
  promptText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#37474F',
    textAlign: 'center',
  },
  mixRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  mixDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  mixSign: {
    fontSize: 26,
    fontWeight: '900',
    color: '#6A1B9A',
  },
  mixQuestion: {
    fontSize: 30,
  },
  shakeWrap: {
    width: '100%',
    alignItems: 'center',
  },
  bucketGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    width: '100%',
    marginVertical: 10,
  },
  bucketWrap: {
    flex: 1,
  },
  bucket: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#FFE0B2',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 5,
  },
  bucketBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  bucketEmoji: {
    fontSize: 54,
  },
  bucketExampleLabel: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
    textAlign: 'center',
  },
  bucketBase: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    alignItems: 'center',
  },
  bucketName: {
    fontSize: 20,
    fontWeight: '900',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  wrongHint: {
    fontSize: 18,
    fontWeight: '800',
    color: '#E65100',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
    marginTop: 6,
    textAlign: 'center',
  },
});
