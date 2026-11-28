/**
 * Level 5 — Number Adventure: Learn & Pick (Numbers 1 to 100)
 *
 * Two-Round Structure:
 * - Round 1: Learn Numbers with counting aids, word pronunciation, group description,
 *   and range selectors (1-10, 11-20, Tens to 100).
 * - Round 2: Identify and pick the correct numbers among floating bubbles with audio prompts,
 *   pop physics, star bursts, and scoring.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NUMBERS } from '@/data/learningData';
import type { NumberEntry, StarCount } from '@/types/game';
import { playSound, speak, speakNumber, stopSpeaking } from '@/utils/audio';

import {
  BigButton,
  Burst,
  GrandCelebrationConfetti,
  LevelHud,
  candyColor,
  starsForScore,
  useGameTimers,
} from './gameUi';
import RoundWelcomeModal from '@/components/RoundWelcomeModal';

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

export type Level5NumberAdventureProps = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type RangeTier = '1-10' | '11-20' | 'tens-100';

type NumberBubbleSpec = {
  id: string;
  value: number;
};

type NumberQuizQuestion = {
  target: number;
  bubbles: NumberBubbleSpec[];
};

const QUIZ_TARGETS = [3, 7, 10, 15, 20] as const;
const BUBBLES_PER_QUESTION = 6;

function getNumbersForTier(tier: RangeTier): NumberEntry[] {
  if (tier === '1-10') return NUMBERS.slice(0, 10);
  if (tier === '11-20') return NUMBERS.slice(10, 20);
  return NUMBERS.filter((n) => n.value % 10 === 0);
}

function buildQuizQuestions(): NumberQuizQuestion[] {
  return QUIZ_TARGETS.map((target, qIdx) => {
    const distractors: number[] = [];
    const used = new Set<number>([target]);

    for (let step = 1; distractors.length < BUBBLES_PER_QUESTION - 1 && step < 30; step += 1) {
      const offset = (step % 2 === 0 ? 1 : -1) * Math.ceil(step / 2);
      const val = target + offset;
      if (val >= 1 && val <= 30 && !used.has(val)) {
        used.add(val);
        distractors.push(val);
      }
    }

    while (distractors.length < BUBBLES_PER_QUESTION - 1) {
      const fallback = Math.floor(Math.random() * 20) + 1;
      if (!used.has(fallback)) {
        used.add(fallback);
        distractors.push(fallback);
      }
    }

    const bubbles: NumberBubbleSpec[] = distractors.map((val) => ({
      id: `d-${qIdx}-${val}`,
      value: val,
    }));

    const insertAt = qIdx % (bubbles.length + 1);
    bubbles.splice(insertAt, 0, {
      id: `t-${qIdx}-${target}`,
      value: target,
    });

    return { target, bubbles };
  });
}

/* -------------------------------------------------------------------------- */
/*                                 Animations                                 */
/* -------------------------------------------------------------------------- */

function startFloating(bob: SharedValue<number>, sway: SharedValue<number>, phase: number): void {
  const duration = 1300 + (phase % 4) * 230;
  bob.value = withRepeat(
    withSequence(
      withTiming(-9, { duration, easing: Easing.inOut(Easing.quad) }),
      withTiming(4, { duration, easing: Easing.inOut(Easing.quad) }),
    ),
    -1,
    true,
  );
  sway.value = withDelay(
    120 + (phase % 3) * 160,
    withRepeat(
      withSequence(
        withTiming(5, { duration: duration + 320, easing: Easing.inOut(Easing.quad) }),
        withTiming(-5, { duration: duration + 320, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    ),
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
    withTiming(-10, { duration: 55 }),
    withTiming(9, { duration: 55 }),
    withTiming(-7, { duration: 55 }),
    withTiming(6, { duration: 55 }),
    withTiming(0, { duration: 55 }),
  );
}

function startPopBubble(value: SharedValue<number>): void {
  value.value = withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) });
}

