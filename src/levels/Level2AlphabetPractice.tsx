/**
 * Level 2 — Alphabet Practice
 *
 * Exclusively alphabet-based activities across two structured rounds:
 * - Activity 1 (Round 1): Fill in the Blanks using missing alphabet letters (sequences like A, B, ?, D).
 * - Activity 2 (Round 2): Match letters with their corresponding letters (e.g. matching uppercase A with lowercase a).
 */

import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { StarCount } from '@/types/game';
import { playSound, speak, speakLetter, stopSpeaking } from '@/utils/audio';
import { useAppTheme } from '@/utils/themeState';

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

export type Level2AlphabetPracticeProps = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type BlankSequence = {
  letters: string[];
  blankIndex: number;
  answer: string;
  candidates: string[];
  spoken: string;
  completedSpoken: string;
};

type LetterMatchPair = {
  id: string;
  leftLetter: string;
  rightLetter: string;
  spoken: string;
  color: string;
};

type MatchRound = {
  pairs: LetterMatchPair[];
  shuffledRightOrder: number[];
};

/* -------------------------------------------------------------------------- */
/*                                Activity 1 Data                             */
/* -------------------------------------------------------------------------- */

const BLANK_SEQUENCES: BlankSequence[] = [
  {
    letters: ['A', 'B', '?', 'D'],
    blankIndex: 2,
    answer: 'C',
    candidates: ['C', 'F', 'P'],
    spoken: 'A, B, blank, D. What letter comes next?',
    completedSpoken: 'A, B, C, D! Perfect!',
  },
  {
    letters: ['E', '?', 'G', 'H'],
    blankIndex: 1,
    answer: 'F',
    candidates: ['K', 'F', 'M'],
    spoken: 'E, blank, G, H. Find the missing letter!',
    completedSpoken: 'E, F, G, H! Fantastic!',
  },
  {
    letters: ['M', 'N', '?', 'P'],
    blankIndex: 2,
    answer: 'O',
    candidates: ['Q', 'U', 'O'],
    spoken: 'M, N, blank, P. Which letter is missing?',
    completedSpoken: 'M, N, O, P! Super job!',
  },
  {
    letters: ['w', 'x', '?', 'z'],
    blankIndex: 2,
    answer: 'y',
    candidates: ['v', 'y', 't'],
    spoken: 'w, x, blank, z. Can you find missing y?',
    completedSpoken: 'w, x, y, z! You did it!',
  },
  {
    letters: ['S', 'T', 'U', '?'],
    blankIndex: 3,
    answer: 'V',
    candidates: ['R', 'W', 'V'],
    spoken: 'S, T, U, blank. What completes the sequence?',
    completedSpoken: 'S, T, U, V! Excellent alphabet practice!',
  },
];

/* -------------------------------------------------------------------------- */
/*                                Activity 2 Data                             */
/* -------------------------------------------------------------------------- */

const MATCH_ROUNDS: MatchRound[] = [
  {
    pairs: [
      { id: 'm1-a', leftLetter: 'A', rightLetter: 'a', spoken: 'A matches with lowercase a!', color: '#FF4081' },
      { id: 'm1-b', leftLetter: 'B', rightLetter: 'b', spoken: 'B matches with lowercase b!', color: '#4DB8FF' },
      { id: 'm1-c', leftLetter: 'C', rightLetter: 'c', spoken: 'C matches with lowercase c!', color: '#FFA931' },
      { id: 'm1-d', leftLetter: 'D', rightLetter: 'd', spoken: 'D matches with lowercase d!', color: '#66BB6A' },
    ],
    shuffledRightOrder: [2, 0, 3, 1], // c, a, d, b
  },
  {
    pairs: [
      { id: 'm2-e', leftLetter: 'E', rightLetter: 'e', spoken: 'E matches with lowercase e!', color: '#AB47BC' },
      { id: 'm2-g', leftLetter: 'G', rightLetter: 'g', spoken: 'G matches with lowercase g!', color: '#FF7043' },
      { id: 'm2-h', leftLetter: 'H', rightLetter: 'h', spoken: 'H matches with lowercase h!', color: '#00BCD4' },
      { id: 'm2-k', leftLetter: 'K', rightLetter: 'k', spoken: 'K matches with lowercase k!', color: '#8D6E63' },
    ],
    shuffledRightOrder: [3, 1, 0, 2],
  },
  {
    pairs: [
      { id: 'm3-m', leftLetter: 'M', rightLetter: 'm', spoken: 'M matches with lowercase m!', color: '#26A69A' },
      { id: 'm3-p', leftLetter: 'P', rightLetter: 'p', spoken: 'P matches with lowercase p!', color: '#EC407A' },
      { id: 'm3-s', leftLetter: 'S', rightLetter: 's', spoken: 'S matches with lowercase s!', color: '#5C6BC0' },
      { id: 'm3-t', leftLetter: 'T', rightLetter: 't', spoken: 'T matches with lowercase t!', color: '#FFA726' },
    ],
    shuffledRightOrder: [1, 3, 0, 2],
  },
];

