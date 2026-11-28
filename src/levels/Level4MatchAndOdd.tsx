/**
 * Level 4 — Matching and Odd One Out
 *
 * Divided into two rounds:
 * - Round 1: Match It
 *   - Category matching: match items belonging to the same category (animals with animals,
 *     fruits with fruits, birds with birds, vegetables with vegetables, flowers with flowers).
 *   - Alphabet-to-word matching: match letter 'A' with 'Apple', 'B' with 'Ball',
 *     'C' with 'Cat', 'D' with 'Duck', etc.
 * - Round 2: Odd One Out
 *   - Both alphabet-based and word-based challenges.
 *   - Identify the odd item from groups of letters (A-Z) and words (animals, birds,
 *     fruits, vegetables, flowers, etc.) with animated cards and spoken explanations.
 */

import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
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

export type Level4Props = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type RoundNumber = 1 | 2;

/* -------------------------------------------------------------------------- */
/*                                ROUND 1 DATA                                */
/* -------------------------------------------------------------------------- */

type MatchCard = {
  id: string;
  label: string;
  emoji: string;
  category: string;
  matchId: string;
  color: string;
};

type MatchStage = {
  title: string;
  type: 'category' | 'alphabet';
  leftItems: MatchCard[];
  rightItems: MatchCard[];
};

