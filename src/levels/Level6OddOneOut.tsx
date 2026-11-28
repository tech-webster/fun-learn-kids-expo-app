/**
 * FunLearn Kids — Level 6: Odd One Out.
 *
 * Five rounds of "Which one does not belong?" with cute cartoon cards:
 * 3 fruits + a tiger, three circles + a triangle, 1-2-3 + the letter A,
 * three vehicles + a strawberry, three birds + a fish.
 *
 * - The card order is shuffled every round, so the odd one lands in a
 *   surprise spot each time the level is played.
 * - Tapping a card speaks its name, so every card is a mini voice lesson.
 * - The odd one out earns a colourful spinning victory ring, sparkles and an
 *   explanation: "Great job! A tiger is an animal, not a fruit!"
 * - Wrong taps gently wiggle and explain what the tapped item actually is.
 * - Finishes with the standard `onComplete(stars, score)` star reward.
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

import {
  playAnswerFeedback,
  playCelebration,
  playSound,
  speak,
  stopSpeaking,
} from '@/utils/audio';
import {
  Burst,
  GrandCelebrationConfetti,
  LevelHud,
  clampScore,
  starsForScore,
  useGameTimers,
} from './gameUi';
import RoundWelcomeModal from '@/components/RoundWelcomeModal';

import type { StarCount } from '@/types/game';

/* -------------------------------------------------------------------------- */
/*                                    Data                                    */
/* -------------------------------------------------------------------------- */

interface OddItem {
  name: string;
  /** Emoji artwork; use `bigText` instead for numbers / letters / shapes. */
  emoji?: string;
  /** Large glyph artwork for shapes, numbers and letters. */
  bigText?: string;
  /** What the thing actually is, with the right article: "an animal". */
  kind: string;
}

interface OddRound {
  hint: string;
  items: OddItem[];
  /** Index of the item that does not belong. */
  oddIndex: number;
  /** Praise spoken when the child finds the odd one. */
  explanation: string;
}

const ROUNDS: OddRound[] = [
  {
    hint: 'One of these is not a fruit!',
    items: [
      { name: 'Apple', emoji: '🍎', kind: 'a fruit' },
      { name: 'Banana', emoji: '🍌', kind: 'a fruit' },
      { name: 'Grapes', emoji: '🍇', kind: 'a fruit' },
      { name: 'Tiger', emoji: '🐯', kind: 'an animal' },
    ],
    oddIndex: 3,
    explanation: 'Great job! A tiger is an animal, not a fruit!',
  },
  {
    hint: 'Three of these are completely round. One is different!',
    items: [
      { name: 'Circle', emoji: '⚪', kind: 'a round shape' },
      { name: 'Circle', emoji: '⚪', kind: 'a round shape' },
      { name: 'Circle', emoji: '⚪', kind: 'a round shape' },
      { name: 'Triangle', emoji: '🔺', kind: 'a pointy shape' },
    ],
    oddIndex: 3,
    explanation:
      'Fantastic! The triangle has pointy, straight sides. The circles are all round!',
  },
  {
    hint: 'Three of these are numbers. Something sneaky is hiding!',
    items: [
      { name: 'Number 1', bigText: '1', kind: 'a number' },
      { name: 'Number 2', bigText: '2', kind: 'a number' },
      { name: 'Number 3', bigText: '3', kind: 'a number' },
      { name: 'Letter A', bigText: 'A', kind: 'a letter' },
    ],
    oddIndex: 3,
    explanation: 'Super! A is a letter. 1, 2 and 3 are numbers!',
  },
  {
    hint: 'One of these is not a vehicle!',
    items: [
      { name: 'Car', emoji: '🚗', kind: 'a vehicle' },
      { name: 'Bus', emoji: '🚌', kind: 'a vehicle' },
      { name: 'Truck', emoji: '🚚', kind: 'a vehicle' },
      { name: 'Strawberry', emoji: '🍓', kind: 'a fruit' },
    ],
    oddIndex: 3,
    explanation: 'Wow! A strawberry is something you eat. Cars, buses and trucks drive!',
  },
  {
    hint: 'Three of these are birds. Hold on… one is different!',
    items: [
      { name: 'Duck', emoji: '🦆', kind: 'a bird' },
      { name: 'Owl', emoji: '🦉', kind: 'a bird' },
      { name: 'Parrot', emoji: '🦜', kind: 'a bird' },
      { name: 'Fish', emoji: '🐟', kind: 'a water animal' },
    ],
    oddIndex: 3,
    explanation: 'Amazing! A fish swims in water. Ducks, owls and parrots are birds!',
  },
];

export type Level6OddOneOutProps = {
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
    withSpring(1.14, { damping: 4, stiffness: 300 }),
    withSpring(1, { damping: 8 }),
  );
}

function wiggleRotate(rotate: SharedValue<number>): void {
  'worklet';
  rotate.value = withSequence(
    withTiming(-12, { duration: 90 }),
    withTiming(12, { duration: 90 }),
    withTiming(-5, { duration: 90 }),
    withTiming(0, { duration: 90 }),
  );
}