/* -------------------------------------------------------------------------- */
/*                               Main Component                               */
/* -------------------------------------------------------------------------- */

export default function Level5NumberAdventure({ onComplete, onExit }: Level5NumberAdventureProps) {
  const insets = useSafeAreaInsets();
  const schedule = useGameTimers();

  // Active round: 1 = Learn Numbers, 2 = Identify & Pick
  const [activeRound, setActiveRound] = useState<1 | 2>(1);
  const [tier, setTier] = useState<RangeTier>('1-10');

  // Round 1 (Learn) State
  const tierNumbers = useMemo(() => getNumbersForTier(tier), [tier]);
  const [learnIndex, setLearnIndex] = useState(0);

  // Round 2 (Pick) State
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  const finishedRef = useRef(false);

  const currentLearnNumber = tierNumbers[learnIndex] ?? tierNumbers[0] ?? NUMBERS[0];
  const quizQuestions = useMemo(() => buildQuizQuestions(), []);
  const currentQuiz = quizQuestions[qIndex];

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  const isFirstMountRef = useRef(true);

  // When current learn number changes, speak it
  useEffect(() => {
    if (activeRound === 1 && currentLearnNumber) {
      if (isFirstMountRef.current) {
        isFirstMountRef.current = false;
        const timer = setTimeout(() => {
          void speakNumber(currentLearnNumber.value);
        }, 500);
        return () => clearTimeout(timer);
      } else {
        void speakNumber(currentLearnNumber.value);
      }
    }
  }, [activeRound, currentLearnNumber]);

  // Voice prompt when quiz question begins
  useEffect(() => {
    if (activeRound === 2 && currentQuiz && !showRound2Welcome) {
      void speak(`Can you find the number ${currentQuiz.target}?`, { pitch: 1.1, rate: 0.96 });
    }
  }, [activeRound, currentQuiz, showRound2Welcome]);

  const handleNextLearnNumber = () => {
    void playSound('tap');
    setLearnIndex((prev) => (prev + 1) % tierNumbers.length);
  };

  const handlePrevLearnNumber = () => {
    void playSound('tap');
    setLearnIndex((prev) => (prev - 1 + tierNumbers.length) % tierNumbers.length);
  };

  const handleStartQuiz = () => {
    void playSound('celebrate');
    setActiveRound(2);
    setShowRound2Welcome(true);
    setQIndex(0);
    setScore(50); // reward for exploring Round 1
  };

  const handleStartRound2FromModal = () => {
    setShowRound2Welcome(false);
    void playSound('pop');
    if (quizQuestions[0]) {
      setTimeout(() => {
        void speak(`Can you find the number ${quizQuestions[0].target}?`, { pitch: 1.1, rate: 0.96 });
      }, 300);
    }
  };

  const finishLevel = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const stars = starsForScore(finalScore);
      setFeedback('Level complete! 🏆');
      schedule(() => onComplete(stars, finalScore), 900);
    },
    [onComplete, schedule],
  );

  const handleBubblePress = useCallback(
    (bubble: NumberBubbleSpec) => {
      if (locked || !currentQuiz) return;

      const isCorrect = bubble.value === currentQuiz.target;

      if (isCorrect) {
        setLocked(true);
        setPoppedId(bubble.id);
        setBurstKey((k) => k + 1);
        void playSound('celebrate');

        const points = Math.max(10, 20 - wrongCount * 2);
        const nextScore = Math.min(100, score + points);
        setScore(nextScore);

        setFeedback(`🎉 Woohoo! That's number ${currentQuiz.target}! ⭐`);

        let numAdvanced = false;
        const advanceNum = () => {
          if (numAdvanced) return;
          numAdvanced = true;
          setPoppedId(null);
          setFeedback(null);
          setWrongCount(0);
          setLocked(false);

          if (qIndex + 1 >= quizQuestions.length) {
            finishLevel(nextScore);
          } else {
            setQIndex((prev) => prev + 1);
          }
        };

        void speak(`Woohoo! Great job! That is number ${currentQuiz.target}!`, {
          interrupt: true,
          pitch: 1.15,
          onDone: () => {
            setTimeout(advanceNum, 500);
          },
        });

        schedule(advanceNum, 2600);
        return;
      }

      // Wrong bubble tap
      setWrongCount((w) => w + 1);
      setShakeId(bubble.id);
      void playSound('tap');

      void speak(`That is number ${bubble.value}! Can you find number ${currentQuiz.target}?`);
      schedule(() => setShakeId(null), 300);
    },
    [currentQuiz, finishLevel, locked, qIndex, quizQuestions.length, schedule, score, wrongCount],
  );

  /* -------------------------------------------------------------------------- */
  /*                            Render: Round 1 (Learn)                         */
  /* -------------------------------------------------------------------------- */
  const renderRound1 = () => (
    <View style={styles.roundContent}>
      {/* Tier Selector */}
      <View style={styles.tierRow}>
        <Pressable
          onPress={() => {
            setTier('1-10');
            setLearnIndex(0);
          }}
          style={[styles.tierPill, tier === '1-10' && styles.tierPillActive]}
        >
          <Text style={[styles.tierPillText, tier === '1-10' && styles.tierPillTextActive]}>
            Numbers 1–10
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setTier('11-20');
            setLearnIndex(0);
          }}
          style={[styles.tierPill, tier === '11-20' && styles.tierPillActive]}
        >
          <Text style={[styles.tierPillText, tier === '11-20' && styles.tierPillTextActive]}>
            Numbers 11–20
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setTier('tens-100');
            setLearnIndex(0);
          }}
          style={[styles.tierPill, tier === 'tens-100' && styles.tierPillActive]}
        >
          <Text style={[styles.tierPillText, tier === 'tens-100' && styles.tierPillTextActive]}>
            Tens to 100
          </Text>
        </Pressable>
      </View>

      {/* Main Number Card */}
      <View style={styles.learnCard}>
        <View style={styles.numberGlyphWrap}>
          <Text style={styles.numberGlyph}>{currentLearnNumber.value}</Text>
        </View>

        <Text style={styles.numberWordText}>{currentLearnNumber.word.toUpperCase()}</Text>

        {/* Visual Counting Aid */}
        <View style={styles.countingAidBox}>
          <Text style={styles.countingEmojis}>{currentLearnNumber.countingEmoji}</Text>
        </View>

        <Text style={styles.groupDescText}>{currentLearnNumber.groupDescription}</Text>

        <Pressable
          style={({ pressed }) => [styles.speakButton, pressed && styles.pressed]}
          onPress={() => void speakNumber(currentLearnNumber.value)}
        >
          <Text style={styles.speakButtonIcon}>🔊</Text>
          <Text style={styles.speakButtonText}>Hear Number Sound</Text>
        </Pressable>

        {/* Prev / Next controls */}
        <View style={styles.navRow}>
          <Pressable
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
            onPress={handlePrevLearnNumber}
          >
            <Text style={styles.navBtnText}>◀ Prev</Text>
          </Pressable>
          <Text style={styles.stepCounterText}>
            {learnIndex + 1} of {tierNumbers.length}
          </Text>
          <Pressable
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
            onPress={handleNextLearnNumber}
          >
            <Text style={styles.navBtnText}>Next ▶</Text>
          </Pressable>
        </View>
      </View>

      {/* Mini Number Rail */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.numberRail}
      >
        {tierNumbers.map((entry, idx) => {
          const isSelected = idx === learnIndex;
          return (
            <Pressable
              key={entry.value}
              onPress={() => {
                void playSound('pop');
                setLearnIndex(idx);
              }}
              style={[
                styles.railChip,
                { backgroundColor: candyColor(idx + 1) },
                isSelected && styles.railChipSelected,
              ]}
            >
              <Text style={styles.railChipText}>{entry.value}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Start Round 2 Button */}
      <View style={styles.bottomAction}>
        <BigButton
          title="🎮 Ready to Play! Start Round 2 ➡️"
          subtitle="Pick & pop the matching numbers!"
          color="#FF9800"
          onPress={handleStartQuiz}
        />
      </View>
    </View>
  );

  /* -------------------------------------------------------------------------- */
  /*                            Render: Round 2 (Pick)                          */
  /* -------------------------------------------------------------------------- */
  const renderRound2 = () => {
    if (!currentQuiz) return null;

    return (
      <View style={styles.roundContent}>
        <View style={styles.promptRow}>
          <View style={styles.speechBubble}>
            <Text style={styles.promptLabel}>Find the bubble with number:</Text>
            <Text style={styles.promptSmall}>Tap it to pop!</Text>
          </View>
          <View style={styles.targetCard}>
            <Text style={styles.targetNumberText}>{currentQuiz.target}</Text>
          </View>
        </View>

        {/* Bubble Grid */}
        <View key={`grid-${qIndex}`} style={styles.bubbleGrid}>
          {currentQuiz.bubbles.map((bubble, index) => (
            <NumberBubble
              key={bubble.id}
              bubble={bubble}
              color={candyColor(index + qIndex)}
              phase={index + qIndex}
              disabled={locked}
              popped={poppedId === bubble.id}
              burstKey={poppedId === bubble.id ? burstKey : 0}
              shake={shakeId === bubble.id}
              onPress={() => handleBubblePress(bubble)}
            />
          ))}
        </View>

        {feedback ? (
          <Animated.View key={feedback} entering={FadeInDown} style={styles.feedbackChip}>
            <Text style={styles.feedbackText}>{feedback}</Text>
          </Animated.View>
        ) : null}

        <GrandCelebrationConfetti burstKey={burstKey} count={40} />
      </View>
    );
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 10 },
      ]}
    >
      <LevelHud
        title={activeRound === 1 ? 'Level 5: Learn Numbers' : 'Level 5: Pick Numbers'}
        emoji="🔢"
        round={activeRound - 1}
        totalRounds={2}
        score={score}
        onExit={onExit}
        accent="#FF9800"
      />

      {activeRound === 1 ? renderRound1() : renderRound2()}

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={2}
        levelTitle="Level 5: Number Adventure"
        roundTitle="Pop the Matching Numbers!"
        roundSubtitle="Listen to the number and pop the matching floating bubble!"
        instructions={[
          {
            icon: '👂',
            title: 'Listen to the Number',
            desc: 'Hear the target number pronounced aloud.',
          },
          {
            icon: '🔍',
            title: 'Find the Number Bubble',
            desc: 'Look at the floating numbered bubbles.',
          },
          {
            icon: '🎉',
            title: 'Pop & Score Stars!',
            desc: 'Tap the correct bubble to pop it and trigger flying confetti!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Number Bubble Hunt! Listen to the number, find the matching floating bubble, and pop it to score points! Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#FF9800"
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Number Bubble                                */
/* -------------------------------------------------------------------------- */

type NumberBubbleProps = {
  bubble: NumberBubbleSpec;
  color: string;
  phase: number;
  disabled: boolean;
  popped: boolean;
  burstKey: number;
  shake: boolean;
  onPress: () => void;
};

function NumberBubble({
  bubble,
  color,
  phase,
  disabled,
  popped,
  burstKey,
  shake,
  onPress,
}: NumberBubbleProps) {
  const bob = useSharedValue(0);
  const sway = useSharedValue(0);
  const wiggle = useSharedValue(0);
  const pop = useSharedValue(0);

  useEffect(() => {
    startFloating(bob, sway, phase);
    return () => stopFloating(bob, sway);
  }, [bob, phase, sway]);

  useEffect(() => {
    if (popped) {
      startPopBubble(pop);
    }
  }, [popped, pop]);

  useEffect(() => {
    if (shake) {
      startWiggle(wiggle);
    }
  }, [shake, wiggle]);

  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: popped ? 1 - pop.value : 1,
    transform: [
      { translateY: bob.value },
      { translateX: sway.value + wiggle.value },
      { scale: popped ? 1 + pop.value * 0.55 : 1 },
    ],
  }));

  return (
    <View style={styles.bubbleSlot}>
      <Animated.View style={[styles.bubbleFill, bubbleStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Number ${bubble.value}`}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => [
            styles.bubble,
            { backgroundColor: color },
            pressed && !disabled ? styles.bubblePressed : null,
          ]}
        >
          <View style={styles.bubbleShine} />
          <Text style={styles.bubbleNumber}>{bubble.value}</Text>
        </Pressable>
      </Animated.View>
      {popped ? <Burst burstKey={burstKey} count={11} /> : null}
    </View>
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
  pressed: {
    opacity: 0.8,
  },
  roundContent: {
    flex: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
  },

  // Tier row
  tierRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    marginBottom: 10,
  },
  tierPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
  },
  tierPillActive: {
    backgroundColor: '#00E676',
    borderColor: '#B9F6CA',
    borderBottomColor: '#00A344',
  },
  tierPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#78350F',
  },
  tierPillTextActive: {
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },

  // Main Learning Card
  learnCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 24,
    padding: 16,
    alignItems: 'center',
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  numberGlyphWrap: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#FFE0B2',
  },
  numberGlyph: {
    fontSize: 52,
    lineHeight: 60,
    fontWeight: '900',
    color: '#E65100',
    textAlign: 'center',
  },
  numberWordText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#33244F',
    marginTop: 8,
    letterSpacing: 1,
  },
  countingAidBox: {
    backgroundColor: '#FFFDE7',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#FFF59D',
  },
  countingEmojis: {
    fontSize: 22,
    textAlign: 'center',
  },
  groupDescText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: '#7A6B96',
    textAlign: 'center',
    marginTop: 6,
  },
  speakButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF3E0',
    borderColor: '#FFB74D',
    borderWidth: 2,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 12,
  },
  speakButtonIcon: {
    fontSize: 18,
  },
  speakButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#E65100',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 14,
  },
  navBtn: {
    backgroundColor: '#FF9800',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  navBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
  },
  stepCounterText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#7A6B96',
  },

  // Rail
  numberRail: {
    paddingVertical: 12,
    gap: 8,
  },
  railChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  railChipSelected: {
    borderColor: '#33244F',
    borderWidth: 3,
    transform: [{ scale: 1.15 }],
  },
  railChipText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  bottomAction: {
    width: '100%',
    maxWidth: 380,
    marginTop: 6,
    marginBottom: 8,
  },

  // Round 2 styles
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 380,
    marginBottom: 12,
    marginTop: 8,
  },
  speechBubble: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 10,
    borderWidth: 2,
    borderColor: '#FFCC80',
    marginRight: 10,
  },
  promptLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#33244F',
  },
  promptSmall: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7A6B96',
  },
  targetCard: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FF9800',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#FF9800',
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  targetNumberText: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  bubbleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    width: '100%',
    maxWidth: 380,
  },
  bubbleSlot: {
    width: '33%',
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleFill: {
    width: 82,
    height: 82,
  },
  bubble: {
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  bubblePressed: {
    transform: [{ scale: 0.94 }],
  },
  bubbleShine: {
    position: 'absolute',
    top: 7,
    left: 12,
    width: 14,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    transform: [{ rotate: '-35deg' }],
  },
  bubbleNumber: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  feedbackChip: {
    position: 'absolute',
    bottom: 24,
    backgroundColor: '#33244F',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  feedbackText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFD700',
    textAlign: 'center',
  },
});