/* -------------------------------------------------------------------------- */
/*                               Main Component                               */
/* -------------------------------------------------------------------------- */

export default function Level2AlphabetPractice({ onComplete, onExit }: Level2AlphabetPracticeProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const schedule = useGameTimers();

  // Activity 1 = Fill in the blanks; Activity 2 = Match corresponding letters
  const [activeActivity, setActiveActivity] = useState<1 | 2>(1);
  const [score, setScore] = useState(0);

  // Activity 1 State
  const [blankSeqIdx, setBlankSeqIdx] = useState(0);
  const [filledAnswer, setFilledAnswer] = useState<string | null>(null);
  const [burstKey1, setBurstKey1] = useState(0);
  const [activity1Done, setActivity1Done] = useState(false);

  // Activity 2 State
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [matchRoundIdx, setMatchRoundIdx] = useState(0);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [burstKey2, setBurstKey2] = useState(0);
  const [matchFeedback, setMatchFeedback] = useState<string | null>(null);

  const currentBlankSeq = BLANK_SEQUENCES[blankSeqIdx];
  const currentMatchRound = MATCH_ROUNDS[matchRoundIdx];

  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  const isFirstMountRef = useRef(true);

  // Voice instructions when entering Activity 1 question
  useEffect(() => {
    if (activeActivity === 1 && currentBlankSeq && !activity1Done) {
      if (isFirstMountRef.current) {
        isFirstMountRef.current = false;
        // Prompt starts promptly without delay
        schedule(() => {
          void speak(currentBlankSeq.spoken);
        }, 500);
      } else {
        void speak(currentBlankSeq.spoken);
      }
    }
  }, [activeActivity, blankSeqIdx, currentBlankSeq, activity1Done, schedule]);

  // Voice instructions when entering Activity 2 round
  useEffect(() => {
    if (activeActivity === 2 && !showRound2Welcome) {
      void speak('Tap a big letter, then tap its matching small letter!');
    }
  }, [activeActivity, matchRoundIdx, showRound2Welcome]);

  /* -------------------------------------------------------------------------- */
  /*                       Activity 1: Fill Blanks Handlers                     */
  /* -------------------------------------------------------------------------- */
  const handleCandidatePress = (letter: string) => {
    if (filledAnswer) return;

    if (letter === currentBlankSeq.answer) {
      setFilledAnswer(letter);
      setBurstKey1((k) => k + 1);
      void playSound('pop');

      const nextScore = Math.min(50, score + 10);
      setScore(nextScore);

      let advanced = false;
      const advanceSeq = () => {
        if (advanced) return;
        advanced = true;
        setFilledAnswer(null);
        if (blankSeqIdx + 1 >= BLANK_SEQUENCES.length) {
          setActivity1Done(true);
          void playSound('celebrate');
        } else {
          setBlankSeqIdx((prev) => prev + 1);
        }
      };

      void speak(currentBlankSeq.completedSpoken, {
        interrupt: true,
        onDone: () => {
          setTimeout(advanceSeq, 500);
        },
      });

      schedule(advanceSeq, 3000);
    } else {
      void playSound('tap');
      void speak(`That is ${letter}. Try looking for ${currentBlankSeq.answer}!`, { interrupt: true });
    }
  };

  const handleStartActivity2 = () => {
    void playSound('celebrate');
    setActiveActivity(2);
    setShowRound2Welcome(true);
    setMatchedIds(new Set());
    setSelectedLeft(null);
  };

  const handleStartRound2FromModal = () => {
    setShowRound2Welcome(false);
    void playSound('pop');
    void speak('Tap a big letter, then tap its matching small letter!');
  };

  /* -------------------------------------------------------------------------- */
  /*                       Activity 2: Letter Match Handlers                    */
  /* -------------------------------------------------------------------------- */
  const handleLeftPress = (pairId: string, leftLetter: string) => {
    if (matchedIds.has(pairId)) return;
    void playSound('tap');
    setSelectedLeft(pairId);
    void speakLetter(leftLetter);
  };

  const handleRightPress = (pairId: string, rightLetter: string) => {
    if (matchedIds.has(pairId) || !selectedLeft) return;

    if (selectedLeft === pairId) {
      // Correct Match!
      const pair = currentMatchRound.pairs.find((p) => p.id === pairId);
      const nextMatched = new Set(matchedIds);
      nextMatched.add(pairId);
      setMatchedIds(nextMatched);
      setSelectedLeft(null);
      setBurstKey2((k) => k + 1);
      void playSound('celebrate');

      const pts = 5;
      const nextScore = Math.min(100, score + pts);
      setScore(nextScore);

      const advanceMatchRound = () => {
        setMatchFeedback(null);
        if (matchRoundIdx + 1 >= MATCH_ROUNDS.length) {
          // Level 2 Complete!
          if (!isFinished) {
            setIsFinished(true);
            const stars = starsForScore(nextScore);
            schedule(() => onComplete(stars, nextScore), 1200);
          }
        } else {
          setMatchRoundIdx((prev) => prev + 1);
          setMatchedIds(new Set());
        }
      };

      if (pair) {
        setMatchFeedback(pair.spoken);
        void speak(`Woohoo! ${pair.spoken}`, {
          interrupt: true,
          onDone: () => {
            if (nextMatched.size >= currentMatchRound.pairs.length) {
              setTimeout(advanceMatchRound, 600);
            }
          },
        });
      }

      // Check if current match round is finished
      if (nextMatched.size >= currentMatchRound.pairs.length) {
        schedule(advanceMatchRound, 2500);
      }
    } else {
      // Incorrect Match
      void playSound('incorrect');
      void speak(`Try again! Tap ${currentMatchRound.pairs.find((p) => p.id === selectedLeft)?.leftLetter} and match its partner.`);
      setSelectedLeft(null);
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                     Render Activity 1: Fill in the Blanks                  */
  /* -------------------------------------------------------------------------- */
  const renderActivity1 = () => {
    if (activity1Done) {
      return (
        <View style={styles.activityDoneCard}>
          <Text style={styles.activityDoneEmoji}>🎉</Text>
          <Text style={[styles.activityDoneTitle, isDark && { color: '#FFFFFF' }]}>Activity 1 Completed!</Text>
          <Text style={[styles.activityDoneSub, isDark && { color: '#BDB3CB' }]}>
            You filled in all the missing alphabet letters! Now let us match the letters.
          </Text>
          <BigButton
            title="🎮 Start Activity 2: Match Letters! ➡️"
            subtitle="Match uppercase with lowercase partners!"
            color="#4DB8FF"
            onPress={handleStartActivity2}
          />
        </View>
      );
    }

    return (
      <View style={styles.roundContent}>
        {/* Sequence Banner */}
        <View style={styles.promptHeader}>
          <Text style={styles.promptActivityBadge}>ACTIVITY 1</Text>
          <Text style={[styles.promptTitle, isDark && { color: '#FFFFFF' }]}>Fill in the Missing Letter</Text>
          <Text style={[styles.promptSubtitle, isDark && { color: '#BDB3CB' }]}>What letter completes this alphabet sequence?</Text>
        </View>

        {/* Display the sequence boxes */}
        <View style={styles.sequenceContainer}>
          {currentBlankSeq.letters.map((letter, idx) => {
            const isBlank = idx === currentBlankSeq.blankIndex;
            const shownValue = isBlank ? filledAnswer ?? '?' : letter;
            return (
              <View
                key={idx}
                style={[
                  styles.sequenceBox,
                  isDark && { backgroundColor: '#16112C', borderColor: '#2E2254' },
                  isBlank && styles.sequenceBoxBlank,
                  isBlank && filledAnswer && styles.sequenceBoxFilled,
                ]}
              >
                <Text
                  style={[
                    styles.sequenceText,
                    isDark && { color: '#FFFFFF' },
                    isBlank && !filledAnswer && styles.sequenceTextQuestion,
                  ]}
                >
                  {shownValue}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Candidate options */}
        <Text style={[styles.candidatesHint, isDark && { color: '#FFFFFF' }]}>Tap the missing letter below:</Text>
        <View style={styles.candidatesRow}>
          {currentBlankSeq.candidates.map((cand, idx) => (
            <Pressable
              key={cand}
              onPress={() => handleCandidatePress(cand)}
              style={({ pressed }) => [
                styles.candidateBubble,
                { backgroundColor: candyColor(idx + blankSeqIdx) },
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.candidateLetter}>{cand}</Text>
            </Pressable>
          ))}
        </View>

        <Burst burstKey={burstKey1} count={12} />
      </View>
    );
  };

  /* -------------------------------------------------------------------------- */
  /*                     Render Activity 2: Match Letters                       */
  /* -------------------------------------------------------------------------- */
  const renderActivity2 = () => {
    return (
      <View style={styles.roundContent}>
        <View style={styles.promptHeader}>
          <Text style={[styles.promptActivityBadge, { backgroundColor: '#4DB8FF' }]}>ACTIVITY 2</Text>
          <Text style={[styles.promptTitle, isDark && { color: '#FFFFFF' }]}>Match Corresponding Letters</Text>
          <Text style={[styles.promptSubtitle, isDark && { color: '#BDB3CB' }]}>
            Match each big letter on the left with its small letter on the right!
          </Text>
        </View>

        {/* Two-Column Letter Matching Cards */}
        <View style={styles.matchBoard}>
          {/* Left Column (Uppercase) */}
          <View style={styles.matchColumn}>
            {currentMatchRound.pairs.map((pair) => {
              const isMatched = matchedIds.has(pair.id);
              const isSelected = selectedLeft === pair.id;
              return (
                <Pressable
                  key={`left-${pair.id}`}
                  disabled={isMatched}
                  onPress={() => handleLeftPress(pair.id, pair.leftLetter)}
                  style={[
                    styles.matchCard,
                    isDark && { backgroundColor: '#16112C' },
                    { borderColor: pair.color },
                    isSelected && { borderColor: '#FFD700', backgroundColor: isDark ? '#2E2254' : '#E0F7FA', borderWidth: 4 },
                    isMatched && styles.matchCardDone,
                  ]}
                >
                  <Text style={[styles.matchCardLetter, isDark && { color: '#FFFFFF' }, isMatched && styles.matchTextDone]}>
                    {pair.leftLetter}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Right Column (Lowercase Shuffled) */}
          <View style={styles.matchColumn}>
            {currentMatchRound.shuffledRightOrder.map((pairIndex) => {
              const pair = currentMatchRound.pairs[pairIndex];
              const isMatched = matchedIds.has(pair.id);
              return (
                <Pressable
                  key={`right-${pair.id}`}
                  disabled={isMatched}
                  onPress={() => handleRightPress(pair.id, pair.rightLetter)}
                  style={[
                    styles.matchCard,
                    isDark && { backgroundColor: '#16112C' },
                    { borderColor: pair.color },
                    isMatched && styles.matchCardDone,
                  ]}
                >
                  <Text style={[styles.matchCardLetter, isDark && { color: '#FFFFFF' }, isMatched && styles.matchTextDone]}>
                    {pair.rightLetter}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {matchFeedback ? (
          <Animated.View entering={FadeInDown} style={[styles.matchFeedbackToast, isDark && { backgroundColor: '#2E2254' }]}>
            <Text style={styles.matchFeedbackText}>{matchFeedback}</Text>
          </Animated.View>
        ) : null}

        <GrandCelebrationConfetti burstKey={burstKey2} count={36} />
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
        title={activeActivity === 1 ? 'Level 2: Fill Missing Letters' : 'Level 2: Match Letters'}
        emoji="🧩"
        round={activeActivity - 1}
        totalRounds={2}
        score={score}
        onExit={onExit}
        accent="#4DB8FF"
      />

      {activeActivity === 1 ? renderActivity1() : renderActivity2()}

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={2}
        levelTitle="Level 2: Alphabet Practice"
        roundTitle="Match Big & Small Letters!"
        roundSubtitle="Match each big uppercase letter with its small lowercase partner!"
        instructions={[
          {
            icon: '🔠',
            title: 'Pick a Big Letter',
            desc: 'Tap an uppercase letter on the left side to select it.',
          },
          {
            icon: '🔡',
            title: 'Find its Small Partner',
            desc: 'Look on the right side and tap the matching lowercase letter.',
          },
          {
            icon: '🎉',
            title: 'Celebrate Your Match!',
            desc: 'Match all pairs to win big confetti bursts & gold stars!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Let's match big and small letters! Tap a big letter on the left, then tap its matching small letter on the right. Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#4DB8FF"
      />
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

  // Headers
  promptHeader: {
    alignItems: 'center',
    marginVertical: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 22,
    borderWidth: 2.5,
    borderBottomWidth: 4.5,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    paddingVertical: 10,
    paddingHorizontal: 18,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
    width: '100%',
    maxWidth: 420,
  },
  promptActivityBadge: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    backgroundColor: '#00E676',
    borderWidth: 1,
    borderColor: '#B9F6CA',
    borderBottomWidth: 2,
    borderBottomColor: '#00A344',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  promptTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#78350F',
    textAlign: 'center',
  },
  promptSubtitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#92400E',
    textAlign: 'center',
    marginTop: 2,
  },

  // Sequence containers
  sequenceContainer: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sequenceBox: {
    width: 68,
    height: 78,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 3,
    borderBottomWidth: 5,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.25,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  sequenceBoxBlank: {
    backgroundColor: '#FFF9C4',
    borderColor: '#FBC02D',
    borderStyle: 'dashed',
  },
  sequenceBoxFilled: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
    borderStyle: 'solid',
  },
  sequenceText: {
    fontSize: 36,
    fontWeight: '900',
    color: '#33244F',
  },
  sequenceTextQuestion: {
    fontSize: 36,
    color: '#F57F17',
  },
  candidatesHint: {
    fontSize: 14,
    fontWeight: '800',
    color: '#33244F',
    marginBottom: 12,
  },
  candidatesRow: {
    flexDirection: 'row',
    gap: 16,
    justifyContent: 'center',
  },
  candidateBubble: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  candidateLetter: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  // Activity Done Card
  activityDoneCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  activityDoneEmoji: {
    fontSize: 64,
  },
  activityDoneTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#33244F',
    textAlign: 'center',
  },
  activityDoneSub: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
    color: '#7A6B96',
    textAlign: 'center',
    marginBottom: 16,
  },

  // Matching Board
  matchBoard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 360,
    marginTop: 12,
    paddingHorizontal: 12,
  },
  matchColumn: {
    gap: 14,
    flex: 1,
    marginHorizontal: 8,
  },
  matchCard: {
    height: 68,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  matchCardDone: {
    backgroundColor: '#ECEFF1',
    borderColor: '#B0BEC5',
    opacity: 0.5,
  },
  matchCardLetter: {
    fontSize: 32,
    fontWeight: '900',
    color: '#33244F',
  },
  matchTextDone: {
    color: '#90A4AE',
  },
  matchFeedbackToast: {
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
  matchFeedbackText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFD700',
    textAlign: 'center',
  },
});