function ringPulse(pulse: SharedValue<number>): void {
  'worklet';
  pulse.value = withDelay(
    150,
    withSequence(
      withTiming(0, { duration: 1 }),
      withSpring(1.25, { damping: 5, stiffness: 220 }),
      withTiming(1, { duration: 200 }),
    ),
  );
}

function ringSpin(spin: SharedValue<number>): void {
  'worklet';
  spin.value = withRepeat(withTiming(360, { duration: 1500 }), -1, false);
}

/* -------------------------------------------------------------------------- */
/*                              Sub-components                                */
/* -------------------------------------------------------------------------- */

/** A colourful spinning ring that celebrates the winning card. */
function VictoryRing() {
  const spin = useSharedValue(0);
  const pulse = useSharedValue(0);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value === 0 ? 0.4 : pulse.value }],
  }));

  useEffect(() => {
    ringSpin(spin);
    ringPulse(pulse);
    return () => {
      cancelAnimation(spin);
      cancelAnimation(pulse);
    };
  }, [pulse, spin]);

  return (
    <Animated.View pointerEvents="none" style={[styles.ringWrap, pulseStyle]}>
      <View style={styles.ringBase} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, spinStyle]}>
        <View style={styles.ringArcA} />
        <View style={styles.ringArcB} />
      </Animated.View>
    </Animated.View>
  );
}