const ROUND1_STAGES: MatchStage[] = [
  {
    title: 'Category Matching: Match items of the same category!',
    type: 'category',
    leftItems: [
      { id: 'l1', label: 'Lion', emoji: '🦁', category: 'animals', matchId: 'm-anim', color: '#FF9800' },
      { id: 'l2', label: 'Apple', emoji: '🍎', category: 'fruits', matchId: 'm-fruit', color: '#E91E63' },
      { id: 'l3', label: 'Parrot', emoji: '🦜', category: 'birds', matchId: 'm-bird', color: '#03A9F4' },
      { id: 'l4', label: 'Carrot', emoji: '🥕', category: 'vegetables', matchId: 'm-veg', color: '#4CAF50' },
    ],
    rightItems: [
      { id: 'r2', label: 'Banana', emoji: '🍌', category: 'fruits', matchId: 'm-fruit', color: '#E91E63' },
      { id: 'r1', label: 'Elephant', emoji: '🐘', category: 'animals', matchId: 'm-anim', color: '#FF9800' },
      { id: 'r4', label: 'Broccoli', emoji: '🥦', category: 'vegetables', matchId: 'm-veg', color: '#4CAF50' },
      { id: 'r3', label: 'Duck', emoji: '🦆', category: 'birds', matchId: 'm-bird', color: '#03A9F4' },
    ],
  },
  {
    title: 'Alphabet to Word Matching: Match letter with its word!',
    type: 'alphabet',
    leftItems: [
      { id: 'la', label: 'Letter A', emoji: '🅰️', category: 'alpha', matchId: 'm-a', color: '#E53935' },
      { id: 'lb', label: 'Letter B', emoji: '🅱️', category: 'alpha', matchId: 'm-b', color: '#1E88E5' },
      { id: 'lc', label: 'Letter C', emoji: '🅲', category: 'alpha', matchId: 'm-c', color: '#43A047' },
      { id: 'ld', label: 'Letter D', emoji: '🅳', category: 'alpha', matchId: 'm-d', color: '#FB8C00' },
    ],
    rightItems: [
      { id: 'rc', label: 'Cat', emoji: '🐱', category: 'word', matchId: 'm-c', color: '#43A047' },
      { id: 'ra', label: 'Apple', emoji: '🍎', category: 'word', matchId: 'm-a', color: '#E53935' },
      { id: 'rd', label: 'Dog', emoji: '🐶', category: 'word', matchId: 'm-d', color: '#FB8C00' },
      { id: 'rb', label: 'Ball', emoji: '⚽', category: 'word', matchId: 'm-b', color: '#1E88E5' },
    ],
  },
  {
    title: 'Round 1 Final: More Category & Letter Pairs!',
    type: 'category',
    leftItems: [
      { id: 'fl1', label: 'Rose', emoji: '🌹', category: 'flowers', matchId: 'm-flower', color: '#EC407A' },
      { id: 'fl2', label: 'Letter E', emoji: '🅴', category: 'alpha', matchId: 'm-e', color: '#8E24AA' },
      { id: 'fl3', label: 'Owl', emoji: '🦉', category: 'birds', matchId: 'm-bird2', color: '#00897B' },
      { id: 'fl4', label: 'Letter M', emoji: '🅼', category: 'alpha', matchId: 'm-m', color: '#3949AB' },
    ],
    rightItems: [
      { id: 'fr2', label: 'Elephant', emoji: '🐘', category: 'word', matchId: 'm-e', color: '#8E24AA' },
      { id: 'fr1', label: 'Sunflower', emoji: '🌻', category: 'flowers', matchId: 'm-flower', color: '#EC407A' },
      { id: 'fr4', label: 'Monkey', emoji: '🐵', category: 'word', matchId: 'm-m', color: '#3949AB' },
      { id: 'fr3', label: 'Peacock', emoji: '🦚', category: 'birds', matchId: 'm-bird2', color: '#00897B' },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/*                                ROUND 2 DATA                                */
/* -------------------------------------------------------------------------- */

type OddPuzzle = {
  type: 'alphabet' | 'word';
  instruction: string;
  items: {
    name: string;
    display: string;
    isOdd: boolean;
    reason: string;
  }[];
  spokenExplanation: string;
};

const ROUND2_PUZZLES: OddPuzzle[] = [
  {
    type: 'word',
    instruction: 'Find the odd one out among the fruits!',
    items: [
      { name: 'Apple', display: '🍎', isOdd: false, reason: 'Apple is a fruit' },
      { name: 'Banana', display: '🍌', isOdd: false, reason: 'Banana is a fruit' },
      { name: 'Tiger', display: '🐯', isOdd: true, reason: 'A tiger is a wild animal, not a fruit!' },
      { name: 'Mango', display: '🥭', isOdd: false, reason: 'Mango is a fruit' },
    ],
    spokenExplanation: 'Great job! Tiger is a wild animal, not a fruit!',
  },
  {
    type: 'alphabet',
    instruction: 'Spot the odd one out among the letters!',
    items: [
      { name: 'Letter A', display: '🅰️', isOdd: false, reason: 'A is an alphabet letter' },
      { name: 'Letter B', display: '🅱️', isOdd: false, reason: 'B is an alphabet letter' },
      { name: 'Number 3', display: '3️⃣', isOdd: true, reason: '3 is a number, not an alphabet letter!' },
      { name: 'Letter D', display: '🅳', isOdd: false, reason: 'D is an alphabet letter' },
    ],
    spokenExplanation: 'Awesome! Three is a number, not an alphabet letter!',
  },
  {
    type: 'word',
    instruction: 'Which one is NOT a bird?',
    items: [
      { name: 'Parrot', display: '🦜', isOdd: false, reason: 'Parrot is a bird' },
      { name: 'Duck', display: '🦆', isOdd: false, reason: 'Duck is a bird' },
      { name: 'Owl', display: '🦉', isOdd: false, reason: 'Owl is a bird' },
      { name: 'Fish', display: '🐠', isOdd: true, reason: 'Fish swims in water, it is not a bird!' },
    ],
    spokenExplanation: 'Super! A fish lives in water, not a bird!',
  },
  {
    type: 'alphabet',
    instruction: 'Find the odd one out among the letters!',
    items: [
      { name: 'Letter C', display: '🅲', isOdd: false, reason: 'C is a letter' },
      { name: 'Pizza', display: '🍕', isOdd: true, reason: 'Pizza is delicious food, not a letter!' },
      { name: 'Letter E', display: '🅴', isOdd: false, reason: 'E is a letter' },
      { name: 'Letter F', display: '🅵', isOdd: false, reason: 'F is a letter' },
    ],
    spokenExplanation: 'Well done! Pizza is food, not a letter!',
  },
  {
    type: 'word',
    instruction: 'Which one is NOT a vegetable?',
    items: [
      { name: 'Carrot', display: '🥕', isOdd: false, reason: 'Carrot is a vegetable' },
      { name: 'Broccoli', display: '🥦', isOdd: false, reason: 'Broccoli is a vegetable' },
      { name: 'Potato', display: '🥔', isOdd: false, reason: 'Potato is a vegetable' },
      { name: 'Rose', display: '🌹', isOdd: true, reason: 'Rose is a fragrant flower, not a vegetable!' },
    ],
    spokenExplanation: 'Brilliant! A rose is a beautiful flower, not a vegetable!',
  },
  {
    type: 'alphabet',
    instruction: 'Which one does NOT belong with letters?',
    items: [
      { name: 'Letter M', display: '🅼', isOdd: false, reason: 'M is a letter' },
      { name: 'Letter N', display: '🅽', isOdd: false, reason: 'N is a letter' },
      { name: 'Number 7', display: '7️⃣', isOdd: true, reason: '7 is a number, not a letter!' },
      { name: 'Letter P', display: '🅿️', isOdd: false, reason: 'P is a letter' },
    ],
    spokenExplanation: 'Terrific! Seven is a number, not a letter!',
  },
];

export default function Level4MatchAndOdd({ onComplete, onExit }: Level4Props) {
  const insets = useSafeAreaInsets();
  const setGameTimeout = useGameTimers();

  // Active round: 1 = Match It, 2 = Odd One Out
  const [activeRound, setActiveRound] = useState<RoundNumber>(1);
  const [score, setScore] = useState(0);
  const [burstActive, setBurstActive] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  /* ---------------------- ROUND 1 STATE ---------------------- */
  const [stageIdx, setStageIdx] = useState(0);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());

  /* ---------------------- ROUND 2 STATE ---------------------- */
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [round2Feedback, setRound2Feedback] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const currentStage = ROUND1_STAGES[stageIdx];
  const currentPuzzle = ROUND2_PUZZLES[puzzleIdx];

  const isFirstMountRef = useRef(true);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  // Speak Round 1 instructions
  useEffect(() => {
    if (activeRound === 1 && currentStage) {
      const delay = isFirstMountRef.current ? 500 : 100;
      isFirstMountRef.current = false;
      setGameTimeout(() => {
        speak(currentStage.title, { pitch: 1.1, rate: 0.96 });
      }, delay);
    }
  }, [activeRound, stageIdx, currentStage, setGameTimeout]);

  // Speak Round 2 instructions
  useEffect(() => {
    if (activeRound === 2 && currentPuzzle && !completed && !showRound2Welcome) {
      setGameTimeout(() => {
        speak(currentPuzzle.instruction, { pitch: 1.1, rate: 0.96 });
      }, 100);
    }
  }, [activeRound, puzzleIdx, currentPuzzle, completed, showRound2Welcome, setGameTimeout]);

  const handleStartRound2FromModal = () => {
    setShowRound2Welcome(false);
    playSound('pop');
    if (ROUND2_PUZZLES[0]) {
      setTimeout(() => {
        speak(ROUND2_PUZZLES[0].instruction, { pitch: 1.1, rate: 0.96 });
      }, 300);
    }
  };

  /* ----------------- ROUND 1: MATCH IT HANDLERS ----------------- */
  const handleLeftCardTap = (card: MatchCard) => {
    if (matchedIds.has(card.id)) return;
    playSound('tap');
    setSelectedLeft(card.id);
    speak(card.label, { pitch: 1.1 });
  };

  const handleRightCardTap = (card: MatchCard) => {
    if (matchedIds.has(card.id) || !selectedLeft) return;

    const leftCard = currentStage.leftItems.find((i) => i.id === selectedLeft);
    if (!leftCard) return;

    if (leftCard.matchId === card.matchId) {
      // Correct Match!
      playAnswerFeedback(true);
      setBurstKey((k) => k + 1);
      setBurstActive(true);
      setScore((s) => s + 50);

      const nextMatched = new Set(matchedIds);
      nextMatched.add(leftCard.id);
      nextMatched.add(card.id);
      setMatchedIds(nextMatched);
      setSelectedLeft(null);

      const matchSpeech =
        currentStage.type === 'alphabet'
          ? `${leftCard.label} matches with ${card.label}!`
          : `${leftCard.label} and ${card.label} match! Both are ${leftCard.category}!`;

      speak(matchSpeech, { pitch: 1.15 });

      setGameTimeout(() => {
        setBurstActive(false);

        // Check if all matched in this stage
        if (nextMatched.size >= currentStage.leftItems.length * 2) {
          if (stageIdx < ROUND1_STAGES.length - 1) {
            playSound('celebrate');
            setStageIdx((s) => s + 1);
            setMatchedIds(new Set());
          } else {
            // Round 1 completed! Transition to Round 2
            playSound('celebrate');
            let round2Started = false;
            const startRound2 = () => {
              if (round2Started) return;
              round2Started = true;
              setActiveRound(2);
              setShowRound2Welcome(true);
              setPuzzleIdx(0);
            };
            void speak('Round 1 Complete! Now let us play Round 2: Odd One Out!', {
              pitch: 1.1,
              onDone: () => {
                setTimeout(startRound2, 600);
              },
            });
            setGameTimeout(startRound2, 4200);
          }
        }
      }, 900);
    } else {
      // Wrong Match
      playAnswerFeedback(false);
      speak('Try another partner!', { pitch: 1.0 });
    }
  };

  /* ----------------- ROUND 2: ODD ONE OUT HANDLERS ----------------- */
  const handleOddItemTap = (item: (typeof ROUND2_PUZZLES)[0]['items'][0]) => {
    if (completed || round2Feedback) return;

    if (item.isOdd) {
      // Correct Odd One Out!
      playSound('celebrate');
      void speak(`Woohoo! That's the odd one! ${currentPuzzle.spokenExplanation}`, { pitch: 1.15 });
      setBurstKey((k) => k + 1);
      setBurstActive(true);
      setScore((s) => s + 100);
      setRound2Feedback(currentPuzzle.spokenExplanation);

      let puzzleAdvanced = false;
      const isLast = puzzleIdx >= ROUND2_PUZZLES.length - 1;
      const advancePuzzle = () => {
        if (puzzleAdvanced) return;
        puzzleAdvanced = true;
        setBurstActive(false);
        if (isLast) {
          setCompleted(true);
          playCelebration();
          const finalScore = score + 100;
          const normalized = clampScore(Math.round((finalScore / 700) * 100));
          const stars: StarCount = starsForScore(normalized);
          setGameTimeout(() => {
            onComplete(stars, normalized);
          }, 1800);
        } else {
          setRound2Feedback(null);
          setPuzzleIdx((p) => p + 1);
        }
      };

      void speak(currentPuzzle.spokenExplanation, {
        pitch: 1.15,
        onDone: () => {
          setTimeout(advancePuzzle, 600);
        },
      });

      setGameTimeout(advancePuzzle, 4500);
    } else {
      // Tapped normal item
      playSound('tap');
      speak(item.reason, { pitch: 1.0 });
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <LevelHud
        title="Matching & Odd One Out"
        emoji="🔍"
        round={activeRound - 1}
        totalRounds={2}
        score={score}
        onExit={() => {
          stopSpeaking();
          onExit();
        }}
        accent="#AB47BC"
      />

      {/* Round Selector Bar */}
      <View style={styles.roundBar}>
        <Pressable
          style={[styles.roundTab, activeRound === 1 && styles.roundTabActive]}
          onPress={() => {
            playSound('tap');
            setActiveRound(1);
          }}>
          <Text style={[styles.roundTabText, activeRound === 1 && styles.roundTabTextActive]}>
            Round 1: Match It 🔗
          </Text>
        </Pressable>
        <Pressable
          style={[styles.roundTab, activeRound === 2 && styles.roundTabActive]}
          onPress={() => {
            playSound('tap');
            setRound2Feedback(null);
            setActiveRound(2);
          }}>
          <Text style={[styles.roundTabText, activeRound === 2 && styles.roundTabTextActive]}>
            Round 2: Odd One Out 🔎
          </Text>
        </Pressable>
      </View>

      {burstActive &&
        (activeRound === 2 ? (
          <GrandCelebrationConfetti burstKey={burstKey} count={40} />
        ) : (
          <Burst burstKey={burstKey} count={18} />
        ))}

      {/* ROUND 1: MATCH IT */}
      {activeRound === 1 && currentStage && (
        <View style={styles.gameBody}>
          <Animated.View entering={FadeIn.duration(300)} style={styles.instructionBanner}>
            <Text style={styles.stageIndicator}>
              Stage {stageIdx + 1} of {ROUND1_STAGES.length}
            </Text>
            <Text style={styles.instructionText}>{currentStage.title}</Text>
          </Animated.View>

          <View style={styles.matchingColumns}>
            {/* Left Column */}
            <View style={styles.column}>
              <Text style={styles.columnLabel}>Select Item 👇</Text>
              {currentStage.leftItems.map((item, idx) => {
                const isMatched = matchedIds.has(item.id);
                const isSelected = selectedLeft === item.id;
                return (
                  <Animated.View
                    key={item.id}
                    entering={FadeInDown.delay(idx * 80).springify()}>
                    <Pressable
                      style={[
                        styles.matchCard,
                        isSelected && styles.matchCardSelected,
                        isMatched && styles.matchCardMatched,
                      ]}
                      onPress={() => handleLeftCardTap(item)}>
                      <Text style={styles.cardEmoji}>{item.emoji}</Text>
                      <Text
                        style={[
                          styles.cardText,
                          isSelected && styles.cardTextSelected,
                          isMatched && styles.cardTextMatched,
                        ]}>
                        {item.label}
                      </Text>
                      {isMatched && <Text style={styles.checkIcon}>✓</Text>}
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>

            {/* Right Column */}
            <View style={styles.column}>
              <Text style={styles.columnLabel}>Match Partner 🎯</Text>
              {currentStage.rightItems.map((item, idx) => {
                const isMatched = matchedIds.has(item.id);
                return (
                  <Animated.View
                    key={item.id}
                    entering={FadeInDown.delay(idx * 80 + 100).springify()}>
                    <Pressable
                      style={[styles.matchCard, isMatched && styles.matchCardMatched]}
                      onPress={() => handleRightCardTap(item)}>
                      <Text style={styles.cardEmoji}>{item.emoji}</Text>
                      <Text style={[styles.cardText, isMatched && styles.cardTextMatched]}>
                        {item.label}
                      </Text>
                      {isMatched && <Text style={styles.checkIcon}>✓</Text>}
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>
          </View>
        </View>
      )}

      {/* ROUND 2: ODD ONE OUT */}
      {activeRound === 2 && currentPuzzle && (
        <View style={styles.gameBody}>
          <Animated.View entering={FadeIn.duration(300)} style={styles.instructionBanner}>
            <Text style={styles.stageIndicator}>
              Puzzle {puzzleIdx + 1} of {ROUND2_PUZZLES.length} •{' '}
              {currentPuzzle.type === 'alphabet' ? 'Letters' : 'Words'}
            </Text>
            <Text style={styles.instructionText}>{currentPuzzle.instruction}</Text>
          </Animated.View>

          {/* 4 Cards Grid */}
          <View style={styles.oddGrid}>
            {currentPuzzle.items.map((item, idx) => (
              <Animated.View
                key={`${puzzleIdx}-${item.name}-${idx}`}
                entering={FadeInUp.delay(idx * 80).springify()}
                style={styles.oddCardWrapper}>
                <Pressable
                  style={styles.oddCard}
                  onPress={() => handleOddItemTap(item)}>
                  <Text style={styles.oddCardEmoji}>{item.display}</Text>
                  <Text style={styles.oddCardName}>{item.name}</Text>
                </Pressable>
              </Animated.View>
            ))}
          </View>

          {round2Feedback && (
            <Animated.View entering={FadeIn.duration(300)} style={styles.feedbackBanner}>
              <Text style={styles.feedbackEmoji}>🌟</Text>
              <Text style={styles.feedbackText}>{round2Feedback}</Text>
            </Animated.View>
          )}

          {completed && (
            <Animated.View entering={FadeIn.duration(400)} style={styles.celebrationCard}>
              <Text style={styles.celebrationEmoji}>🎉 🌟 👑</Text>
              <Text style={styles.celebrationTitle}>Matching Master!</Text>
              <Text style={styles.celebrationSub}>
                You completed Level 4 with {starsForScore(clampScore(Math.round((score / 700) * 100)))} Stars!
              </Text>
            </Animated.View>
          )}
        </View>
      )}

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={2}
        levelTitle="Level 4: Match & Odd One Out"
        roundTitle="Odd One Out Challenge!"
        roundSubtitle="Spot which item doesn't belong with the others!"
        instructions={[
          {
            icon: '🔍',
            title: 'Examine the 4 Cards',
            desc: 'Look at the pictures and words shown on screen.',
          },
          {
            icon: '💡',
            title: 'Find the Odd One',
            desc: 'Identify which item has a different category or property.',
          },
          {
            icon: '🎉',
            title: 'Tap to Score & Celebrate!',
            desc: 'Tap the odd item to trigger big confetti bursts & win stars!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Spot the Odd One Out! Look closely at the cards and find which one does not belong. Tap the odd item to win points and celebrate! Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#AB47BC"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  roundBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderBottomWidth: 2,
    borderBottomColor: '#FFE082',
  },
  roundTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundTabActive: {
    backgroundColor: '#00E676',
    borderColor: '#B9F6CA',
    borderBottomColor: '#00A344',
  },
  roundTabText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#880E4F',
  },
  roundTabTextActive: {
    color: '#FFFFFF',
  },
  gameBody: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
  },
  instructionBanner: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#CE93D8',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  stageIndicator: {
    fontSize: 12,
    fontWeight: '800',
    color: '#8E24AA',
    marginBottom: 4,
  },
  instructionText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#212121',
    textAlign: 'center',
  },
  matchingColumns: {
    flexDirection: 'row',
    gap: 14,
    width: '100%',
    maxWidth: 420,
    flex: 1,
  },
  column: {
    flex: 1,
    gap: 10,
  },
  columnLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6A1B9A',
    textAlign: 'center',
    marginBottom: 4,
  },
  matchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    gap: 8,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  matchCardSelected: {
    borderColor: '#AB47BC',
    backgroundColor: '#F3E5F5',
  },
  matchCardMatched: {
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E9',
    opacity: 0.85,
  },
  cardEmoji: {
    fontSize: 28,
  },
  cardText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#424242',
  },
  cardTextSelected: {
    color: '#6A1B9A',
    fontWeight: '900',
  },
  cardTextMatched: {
    color: '#2E7D32',
    fontWeight: '800',
  },
  checkIcon: {
    fontSize: 18,
    fontWeight: '900',
    color: '#2E7D32',
  },
  oddGrid: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    justifyContent: 'space-between',
    marginTop: 10,
  },
  oddCardWrapper: {
    width: '47%',
  },
  oddCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#CE93D8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  oddCardEmoji: {
    fontSize: 60,
    marginBottom: 8,
  },
  oddCardName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#4A148C',
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginTop: 18,
    gap: 10,
    borderWidth: 2,
    borderColor: '#AB47BC',
    maxWidth: 420,
  },
  feedbackEmoji: {
    fontSize: 22,
  },
  feedbackText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#4A148C',
    lineHeight: 19,
  },
  celebrationCard: {
    position: 'absolute',
    top: '28%',
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 26,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#AB47BC',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  celebrationEmoji: {
    fontSize: 48,
    marginBottom: 10,
  },
  celebrationTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#6A1B9A',
    marginBottom: 6,
  },
  celebrationSub: {
    fontSize: 16,
    fontWeight: '700',
    color: '#616161',
  },
});