/** One cute cartoon card in the grid. */
function OddCard({
  item,
  isWinner,
  isWrong,
  disabled,
  onPress,
}: {
  item: OddItem;
  isWinner: boolean;
  isWrong: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  useEffect(() => {
    if (isWrong) {
      wiggleRotate(rotate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- wobble exactly when marked wrong
  }, [isWrong]);

  return (
    <Animated.View style={[styles.cardWrap, animatedStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Card: ${item.name}`}
        disabled={disabled}
        onPress={() => {
          popBounce(scale);
          onPress();
        }}
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressed,
          isWinner && styles.cardWinner,
        ]}>
        {isWinner ? <VictoryRing /> : null}
        <Text style={styles.cardEmoji} numberOfLines={1}>
          {item.emoji ?? item.bigText ?? '❓'}
        </Text>
        <Text style={styles.cardName} numberOfLines={2}>
          {item.name}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Main component                                */
/* -------------------------------------------------------------------------- */

export default function Level6OddOneOut({
  onComplete,
  onExit,
}: Level6OddOneOutProps) {
  const insets = useSafeAreaInsets();
  const schedule = useGameTimers();

  const totalRounds = ROUNDS.length;
  const [roundIndex, setRoundIndex] = useState(0);
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [correctCount, setCorrectCount] = useState(0);
  const [score, setScore] = useState(0);
  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [finished, setFinished] = useState(false);

  const round = ROUNDS[roundIndex];

  // Shuffle the display order each round so the odd one lands anywhere.
  const displayOrder = useMemo(
    () =>
      round
        ? shuffle(round.items.map((item, index) => ({ item, index })))
        : [],
    [round],
  );

  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  // Show Round 2 welcome when player enters the 2nd round
  useEffect(() => {
    if (roundIndex === 1) {
      setShowRound2Welcome(true);
    }
  }, [roundIndex]);

  const handleStartRound2FromModal = useCallback(() => {
    setShowRound2Welcome(false);
    playSound('pop');
    const current = ROUNDS[1];
    if (current) {
      const line = `${current.hint} Which one does not belong?`;
      schedule(() => void speak(line, { interrupt: true }), 300);
    }
  }, [schedule]);

  // Round intro voice-over.
  useEffect(() => {
    const current = ROUNDS[roundIndex];
    if (!current || (roundIndex === 1 && showRound2Welcome)) {
      return;
    }
    playSound('whoosh');
    const line = `${current.hint} Which one does not belong?`;
    if (roundIndex === 0) {
      schedule(() => void speak(line, { interrupt: true }), 500);
    } else {
      schedule(() => void speak(line, { interrupt: true }), 150);
    }
  }, [roundIndex, showRound2Welcome, schedule]);

  /** Finish the level: celebrate, then hand the result to the parent. */
  const handleFinish = useCallback(
    (finalScore: number) => {
      setFinished(true);
      playSound('unlock');
      playCelebration();
      void speak('Hooray! You found every sneaky one! You are an Odd One Out expert!', {
        interrupt: true,
      });
      schedule(() => onComplete(starsForScore(finalScore), clampScore(finalScore)), 1400);
    },
    [onComplete, schedule],
  );

  const handleCardPress = useCallback(
    (itemIndex: number) => {
      if (!round || feedback !== 'none' || finished) {
        return;
      }
      const item = round.items[itemIndex];
      if (!item) {
        return;
      }

      if (itemIndex === round.oddIndex) {
        const nextCorrect = correctCount + 1;
        const nextScore = Math.round((nextCorrect / totalRounds) * 100);
        setWinnerIndex(itemIndex);
        setFeedback('correct');
        setAttempt((prev) => prev + 1);
        setCorrectCount(nextCorrect);
        setScore(clampScore(nextScore));
        playSound('celebrate');

        let advanced = false;
        const advanceRound = () => {
          if (advanced) return;
          advanced = true;
          if (roundIndex + 1 >= totalRounds) {
            handleFinish(nextScore);
            return;
          }
          setFeedback('none');
          setWinnerIndex(null);
          setRoundIndex((prev) => prev + 1);
        };

        void speak(`Woohoo! ${round.explanation}`, {
          interrupt: true,
          pitch: 1.15,
          onDone: () => {
            setTimeout(advanceRound, 600);
          },
        });
        schedule(advanceRound, 4500);
      } else {
        setWrongIndex(itemIndex);
        setFeedback('wrong');
        playAnswerFeedback(false);
        void speak(`Hmm, ${item.name} is ${item.kind}. Try again!`, { interrupt: true });
        schedule(() => {
          setFeedback('none');
          setWrongIndex(null);
        }, 1600);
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
      totalRounds,
    ],
  );

  if (!round) {
    return null;
  }

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 12 },
      ]}>
      <LevelHud
        title="Level 6: Odd One Out"
        emoji="🧩"
        round={roundIndex}
        totalRounds={totalRounds}
        score={score}
        onExit={onExit}
        accent="#F4511E"
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Animated.View key={`prompt-${roundIndex}`} entering={FadeInDown}>
          <View style={styles.promptCard}>
            <Text style={styles.promptBig}>🤔 Which one does not belong?</Text>
            <Text style={styles.promptHint}>🔊 {round.hint}</Text>
          </View>
        </Animated.View>

        <Animated.View
          key={`round-${roundIndex}`}
          entering={FadeInDown}
          style={styles.grid}>
          {displayOrder.map(({ item, index }) => (
            <View key={`${roundIndex}-${item.name}-${index}`} style={styles.cell}>
              <OddCard
                item={item}
                isWinner={winnerIndex === index}
                isWrong={wrongIndex === index}
                disabled={feedback !== 'none' || finished}
                onPress={() => handleCardPress(index)}
              />
              {winnerIndex === index ? (
                <GrandCelebrationConfetti burstKey={`${roundIndex}-${attempt}`} count={40} />
              ) : null}
            </View>
          ))}
        </Animated.View>

        {feedback === 'wrong' ? (
          <Text style={styles.wrongHint}>Look again! One is different 💡</Text>
        ) : null}
      </ScrollView>

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={totalRounds}
        levelTitle="Level 6: Circle the Odd One Out"
        roundTitle="Odd One Out: Round 2!"
        roundSubtitle="Find which item doesn't belong with the others!"
        instructions={[
          {
            icon: '👂',
            title: 'Listen to the Clue',
            desc: 'Hear the hint describing what makes the group special.',
          },
          {
            icon: '🔍',
            title: 'Spot the Difference',
            desc: 'Find the one card that is different from the rest.',
          },
          {
            icon: '🎉',
            title: 'Tap & Celebrate!',
            desc: 'Tap the odd item to pop grand confetti and earn gold stars!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Spot the Odd One Out! Look closely at each card and choose the one that does not belong. Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#F4511E"
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Helpers (order shuffle)                  */
/* -------------------------------------------------------------------------- */

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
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
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: 'center',
    marginVertical: 10,
    width: '100%',
    maxWidth: 460,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 6,
  },
  promptBig: {
    fontSize: 20,
    fontWeight: '900',
    color: '#78350F',
    textAlign: 'center',
  },
  promptHint: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#92400E',
    marginTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    width: '100%',
    maxWidth: 420,
    marginVertical: 10,
  },
  cell: {
    width: '46%',
  },
  cardWrap: {
    width: '100%',
  },
  card: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#FFE0B2',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.13,
    shadowRadius: 9,
    elevation: 6,
  },
  cardWinner: {
    borderColor: '#FFD54F',
  },
  cardEmoji: {
    fontSize: 62,
  },
  cardName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#546E7A',
    textAlign: 'center',
  },
  ringWrap: {
    position: 'absolute',
    left: -8,
    right: -8,
    top: -8,
    bottom: -8,
  },
  ringBase: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 34,
    borderWidth: 5,
    borderColor: 'rgba(255, 235, 59, 0.75)',
  },
  ringArcA: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 34,
    borderWidth: 6,
    borderColor: 'transparent',
    borderTopColor: '#F06292',
    borderRightColor: '#F06292',
  },
  ringArcB: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 34,
    borderWidth: 6,
    borderColor: 'transparent',
    borderBottomColor: '#4FC3F7',
    borderLeftColor: '#4FC3F7',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  wrongHint: {
    fontSize: 18,
    fontWeight: '800',
    color: '#BF360C',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
    marginTop: 10,
    textAlign: 'center',
  },
});
