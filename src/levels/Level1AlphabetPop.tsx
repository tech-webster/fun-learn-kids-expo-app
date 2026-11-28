/**
 * Level 1 — Alphabet: Learn & Pick (A to Z)
 *
 * Two-Round Structure:
 * - Round 1: Learn the letters from A to Z with both uppercase (A-Z) and lowercase (a-z).
 *   Interactive letter card with phonics sounds, emoji artwork, sentences, audio pronunciation,
 *   and quick-jump alphabet rail.
 * - Round 2: Identify and pick the correct letters among floating bubbles.
 *   Interactive bubble popping with audio prompts, particle bursts, and scoring.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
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

import { ALPHABET } from '@/data/learningData';
import type { AlphabetEntry, StarCount } from '@/types/game';
import {
  playEncouragementSound,
  playSound,
  speak,
  speakAlphabetLearn,
  speakLetter,
  stopSpeaking,
  triggerVibration,
} from '@/utils/audio';
import { useAppTheme } from '@/utils/themeState';

import {
  BigButton,
  Burst,
  GrandCelebrationConfetti,
  KID,
  LevelHud,
  candyColor,
  useGameTimers,
} from './gameUi';
import RoundWelcomeModal from '@/components/RoundWelcomeModal';

/* -------------------------------------------------------------------------- */
/*                        Vibrant Child-Friendly Themes                       */
/* -------------------------------------------------------------------------- */

export const LETTER_THEMES = [
  { main: '#FF2A6D', light: '#FFF0F5', border: '#FF6B9D', dark: '#C2185B', bgTag: '#FFE4EE', glow: 'rgba(255, 42, 109, 0.22)', accent: '#FFD700', name: 'Strawberry' },   // A
  { main: '#00A8FF', light: '#E8F5FE', border: '#38B6FF', dark: '#0288D1', bgTag: '#E1F5FE', glow: 'rgba(0, 168, 255, 0.22)', accent: '#FFEB3B', name: 'Ocean Blue' },  // B
  { main: '#FF8800', light: '#FFF8E7', border: '#FFA726', dark: '#E65100', bgTag: '#FFE0B2', glow: 'rgba(255, 136, 0, 0.22)', accent: '#00E676', name: 'Sunny Orange' }, // C
  { main: '#00C853', light: '#E8F8F0', border: '#48D080', dark: '#007E33', bgTag: '#C8E6C9', glow: 'rgba(0, 200, 83, 0.22)', accent: '#FFD600', name: 'Mint Apple' },   // D
  { main: '#8C27FF', light: '#F5ECFF', border: '#B388FF', dark: '#6A1B9A', bgTag: '#E1BEE7', glow: 'rgba(140, 39, 255, 0.22)', accent: '#FF4081', name: 'Magic Violet' },// E
  { main: '#FF3366', light: '#FFF0F4', border: '#FF7597', dark: '#D81B60', bgTag: '#FCE4EC', glow: 'rgba(255, 51, 102, 0.22)', accent: '#00E5FF', name: 'Bubblegum' },   // F
  { main: '#FFB300', light: '#FFFDE7', border: '#FFCA28', dark: '#F57F17', bgTag: '#FFF9C4', glow: 'rgba(255, 179, 0, 0.22)', accent: '#FF3D00', name: 'Golden Honey' }, // G
  { main: '#00B4D8', light: '#E6F8FA', border: '#48CAE4', dark: '#0077B6', bgTag: '#B2EBF2', glow: 'rgba(0, 180, 216, 0.22)', accent: '#FFD700', name: 'Aqua Cyan' },    // H
  { main: '#E91E63', light: '#FCE4EC', border: '#F06292', dark: '#AD1457', bgTag: '#F8BBD0', glow: 'rgba(233, 30, 99, 0.22)', accent: '#76FF03', name: 'Berry Rose' },   // I
  { main: '#651FFF', light: '#EDE7F6', border: '#7C4DFF', dark: '#4527A0', bgTag: '#D1C4E9', glow: 'rgba(101, 31, 255, 0.22)', accent: '#FFD700', name: 'Royal Indigo' },// J
  { main: '#00BFA5', light: '#E0F2F1', border: '#26A69A', dark: '#004D40', bgTag: '#B2DFDB', glow: 'rgba(0, 191, 165, 0.22)', accent: '#FF9100', name: 'Emerald Teal' }, // K
  { main: '#FF5722', light: '#FBE9E7', border: '#FF8A65', dark: '#D84315', bgTag: '#FFCCBC', glow: 'rgba(255, 87, 34, 0.22)', accent: '#00E676', name: 'Coral Peach' },  // L
  { main: '#AB47BC', light: '#F3E5F5', border: '#CE93D8', dark: '#7B1FA2', bgTag: '#E1BEE7', glow: 'rgba(171, 71, 188, 0.22)', accent: '#FFEA00', name: 'Sweet Orchid' },// M
];

/** Decorative floating elements to give the background a playful, alive feeling */
function DecorativeBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Text style={[styles.bgSticker, styles.bgCloudLeft]}>☁️</Text>
      <Text style={[styles.bgSticker, styles.bgCloudRight]}>🌴</Text>
      <Text style={[styles.bgSticker, styles.bgStar1]}>✨</Text>
      <Text style={[styles.bgSticker, styles.bgStar2]}>⭐</Text>
      <Text style={[styles.bgSticker, styles.bgStar3]}>🌟</Text>
      <Text style={[styles.bgSticker, styles.bgRainbow]}>🏖️</Text>
      <Text style={[styles.bgSticker, styles.bgBalloon]}>🐚</Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

export type Level1AlphabetPopProps = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type CaseMode = 'both' | 'uppercase' | 'lowercase';

type BubbleSpec = {
  id: string;
  letter: string;
  display: string;
};

type QuizQuestion = {
  target: AlphabetEntry;
  bubbles: BubbleSpec[];
};

const QUIZ_TARGET_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
] as const;
// 14 bubbles arranged across 4-5 lines (rows) for full visibility
const BUBBLES_PER_QUESTION = 14;

function formatLetterDisplay(entry: AlphabetEntry, mode: CaseMode): string {
  if (mode === 'uppercase') return entry.letter;
  if (mode === 'lowercase') return entry.lowercase;
  return `${entry.letter} ${entry.lowercase}`;
}

function getCleanSentence(entry: AlphabetEntry): string {
  return entry.sentence.replace(/^[A-Z] is for [^.]+\.\s*/i, '').trim();
}

function buildQuizQuestions(mode: CaseMode): QuizQuestion[] {
  return QUIZ_TARGET_LETTERS.map((letter, qIdx) => {
    const target = ALPHABET.find((e) => e.letter === letter) ?? ALPHABET[0];
    const targetIdx = ALPHABET.findIndex((e) => e.letter === target.letter);
    const distractors: BubbleSpec[] = [];
    const used = new Set<string>([target.letter]);

    // Use step coprime to 26 (e.g. 5) to sample all letters smoothly across 4-5 lines of bubbles
    for (let step = 1; distractors.length < BUBBLES_PER_QUESTION - 1 && step < 60; step += 1) {
      const candidate = ALPHABET[(targetIdx + step * 5 + qIdx * 3) % ALPHABET.length];
      if (!candidate || used.has(candidate.letter)) continue;
      used.add(candidate.letter);
      const display =
        mode === 'lowercase'
          ? candidate.lowercase
          : mode === 'uppercase'
          ? candidate.letter
          : qIdx % 2 === 0
          ? candidate.letter
          : candidate.lowercase;

      distractors.push({
        id: `d-${qIdx}-${candidate.letter}`,
        letter: candidate.letter,
        display,
      });
    }

    const bubbles = [...distractors];
    const targetDisplay =
      mode === 'lowercase'
        ? target.lowercase
        : mode === 'uppercase'
        ? target.letter
        : qIdx % 2 === 0
        ? target.letter
        : target.lowercase;

    const insertAt = qIdx % (bubbles.length + 1);
    bubbles.splice(insertAt, 0, {
      id: `t-${qIdx}-${target.letter}`,
      letter: target.letter,
      display: targetDisplay,
    });

    return { target, bubbles };
  });
}

/* -------------------------------------------------------------------------- */
/*                                 Animations                                 */
/* -------------------------------------------------------------------------- */

const FIXED_BUBBLE_ANIM_DURATION = 1500;

function startFloating(bob: SharedValue<number>, sway: SharedValue<number>): void {
  bob.value = withRepeat(
    withSequence(
      withTiming(-9, { duration: FIXED_BUBBLE_ANIM_DURATION, easing: Easing.inOut(Easing.quad) }),
      withTiming(4, { duration: FIXED_BUBBLE_ANIM_DURATION, easing: Easing.inOut(Easing.quad) }),
    ),
    -1,
    true,
  );
  sway.value = withDelay(
    150,
    withRepeat(
      withSequence(
        withTiming(5, { duration: FIXED_BUBBLE_ANIM_DURATION + 300, easing: Easing.inOut(Easing.quad) }),
        withTiming(-5, { duration: FIXED_BUBBLE_ANIM_DURATION + 300, easing: Easing.inOut(Easing.quad) }),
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

/**
 * Specific tailored display & voice duration (in milliseconds) assigned to each letter
 * to ensure the full voice celebration message:
 * ("Yes, correct! [Letter] for [Word]! [Sentence]")
 * finishes playing completely before moving on to the next letter.
 */
export const LETTER_FEEDBACK_DURATIONS_MS: Record<string, number> = {
  A: 5600, // "Yes, correct! A for Apple! An apple is sweet and red!"
  B: 4400, // "Yes, correct! B for Ball! Bounce the ball!"
  C: 4400, // "Yes, correct! C for Cat! The cat says meow!"
  D: 4400, // "Yes, correct! D for Dog! The dog says woof!"
  E: 4800, // "Yes, correct! E for Elephant! Elephants have big ears!"
  F: 4800, // "Yes, correct! F for Fish! Fish swim in the water."
  G: 4400, // "Yes, correct! G for Goat! The goat says maa!"
  H: 4900, // "Yes, correct! H for Hat! Wear a hat in the sun!"
  I: 5600, // "Yes, correct! I for Ice Cream. Ice cream is cold and sweet!"
  J: 4200, // "Yes, correct! J for Juice! Drink your juice!"
  K: 4400, // "Yes, correct! K for Kite! The kite flies high!"
  L: 4400, // "Yes, correct! L for Lion! The lion says roar!"
  M: 4600, // "Yes, correct! M for Monkey! Monkeys love bananas!"
  N: 5000, // "Yes, correct! N for Nest! Baby birds sleep in a nest."
  O: 4800, // "Yes, correct! O for Orange! Oranges are round and juicy!"
  P: 5200, // "Yes, correct! P for Penguin! Penguins walk on the cold ice!"
  Q: 4800, // "Yes, correct! Q for Queen! The queen wears a crown."
  R: 4900, // "Yes, correct! R for Rainbow! A rainbow has many colors!"
  S: 4800, // "Yes, correct! S for Sun! The sun keeps us warm."
  T: 4600, // "Yes, correct! T for Tiger! Tigers have orange stripes!"
  U: 4800, // "Yes, correct! U for Umbrella! An umbrella keeps you dry."
  V: 5000, // "Yes, correct! V for Van! The van drives down the road."
  W: 4800, // "Yes, correct! W for Whale! Whales live in the ocean."
  X: 5200, // "Yes, correct! X for Xylophone! Tap the xylophone to make music!"
  Y: 5400, // "Yes, correct! Y for Yo-yo! Make the yo-yo go up and down!"
  Z: 5200, // "Yes, correct! Z for Zebra! Zebras have black and white stripes!"
};

/** Get the allocated time duration in milliseconds for any letter (fallback 4800ms) */
export function getLetterFeedbackDuration(letter: string): number {
  const upper = letter.toUpperCase();
  return LETTER_FEEDBACK_DURATIONS_MS[upper] ?? 4800;
}

// Rail chip dimensions for smooth one-by-one scrolling
const RAIL_CHIP_SIZE = 46;
const RAIL_CHIP_GAP = 8;
const RAIL_ITEM_STEP = RAIL_CHIP_SIZE + RAIL_CHIP_GAP; // 54

type FeedbackMessage = {
  line1: string;
  line2: string;
  line3: string;
  line4?: string;
  line5?: string;
  fullSpokenText?: string;
  durationMs?: number;
};

export default function Level1AlphabetPop({ onComplete, onExit }: Level1AlphabetPopProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Constrain width on web so it matches the centered phone frame (480px max) on laptop / desktop
  const gameWidth = Platform.OS === 'web' ? Math.min(windowWidth, 480) : windowWidth;
  const isWide = gameWidth >= 768;
  const isLandscape = !isWide && windowWidth > windowHeight && windowWidth > 600 && Platform.OS !== 'web';
  const contentMaxWidth = isWide ? Math.min(840, gameWidth - 48) : Math.min(460, gameWidth);
  const schedule = useGameTimers();

  // Main scroll ref for auto-scrolling to Round 2 button
  const mainScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  // Rail scroll ref & dimensions to center active letter one by one inside the visible frame
  const railScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const isUserScrollingRef = useRef(false);
  const railHorizontalPadding = Math.max(16, Math.floor((gameWidth - RAIL_CHIP_SIZE) / 2));

  // Active round: 1 = Learn Letters, 2 = Identify & Pick
  const [activeRound, setActiveRound] = useState<1 | 2>(1);
  const [caseMode, setCaseMode] = useState<CaseMode>('both');

  // Round 1 (Learn) State
  const [showRound1Welcome, setShowRound1Welcome] = useState(true);
  const [learnIndex, setLearnIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [cardBurstKey, setCardBurstKey] = useState(0);
  const [isRound1Completed, setIsRound1Completed] = useState(false);
  const [round1BurstKey, setRound1BurstKey] = useState(0);
  const round1AnnouncedRef = useRef(false);

  const learnIndexRef = useRef(learnIndex);
  learnIndexRef.current = learnIndex;

  // Playful pulsing and bouncing animations for Round 2 quest banner
  const pulseScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.35);
  const iconBounce = useSharedValue(0);
  const guideBounce = useSharedValue(0);

  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.0, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.25, { duration: 600, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    iconBounce.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 380, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 380, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      true,
    );

    guideBounce.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 450, easing: Easing.out(Easing.quad) }),
        withTiming(4, { duration: 450, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      true,
    );

    return () => {
      cancelAnimation(pulseScale);
      cancelAnimation(glowOpacity);
      cancelAnimation(iconBounce);
      cancelAnimation(guideBounce);
    };
  }, [pulseScale, glowOpacity, iconBounce, guideBounce]);

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: iconBounce.value }],
  }));

  const guideAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: guideBounce.value }],
  }));

  // Round 2 (Pick) State
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [, setWrongCount] = useState(0);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [locked, setLocked] = useState(false);

  const finishedRef = useRef(false);

  const currentLearnLetter = ALPHABET[learnIndex] ?? ALPHABET[0];
  const quizQuestions = useMemo(() => buildQuizQuestions(caseMode), [caseMode]);
  const currentQuiz = quizQuestions[qIndex];

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  // Immediate letter speech helper: speaks letter example and descriptive sentence aloud
  const speakCurrentImmediate = useCallback((entry: AlphabetEntry) => {
    void speakAlphabetLearn(entry);
  }, []);

  // Friendly voice instruction for Round 2 button
  const speakRound2ButtonInstruction = useCallback(() => {
    void playSound('tap');
    void speak('To start Round 2, tap this button!', {
      pitch: 1.25,
      rate: 0.86,
      interrupt: true,
    });
  }, []);

  // Celebration callback triggered as soon as Round 1 is completed
  const completeRound1 = useCallback(() => {
    setIsAutoPlaying(false);
    setIsRound1Completed(true);
    setRound1BurstKey((k) => k + 1);
    void playSound('celebrate');
    triggerVibration('celebrate');

    // Smoothly scroll down so the child sees the glowing Round 2 button
    setTimeout(() => {
      mainScrollRef.current?.scrollToEnd({ animated: true });
    }, 400);

    // Play cheerful voice messages with cute, friendly, and energetic tone (pitch 1.22, rate 0.86)
    setTimeout(() => {
      let guidePlayed = false;
      const playGuideInstruction = () => {
        if (guidePlayed) return;
        guidePlayed = true;
        void speak('To start Round 2, tap this button!', {
          pitch: 1.25,
          rate: 0.86,
          interrupt: false, // Never interrupt ongoing celebration speech!
        });
      };

      void speak(
        "Wow! Amazing job! Are you ready for Round 2? Come on, let's play, learn, and have fun together!",
        {
          pitch: 1.22,
          rate: 0.86,
          interrupt: true,
          onDone: () => {
            // Wait 600ms after the celebration message finishes before speaking the guide instruction
            setTimeout(playGuideInstruction, 600);
          },
        },
      );

      // Generous fallback timeout (9.5s) only in case onDone doesn't fire
      setTimeout(playGuideInstruction, 9500);
    }, 600);
  }, []);

  // Helper to transition to next letter with encouraging sound and sparkle burst
  const transitionToLetter = useCallback(
    (nextIdx: number) => {
      setLearnIndex(nextIdx);
      setCardBurstKey((k) => k + 1);
      playEncouragementSound();

      // If the child reaches letter Z, speak Z completely and THEN celebrate completion of Round 1!
      if (nextIdx === ALPHABET.length - 1) {
        if (!round1AnnouncedRef.current) {
          round1AnnouncedRef.current = true;
          let round1Completed = false;
          const finishZAndCompleteRound1 = () => {
            if (round1Completed) return;
            round1Completed = true;
            completeRound1();
          };

          // Speak Z completely with onDone callback so Z is NEVER cut off!
          void speakAlphabetLearn(ALPHABET[nextIdx], {
            interrupt: true,
            onDone: () => {
              // Wait 800ms after Z speech completely finishes before triggering celebration
              setTimeout(finishZAndCompleteRound1, 800);
            },
          });

          // Fallback safety timeout (6500ms) only if onDone doesn't fire
          schedule(finishZAndCompleteRound1, 6500);
        } else {
          speakCurrentImmediate(ALPHABET[nextIdx]);
        }
      } else {
        speakCurrentImmediate(ALPHABET[nextIdx]);
      }
    },
    [completeRound1, schedule, speakCurrentImmediate],
  );

  // Toggle Auto-Play with immediate start or stop
  const toggleAutoPlay = useCallback(() => {
    void playSound('tap');
    setIsAutoPlaying((prev) => {
      const willPlay = !prev;
      if (willPlay) {
        // Immediately pronounce the current letter so the user receives instant feedback!
        speakCurrentImmediate(ALPHABET[learnIndexRef.current]);
        setCardBurstKey((k) => k + 1);
        playEncouragementSound();
      } else {
        // Pausing auto-play: immediately stop speaking
        void stopSpeaking();
      }
      return willPlay;
    });
  }, [speakCurrentImmediate]);

  // Auto-advance through alphabet when auto-play is enabled
  useEffect(() => {
    if (activeRound !== 1 || !isAutoPlaying) return;

    const cycleMs = 4000; // comfortable cadence: letter & sentence reading + friendly pause
    const interval = setInterval(() => {
      if (learnIndexRef.current >= ALPHABET.length - 1) {
        setIsAutoPlaying(false);
        // Do not prematurely complete here: transitionToLetter handles Z completion cleanly!
        return;
      }
      const nextIdx = learnIndexRef.current + 1;
      transitionToLetter(nextIdx);
    }, cycleMs);

    return () => clearInterval(interval);
  }, [activeRound, isAutoPlaying, transitionToLetter]);

  // Auto-scroll the bottom 26-letter rail smoothly one by one to center the active letter
  useEffect(() => {
    if (activeRound !== 1) return;
    const targetX = learnIndex * RAIL_ITEM_STEP;
    const timer = setTimeout(() => {
      railScrollRef.current?.scrollTo({
        x: targetX,
        animated: true,
      });
    }, 40);
    return () => clearTimeout(timer);
  }, [activeRound, learnIndex]);

  // Scroll listener for manual swipe to snap and select letters smoothly one by one
  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!isUserScrollingRef.current) return;
      isUserScrollingRef.current = false;
      const x = e.nativeEvent.contentOffset.x;
      const idx = Math.max(0, Math.min(ALPHABET.length - 1, Math.round(x / RAIL_ITEM_STEP)));
      if (idx !== learnIndex) {
        transitionToLetter(idx);
      }
    },
    [learnIndex, transitionToLetter],
  );

  // Spoken prompt helper for Round 2: speaks the question clearly and friendly
  const speakRound2Prompt = useCallback(
    (question: QuizQuestion | undefined) => {
      if (!question) return;
      const targetLetter = question.target.letter;
      const targetWord = question.target.word;
      void speak(
        `Can you find the letter ${targetLetter}? ${targetLetter} for ${targetWord}!`,
        { interrupt: true, pitch: 1.15, rate: 0.96 },
      );
    },
    [],
  );

  // Automatically narrate the question promptly when each Round 2 question appears
  useEffect(() => {
    if (activeRound !== 2 || !currentQuiz || feedback || showRound2Welcome) return;

    const timer = setTimeout(() => {
      speakRound2Prompt(currentQuiz);
    }, 80);

    return () => clearTimeout(timer);
  }, [activeRound, currentQuiz, feedback, showRound2Welcome, speakRound2Prompt]);

  const handleNextLearnLetter = () => {
    setIsAutoPlaying(false);
    if (learnIndex === ALPHABET.length - 1) {
      completeRound1();
      return;
    }
    const nextIdx = (learnIndex + 1) % ALPHABET.length;
    transitionToLetter(nextIdx);
  };

  const handlePrevLearnLetter = () => {
    setIsAutoPlaying(false);
    const prevIdx = (learnIndex - 1 + ALPHABET.length) % ALPHABET.length;
    transitionToLetter(prevIdx);
  };

  const handleJumpToLetter = (idx: number) => {
    setIsAutoPlaying(false);
    transitionToLetter(idx);
  };

  const handleStartQuiz = () => {
    setIsAutoPlaying(false);
    void stopSpeaking();
    void playSound('celebrate');
    triggerVibration('celebrate');
    setActiveRound(2);
    setShowRound2Welcome(true);
    setQIndex(0);
    setScore(0);
    setFeedback(null);
    setLocked(false);
  };

  const handleStartRound1FromModal = useCallback(() => {
    setShowRound1Welcome(false);
    void playSound('pop');
    setTimeout(() => {
      speakCurrentImmediate(ALPHABET[0]);
    }, 300);
  }, [speakCurrentImmediate]);

  const handleStartRound2FromModal = useCallback(() => {
    setShowRound2Welcome(false);
    void playSound('pop');
    if (quizQuestions[0]) {
      setTimeout(() => {
        speakRound2Prompt(quizQuestions[0]);
      }, 300);
    }
  }, [quizQuestions, speakRound2Prompt]);

  const finishLevel = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const stars = 3;
      setFeedback({
        line1: '🏆 Level 1 Complete!',
        line2: '🌟 Great job on the Alphabet!',
        line3: 'Level 2 is now unlocked! 🎉',
        line4: 'Final Score: 100/100 ⭐⭐⭐',
        line5: 'You are an Alphabet Superstar! 🚀',
      });
      void speak('Level 1 complete! Great job on the alphabet!', { interrupt: true });
      schedule(() => onComplete(stars, finalScore), 1200);
    },
    [onComplete, schedule],
  );

  const handleBubblePress = useCallback(
    (bubble: BubbleSpec) => {
      if (locked || !currentQuiz) return;

      const isCorrect = bubble.letter.toUpperCase() === currentQuiz.target.letter.toUpperCase();

      if (isCorrect) {
        setLocked(true);
        setPoppedId(bubble.id);
        setBurstKey((k) => k + 1);
        void playSound('clap');
        triggerVibration('celebrate');

        const pointsPerQuestion = Math.max(1, Math.round(100 / quizQuestions.length));
        const nextScore =
          qIndex + 1 >= quizQuestions.length
            ? 100
            : Math.min(100, Math.round(((qIndex + 1) / quizQuestions.length) * 100));
        setScore(nextScore);

        const targetLetter = currentQuiz.target.letter;
        const targetWord = currentQuiz.target.word;
        const targetEmoji = currentQuiz.target.emoji;
        const cleanSentence = currentQuiz.target.sentence
          .replace(/^[A-Z] is for [^.]+\.\s*/i, '')
          .trim();

        // Cheerful clapping celebration message (no "wooo" / "Woohoo"):
        const fullSpokenMessage = `Yes, correct! ${targetLetter} is for ${targetWord}! ${cleanSentence || 'Great job!'}`;

        // Get the specific time duration assigned to this specific letter:
        const letterDurationMs = getLetterFeedbackDuration(targetLetter);

        // Display comprehensive, celebratory clapping feedback:
        setFeedback({
          line1: '👏 👏 Great Job! Correct! 🌟',
          line2: `${targetLetter} is for ${targetWord}! ${targetEmoji}`,
          line3: cleanSentence || `Great job finding letter ${targetLetter}! ⭐`,
          line4: `+${pointsPerQuestion} Points! Letter ${qIndex + 1} of ${quizQuestions.length} ⭐`,
          line5: `Playing voice message for letter ${targetLetter}... 🎈`,
          fullSpokenText: fullSpokenMessage,
          durationMs: letterDurationMs,
        });

        // Guard to ensure advancing happens exactly once:
        let hasAdvanced = false;
        const advanceToNext = () => {
          if (hasAdvanced) return;
          hasAdvanced = true;

          setPoppedId(null);
          setFeedback(null);
          setWrongCount(0);
          setLocked(false);

          if (qIndex + 1 >= quizQuestions.length) {
            finishLevel(100);
          } else {
            setQIndex((prev) => prev + 1);
          }
        };

        // Voice narration: Speaks the ENTIRE message aloud:
        void speak(fullSpokenMessage, {
          interrupt: true,
          pitch: 1.15,
          rate: 0.96,
          onDone: () => {
            // Give brief 300ms pause after speech ends before advancing
            setTimeout(advanceToNext, 300);
          },
        });

        // Generous safety fallback so speech finishes completely before advancing
        schedule(advanceToNext, letterDurationMs + 1800);
        return;
      }

      // Wrong bubble tap: gentle sound feedback & helpful spoken encouragement
      setWrongCount((w) => w + 1);
      setShakeId(bubble.id);
      void playSound('tap');
      void speak(
        `That is letter ${bubble.letter}. Can you find letter ${currentQuiz.target.letter}?`,
        { interrupt: true },
      );

      schedule(() => setShakeId(null), 300);
    },
    [caseMode, currentQuiz, finishLevel, locked, qIndex, quizQuestions.length, schedule, score, speakRound2Prompt],
  );

  /* -------------------------------------------------------------------------- */
  /*                            Render: Round 1 (Learn)                         */
  /* -------------------------------------------------------------------------- */
  const renderRound1 = () => {
    const currentTheme = LETTER_THEMES[learnIndex % LETTER_THEMES.length];
    const letterProgressPercent = Math.round(((learnIndex + 1) / ALPHABET.length) * 100);
    const prevLetter = ALPHABET[(learnIndex - 1 + ALPHABET.length) % ALPHABET.length] ?? ALPHABET[0];
    const nextLetter = ALPHABET[(learnIndex + 1) % ALPHABET.length] ?? ALPHABET[0];

    return (
      <ScrollView
        ref={mainScrollRef}
        style={styles.roundScroll}
        contentContainerStyle={[
          styles.roundScrollContent,
          { width: '100%', maxWidth: contentMaxWidth },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Case Mode Selector (Glossy 3D Island Stepping Pills) */}
        <View style={[styles.caseModeRow, isWide && styles.caseModeRowWide]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show uppercase and lowercase"
            onPress={() => setCaseMode('both')}
            style={({ pressed }) => [
              styles.casePill,
              caseMode === 'both' && styles.casePillActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.casePillText, caseMode === 'both' && styles.casePillTextActive]}>
              🔤 Both (Aa)
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show uppercase only"
            onPress={() => setCaseMode('uppercase')}
            style={({ pressed }) => [
              styles.casePill,
              caseMode === 'uppercase' && styles.casePillActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.casePillText, caseMode === 'uppercase' && styles.casePillTextActive]}>
              🔠 BIG (A–Z)
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show lowercase only"
            onPress={() => setCaseMode('lowercase')}
            style={({ pressed }) => [
              styles.casePill,
              caseMode === 'lowercase' && styles.casePillActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.casePillText, caseMode === 'lowercase' && styles.casePillTextActive]}>
              🔡 small (a–z)
            </Text>
          </Pressable>
        </View>

        {/* Main Learning Section (Displayed directly on top of island) */}
        <View
          style={[
            styles.learnCard,
            isWide && styles.learnCardWide,
          ]}
        >
          {cardBurstKey > 0 ? <Burst burstKey={cardBurstKey} count={9} /> : null}

          {/* ========================================================== */}
          {/* HERO BANNER: "A is for Apple" (Shown for all letters A-Z)  */}
          {/* ========================================================== */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${currentLearnLetter.letter} is for ${currentLearnLetter.word}`}
            style={({ pressed }) => [
              styles.heroSentenceCard,
              {
                borderColor: currentTheme.border,
                borderBottomColor: currentTheme.dark,
              },
              pressed && styles.pressed,
            ]}
            onPress={() => {
              void playSound('tap');
              speakCurrentImmediate(currentLearnLetter);
            }}
          >
            <View style={styles.heroSentenceRow}>
              {/* Big Vibrant Letter Badge */}
              <View
                style={[
                  styles.heroSentenceLetterBadge,
                  {
                    backgroundColor: currentTheme.main,
                    borderColor: '#FFFFFF',
                    borderBottomColor: currentTheme.dark,
                  },
                ]}
              >
                <Text style={styles.heroSentenceLetterChar}>
                  {currentLearnLetter.letter}
                </Text>
              </View>

              {/* Friendly "is for" connecting text */}
              <View style={styles.heroSentenceConnectorWrap}>
                <Text style={styles.heroSentenceConnector}>is for</Text>
                <Text style={styles.heroSentenceSparkle}>✨</Text>
              </View>

              {/* Corresponding Word & Emoji Badge */}
              <View
                style={[
                  styles.heroSentenceWordBadge,
                  {
                    backgroundColor: currentTheme.light,
                    borderColor: currentTheme.border,
                    borderBottomColor: currentTheme.dark,
                  },
                ]}
              >
                <Text style={styles.heroSentenceEmoji}>
                  {currentLearnLetter.emoji}
                </Text>
                <Text style={[styles.heroSentenceWord, { color: currentTheme.dark }]}>
                  {currentLearnLetter.word}
                </Text>
              </View>
            </View>
          </Pressable>

          {/* Direct Letter Display (Letter Recognition) */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Pronounce letter ${currentLearnLetter.letter}`}
            style={({ pressed }) => [
              styles.letterBlock,
              isWide && styles.letterBlockWide,
              pressed && styles.letterBlockPressed,
            ]}
            onPress={() => {
              void playSound('tap');
              speakCurrentImmediate(currentLearnLetter);
            }}
          >
            <Text
              style={[
                styles.letterGlyph,
                isWide && styles.letterGlyphWide,
                { color: currentTheme.dark },
              ]}
            >
              {formatLetterDisplay(currentLearnLetter, caseMode)}
            </Text>

            {/* Tap to speak mini badge with phonics sound note */}
            <View style={[styles.tapToHearBadge, { backgroundColor: 'rgba(255, 255, 255, 0.95)', borderColor: currentTheme.border }]}>
              <Text style={[styles.tapToHearText, { color: currentTheme.dark }]}>
                🔊 Letter {currentLearnLetter.letter} • Sound: "/{currentLearnLetter.sound}/"
              </Text>
            </View>
          </Pressable>

          {/* Phonics Artwork & Word Medallion (Word & Object Recognition) */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${currentLearnLetter.letter} is for ${currentLearnLetter.word}`}
            style={({ pressed }) => [styles.phonicsArtworkWrap, pressed && styles.pressed]}
            onPress={() => {
              void playSound('tap');
              speakCurrentImmediate(currentLearnLetter);
            }}
          >
            <View style={[styles.emojiMedallion, { borderColor: currentTheme.accent }]}>
              <Text style={[styles.phonicsEmoji, isWide && styles.phonicsEmojiWide]}>
                {currentLearnLetter.emoji}
              </Text>
            </View>

            <View style={styles.wordBadgeContainer}>
              <Text style={[styles.phonicsWord, isWide && styles.phonicsWordWide]}>
                <Text style={[styles.phonicsWordInitial, { color: currentTheme.main }]}>
                  {currentLearnLetter.letter}
                </Text>
                <Text style={styles.phonicsWordName}>{currentLearnLetter.word.slice(1)}</Text>
              </Text>
              <View style={[styles.wordPhonicsTag, { backgroundColor: currentTheme.bgTag }]}>
                <Text style={[styles.wordPhonicsTagText, { color: currentTheme.dark }]}>
                  {currentLearnLetter.emoji} {currentLearnLetter.word} starts with {currentLearnLetter.letter}!
                </Text>
              </View>
            </View>
          </Pressable>

          {/* Storybook Sentence Ribbon */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Read sentence aloud"
            style={({ pressed }) => [
              styles.sentenceWrap,
              isWide && styles.sentenceWrapWide,
              pressed && styles.pressed,
            ]}
            onPress={() => {
              void playSound('tap');
              speakCurrentImmediate(currentLearnLetter);
            }}
          >
            <Text style={styles.sentenceIcon}>📖</Text>
            <Text style={[styles.phonicsSentence, isWide && styles.phonicsSentenceWide]}>
              "{getCleanSentence(currentLearnLetter)}"
            </Text>
          </Pressable>

          {/* Big Tactile 3D Candy Audio Button */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Hear ${currentLearnLetter.letter} is for ${currentLearnLetter.word}`}
            style={({ pressed }) => [
              styles.heroAudioButton,
              isWide && styles.heroAudioButtonWide,
              {
                backgroundColor: currentTheme.main,
                borderBottomColor: currentTheme.dark,
              },
              pressed && styles.heroAudioButtonPressed,
            ]}
            onPress={() => {
              void playSound('tap');
              speakCurrentImmediate(currentLearnLetter);
            }}
          >
            <Text style={styles.heroAudioIcon}>🔊</Text>
            <Text style={[styles.heroAudioText, isWide && styles.heroAudioTextWide]}>
              Hear: {currentLearnLetter.letter} is for {currentLearnLetter.word}! {currentLearnLetter.emoji}
            </Text>
          </Pressable>

          {/* Prev / Auto / Next arcade controls */}
          <View style={[styles.navRow, isWide && styles.navRowWide]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous letter"
              style={({ pressed }) => [
                styles.navBtnPrev,
                isWide && styles.navBtnWide,
                pressed && styles.navBtnPressed,
              ]}
              onPress={handlePrevLearnLetter}
            >
              <Text style={[styles.navBtnText, isWide && styles.navBtnTextWide]}>
                ◀ Prev ({prevLetter.letter})
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isAutoPlaying ? 'Pause auto play' : 'Start auto play'}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={({ pressed }) => [
                styles.autoPlayBtn,
                isWide && styles.autoPlayBtnWide,
                isAutoPlaying && styles.autoPlayBtnActive,
                pressed && styles.navBtnPressed,
              ]}
              onPress={toggleAutoPlay}
            >
              <Text
                style={[
                  styles.autoPlayBtnText,
                  isWide && styles.autoPlayBtnTextWide,
                  isAutoPlaying && styles.autoPlayBtnTextActive,
                ]}
              >
                {isAutoPlaying ? '⏸️ Playing...' : '▶ Auto-Play'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={learnIndex === ALPHABET.length - 1 ? 'Finish Round 1' : 'Next letter'}
              style={({ pressed }) => [
                learnIndex === ALPHABET.length - 1 ? styles.navBtnComplete : styles.navBtnNext,
                isWide && styles.navBtnWide,
                pressed && styles.navBtnPressed,
              ]}
              onPress={handleNextLearnLetter}
            >
              <Text style={[styles.navBtnText, isWide && styles.navBtnTextWide]}>
                {learnIndex === ALPHABET.length - 1 ? '🎉 Finish Round 1 ➔' : `Next (${nextLetter.letter}) ▶`}
              </Text>
            </Pressable>
          </View>

          {/* Letter Progress Badge & Mini Candy Track */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBadge}>
              <Text style={styles.progressBadgeText}>
                ⭐ Letter {learnIndex + 1} of {ALPHABET.length} ({letterProgressPercent}%) 🎈
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${letterProgressPercent}%`,
                    backgroundColor: currentTheme.main,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Horizontal Alphabet Quick-Jump Strip (All 26 letters scroll smoothly one by one) */}
        <View style={[styles.railContainer, isWide && styles.railContainerWide]}>
          <View style={styles.railHeaderRow}>
            <Text style={styles.railTitle}>🎈 Touch any letter (A to Z):</Text>
            <View style={[styles.railCurrentBadge, { backgroundColor: currentTheme.bgTag }]}>
              <Text style={[styles.railCurrentBadgeText, { color: currentTheme.dark }]}>
                ⭐ Selected: {ALPHABET[learnIndex].letter} is for {ALPHABET[learnIndex].word} {ALPHABET[learnIndex].emoji}
              </Text>
            </View>
          </View>

          <ScrollView
            ref={railScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={RAIL_ITEM_STEP}
            snapToAlignment="center"
            decelerationRate="fast"
            style={styles.railScrollView}
            contentContainerStyle={[
              styles.alphabetRail,
              { paddingHorizontal: railHorizontalPadding },
            ]}
            onScrollBeginDrag={() => {
              isUserScrollingRef.current = true;
              setIsAutoPlaying(false);
            }}
            onScrollEndDrag={handleScrollEnd}
            onMomentumScrollEnd={handleScrollEnd}
          >
            {ALPHABET.map((entry, idx) => {
              const isSelected = idx === learnIndex;
              const displayChar =
                caseMode === 'lowercase'
                  ? entry.lowercase
                  : caseMode === 'uppercase'
                  ? entry.letter
                  : `${entry.letter}${entry.lowercase}`;
              const isLast = idx === ALPHABET.length - 1;
              return (
                <Pressable
                  key={entry.letter}
                  accessibilityRole="button"
                  accessibilityLabel={`Letter ${entry.letter} is for ${entry.word}`}
                  onPress={() => handleJumpToLetter(idx)}
                  style={[
                    styles.railChip,
                    {
                      backgroundColor: isSelected ? currentTheme.main : candyColor(idx),
                      marginRight: isLast ? 0 : RAIL_CHIP_GAP,
                      borderColor: isSelected ? '#FFD700' : '#FFFFFF',
                    },
                    isSelected && styles.railChipSelected,
                  ]}
                >
                  {isSelected ? (
                    <Text style={styles.railChipCrown}>👑</Text>
                  ) : null}
                  <Text
                    style={[
                      styles.railChipText,
                      caseMode === 'both' && styles.railChipTextBoth,
                      isSelected && styles.railChipTextSelected,
                    ]}
                  >
                    {displayChar}
                  </Text>
                  <Text style={styles.railChipEmoji}>{entry.emoji}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Playful Round 1 Completion Celebration Card */}
        {isRound1Completed ? (
          <Animated.View
            entering={FadeInDown.duration(420).springify()}
            style={[styles.round1CelebrationCard, isWide && styles.round1CelebrationCardWide]}
          >
            {round1BurstKey > 0 ? <Burst burstKey={round1BurstKey} count={16} /> : null}
            <View style={styles.celebrationTrophyRow}>
              <Text style={styles.celebrationTrophyIcon}>🏆</Text>
              <Text style={styles.celebrationStarsIcon}>⭐⭐⭐</Text>
              <Text style={styles.celebrationTrophyIcon}>🎈</Text>
            </View>
            <Text style={styles.celebrationHeading}>🎉 Round 1 Complete! 🎉</Text>
            <Text style={styles.celebrationSubheading}>
              Wow! Amazing job! You explored all 26 letters! 🌟
            </Text>
            <View style={styles.celebrationDivider} />
            <Text style={styles.celebrationNextPrompt}>
              Are you ready for Round 2? Come on, let's play! 🚀
            </Text>
          </Animated.View>
        ) : null}

        {/* 3D Game Challenge Quest Banner for Round 2 */}
        <View style={[styles.bottomAction, isWide && styles.bottomActionWide]}>
          {/* Animated Bouncing Guide Indicator */}
          <Animated.View
            style={[
              styles.questGuideBubble,
              isRound1Completed && styles.questGuideBubbleCompleted,
              guideAnimatedStyle,
            ]}
          >
            <Text style={styles.questGuideBubbleIcon}>👉</Text>
            <Text style={styles.questGuideBubbleText}>
              {isRound1Completed
                ? 'To start Round 2, tap this button! 👇'
                : 'Ready for Round 2? Tap here! 👇'}
            </Text>
          </Animated.View>

          {/* Pulsing Container for Round 2 button */}
          <Animated.View style={[styles.questBannerWrap, pulseAnimatedStyle]}>
            {/* Animated Glowing Ring Halo */}
            <Animated.View
              style={[
                styles.questGlowHalo,
                isRound1Completed && styles.questGlowHaloCompleted,
                glowAnimatedStyle,
              ]}
              pointerEvents="none"
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="To start Round 2, tap this button"
              style={({ pressed }) => [
                styles.questBannerBtn,
                isRound1Completed && styles.questBannerBtnCompleted,
                pressed && styles.questBannerBtnPressed,
              ]}
              onPress={handleStartQuiz}
            >
              <View style={styles.questBannerContent}>
                <Animated.Text style={[styles.questGamepadIcon, iconAnimatedStyle]}>
                  {isRound1Completed ? '🚀' : '🎮'}
                </Animated.Text>
                <View style={styles.questTextGroup}>
                  <View style={styles.questBadgeRow}>
                    <View style={styles.questRoundBadge}>
                      <Text style={styles.questRoundBadgeText}>ROUND 2 CHALLENGE</Text>
                    </View>
                    {isRound1Completed ? (
                      <View style={styles.questUnlockedBadge}>
                        <Text style={styles.questUnlockedBadgeText}>READY! 🌟</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.questTitle}>
                    {isRound1Completed
                      ? 'Start Round 2: Pop the Letters! 🎯'
                      : 'Tap to Start! Play Round 2 Pop Quiz 🚀'}
                  </Text>
                  <Text style={styles.questSubtitle}>
                    Pop the matching bubbles & earn Gold Stars! ⭐⭐⭐
                  </Text>
                </View>

                {/* Friendly Speaker Button to hear instruction anytime */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="To start Round 2, tap this button"
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={({ pressed }) => [
                    styles.questSpeakerCircle,
                    pressed && styles.pressed,
                  ]}
                  onPress={(e) => {
                    e.stopPropagation();
                    speakRound2ButtonInstruction();
                  }}
                >
                  <Text style={styles.questSpeakerIcon}>🔊</Text>
                </Pressable>
              </View>
            </Pressable>
          </Animated.View>
        </View>
      </ScrollView>
    );
  };

  /* -------------------------------------------------------------------------- */
  /*                            Render: Round 2 (Pick)                          */
  /* -------------------------------------------------------------------------- */
  const renderRound2 = () => {
    if (!currentQuiz) return null;
    const targetDisplayChar =
      caseMode === 'lowercase'
        ? currentQuiz.target.lowercase
        : currentQuiz.target.letter;

    return (
      <ScrollView
        style={styles.round2Scroll}
        contentContainerStyle={[
          styles.round2ScrollContent,
          { width: '100%', maxWidth: contentMaxWidth },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {feedback ? (
          /* Prominent, Centered Celebration Feedback Card (All remaining letters hidden!) */
          <Animated.View
            key={`fb-${qIndex}`}
            entering={FadeInDown.duration(360).springify()}
            style={[styles.feedbackCenterCard, isWide && styles.feedbackCenterCardWide]}
          >
            {burstKey > 0 ? <GrandCelebrationConfetti burstKey={burstKey} count={42} /> : null}

            {/* Top Celebration Ribbon */}
            <View style={styles.feedbackCelebrationRibbon}>
              <Text style={styles.feedbackCelebrationText}>
                {feedback.line1}
              </Text>
            </View>

            {/* Giant 3D Hero Mascot & Letter Medallion */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Letter ${targetDisplayChar} for ${currentQuiz.target.word}`}
              onPress={() => {
                void playSound('tap');
                const cleanSentence = currentQuiz.target.sentence
                  .replace(/^[A-Z] is for [^.]+\.\s*/i, '')
                  .trim();
                void speak(
                  `Yes, correct! ${currentQuiz.target.letter} for ${currentQuiz.target.word}! ${cleanSentence || 'Great job!'}`,
                  { interrupt: true, pitch: 1.20, rate: 0.84 },
                );
              }}
              style={({ pressed }) => [
                styles.feedbackHeroMedallion,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.feedbackMedallionShine} />
              <Text style={styles.feedbackHeroEmoji}>{currentQuiz.target.emoji}</Text>
              <Text style={styles.feedbackHeroLetter}>{targetDisplayChar}</Text>
              <View style={styles.feedbackHearBadge}>
                <Text style={styles.feedbackHearText}>🔊 Tap to Replay</Text>
              </View>
            </Pressable>

            {/* Letter & Word Title */}
            <Text style={[styles.feedbackHeroWord, isWide && styles.feedbackHeroWordWide]}>
              {feedback.line2}
            </Text>

            {/* Full Spoken Voice Message Banner: Displays the complete sentence on screen */}
            <View style={styles.feedbackFullMessageBox}>
              <Text style={styles.feedbackFullMessageIcon}>🔊</Text>
              <Text style={styles.feedbackFullMessageText}>
                "{feedback.fullSpokenText || `Yes, correct! ${currentQuiz.target.letter} for ${currentQuiz.target.word}! ${getCleanSentence(currentQuiz.target)}`}"
              </Text>
            </View>

            {/* Phonics Storybook Ribbon */}
            <View style={styles.feedbackSentenceRibbon}>
              <Text style={styles.feedbackSentenceIcon}>📖</Text>
              <Text style={[styles.feedbackSentenceText, isWide && styles.feedbackSentenceTextWide]}>
                "{feedback.line3}"
              </Text>
            </View>

            {/* Points & Stars Praise Pill */}
            {feedback.line4 ? (
              <View style={styles.feedbackPointsPill}>
                <Text style={styles.feedbackPointsText}>
                  {feedback.line4}
                </Text>
              </View>
            ) : null}

            {/* Next Letter Teaser */}
            {feedback.line5 ? (
              <Text style={styles.feedbackNextPrompt}>
                {feedback.line5}
              </Text>
            ) : null}
          </Animated.View>
        ) : (
          /* Normal Quiz Question Mode: Prompt Row + Floating Bubbles */
          <>
            {/* Top 4-5 Line Question / Speech Bubble Box */}
            <View style={[styles.promptRow, isWide && styles.promptRowWide]}>
              <Pressable
                style={({ pressed }) => [
                  styles.speechBubble,
                  isWide && styles.speechBubbleWide,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  void playSound('tap');
                  speakRound2Prompt(currentQuiz);
                }}
                accessibilityRole="button"
                accessibilityLabel="Hear question again"
              >
                {/* Line 1: Header with Listen button */}
                <View style={styles.speechHeaderRow}>
                  <Text style={[styles.speechLine1, isWide && styles.speechLine1Wide]}>
                    Can you find the letter?
                  </Text>
                  <View style={styles.listenPill}>
                    <Text style={styles.listenPillText}>🔊 Listen</Text>
                  </View>
                </View>

                {/* Line 2: Letter & Word identification */}
                <Text style={[styles.speechLine2, isWide && styles.speechLine2Wide]}>
                  {targetDisplayChar} for {currentQuiz.target.word} {currentQuiz.target.emoji}
                </Text>

                {/* Line 3: Phonics Sound Hint */}
                <Text style={[styles.speechLine3, isWide && styles.speechLine3Wide]}>
                  Letter sound: "{currentQuiz.target.letter}" as in {currentQuiz.target.word}!
                </Text>

                {/* Line 4: Action instruction */}
                <Text style={[styles.speechLine4, isWide && styles.speechLine4Wide]}>
                  Tap the matching bubble below to pop it! 👇
                </Text>

                {/* Line 5: Encouragement / points goal */}
                <Text style={[styles.speechLine5, isWide && styles.speechLine5Wide]}>
                  Pop letter {targetDisplayChar} to score +10 stars! ⭐🎈
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.targetCard,
                  isWide && styles.targetCardWide,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  void playSound('tap');
                  speakRound2Prompt(currentQuiz);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Target letter ${targetDisplayChar}`}
              >
                <Text style={[styles.targetEmoji, isWide && styles.targetEmojiWide]}>{currentQuiz.target.emoji}</Text>
                <Text style={[styles.targetLetter, isWide && styles.targetLetterWide]}>{targetDisplayChar}</Text>
                <Text style={styles.targetHearIcon}>🔊</Text>
              </Pressable>
            </View>

            {/* Floating Letter Bubbles Grid (4-5 lines of floating bubbles) */}
            <View key={`grid-${qIndex}`} style={[styles.bubbleGrid, isWide && styles.bubbleGridWide]}>
              {currentQuiz.bubbles.map((bubble, index) => (
                <LetterBubble
                  key={bubble.id}
                  bubble={bubble}
                  color={candyColor(index + qIndex)}
                  phase={index + qIndex}
                  disabled={locked}
                  popped={poppedId === bubble.id}
                  burstKey={poppedId === bubble.id ? burstKey : 0}
                  shake={shakeId === bubble.id}
                  isWide={isWide}
                  onPress={() => handleBubblePress(bubble)}
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    );
  };

  return (
    <View style={[styles.root, isDark && styles.rootDark]}>
      <View
        style={[
          styles.mainLayout,
          {
            paddingTop: Math.max(insets.top, Platform.OS === 'web' ? 12 : 8),
            paddingBottom: Math.max(insets.bottom, Platform.OS === 'web' ? 12 : 10),
          },
        ]}
      >
        <DecorativeBackground />
        <LevelHud
          title={activeRound === 1 ? 'Level 1: Learn Letters' : 'Level 1: Pick Letters'}
          emoji="🔤"
          round={activeRound - 1}
          totalRounds={2}
          score={score}
          onExit={onExit}
          accent={KID.pink}
        />

        {activeRound === 1 ? renderRound1() : renderRound2()}
      </View>

      <RoundWelcomeModal
        visible={showRound1Welcome}
        roundNumber={1}
        totalRounds={2}
        levelTitle="Level 1: Alphabet Learn & Pop"
        roundTitle="Learn Letters A to Z!"
        roundSubtitle="Listen carefully to each letter and learn A is for Apple!"
        instructions={[
          {
            icon: '🔤',
            title: 'Learn Each Letter',
            desc: 'See big and small letters from A all the way to Z.',
          },
          {
            icon: '🍎',
            title: 'A is for Apple',
            desc: 'Discover fun words and colorful pictures for every letter.',
          },
          {
            icon: '🔊',
            title: 'Listen & Repeat',
            desc: 'Tap any letter or audio button to hear phonics sounds!',
          },
        ]}
        spokenPrompt="Welcome to Level 1! Welcome to Round 1! Learn the alphabet from A to Z! A is for Apple! Tap the button to start!"
        onStart={handleStartRound1FromModal}
        accentColor="#00C853"
      />

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={2}
        levelTitle="Level 1: Alphabet Learn & Pop"
        roundTitle="Pop the Matching Letters!"
        roundSubtitle="Listen carefully to each letter and pop the matching bubbles!"
        instructions={[
          {
            icon: '👂',
            title: 'Listen Carefully',
            desc: 'Hear the target letter and its fun phonics word.',
          },
          {
            icon: '🔍',
            title: 'Find the Matching Letter',
            desc: 'Look through all the floating letter bubbles on screen.',
          },
          {
            icon: '🎉',
            title: 'Pop & Celebrate!',
            desc: 'Tap the matching bubble to pop it with huge confetti & score stars!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Can you find and pop the matching letters? Listen to the prompt, tap the correct floating bubble, and pop your way to victory! Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#FF2A6D"
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Letter Bubble                               */
/* -------------------------------------------------------------------------- */

type LetterBubbleProps = {
  bubble: BubbleSpec;
  color: string;
  phase: number;
  disabled: boolean;
  popped: boolean;
  burstKey: number;
  shake: boolean;
  isWide?: boolean;
  onPress: () => void;
};

function LetterBubble({
  bubble,
  color,
  phase,
  disabled,
  popped,
  burstKey,
  shake,
  isWide = false,
  onPress,
}: LetterBubbleProps) {
  const bob = useSharedValue(0);
  const sway = useSharedValue(0);
  const wiggle = useSharedValue(0);
  const pop = useSharedValue(0);

  useEffect(() => {
    startFloating(bob, sway);
    return () => stopFloating(bob, sway);
  }, [bob, sway]);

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
      { scale: popped ? 1 + pop.value * 0.5 : 1 },
    ],
  }));

  return (
    <View style={[styles.bubbleSlot, isWide && styles.bubbleSlotWide]}>
      <Animated.View style={[styles.bubbleFill, isWide && styles.bubbleFillWide, bubbleStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Letter ${bubble.display}`}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => [
            styles.bubble,
            isWide && styles.bubbleWide,
            { backgroundColor: color },
            pressed && !disabled ? styles.bubblePressed : null,
          ]}
        >
          <View style={[styles.bubbleShine, isWide && styles.bubbleShineWide]} />
          <Text style={[styles.bubbleLetter, isWide && styles.bubbleLetterWide]}>{bubble.display}</Text>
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
    width: '100%',
    height: '100%',
    backgroundColor: 'transparent',
    overflow: 'hidden',
    position: 'relative',
  },
  mainLayout: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  rootDark: {
    backgroundColor: 'transparent',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },

  /* Whimsical Ambient Background Elements */
  bgBubble: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.25,
  },
  bgSticker: {
    position: 'absolute',
    opacity: 0.55,
    userSelect: 'none' as any,
  },
  bgCloudLeft: {
    top: 40,
    left: 15,
    fontSize: 28,
  },
  bgCloudRight: {
    top: 50,
    right: 20,
    fontSize: 30,
  },
  bgStar1: {
    top: 130,
    left: '8%',
    fontSize: 20,
  },
  bgStar2: {
    top: 150,
    right: '8%',
    fontSize: 22,
  },
  bgStar3: {
    bottom: 120,
    left: '7%',
    fontSize: 24,
  },
  bgRainbow: {
    bottom: 90,
    right: '8%',
    fontSize: 30,
  },
  bgBalloon: {
    top: '38%',
    right: '4%',
    fontSize: 26,
  },

  roundScroll: {
    flex: 1,
    width: '100%',
  },
  roundScrollContent: {
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  round2Scroll: {
    flex: 1,
    width: '100%',
  },
  round2ScrollContent: {
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingBottom: 28,
  },

  // Case selector row: Glossy 3D Island Stepping Pills
  caseModeRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 10,
  },
  casePill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  casePillActive: {
    backgroundColor: '#00E676',
    borderColor: '#B9F6CA',
    borderBottomWidth: 4,
    borderBottomColor: '#00A344',
    shadowColor: '#00E676',
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 5,
  },
  casePillText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#78350F',
  },
  casePillTextActive: {
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },

  // Main Learning Section - Displayed directly on island
  learnCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignItems: 'center',
    position: 'relative',
  },
  // Hero "A is for Apple" Sentence Card (Clear letter + word recognition)
  heroSentenceCard: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 22,
    borderWidth: 2.5,
    borderBottomWidth: 5,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  heroSentenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  heroSentenceLetterBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 3,
    elevation: 3,
  },
  heroSentenceLetterChar: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 30,
  },
  heroSentenceConnectorWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  heroSentenceConnector: {
    fontSize: 19,
    fontWeight: '900',
    color: '#37474F',
    letterSpacing: 0.3,
  },
  heroSentenceSparkle: {
    fontSize: 14,
  },
  heroSentenceWordBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 3.5,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  heroSentenceEmoji: {
    fontSize: 24,
  },
  heroSentenceWord: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.4,
  },

  // Direct Letter Display (No box)
  letterBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
    position: 'relative',
  },
  letterBlockWide: {
    paddingVertical: 10,
  },
  letterBlockPressed: {
    transform: [{ scale: 0.95 }],
  },
  letterGlyph: {
    fontSize: 78,
    lineHeight: 88,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 2,
    textShadowColor: 'rgba(255, 255, 255, 0.95)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  letterGlyphWide: {
    fontSize: 92,
    lineHeight: 102,
  },
  tapToHearBadge: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FFE082',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  tapToHearText: {
    fontSize: 11,
    fontWeight: '800',
  },

  // Phonics Artwork & Word Medallion
  phonicsArtworkWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    paddingHorizontal: 8,
  },
  emojiMedallion: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFDE7',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  phonicsEmoji: {
    fontSize: 48,
  },
  phonicsEmojiWide: {
    fontSize: 58,
  },
  wordBadgeContainer: {
    justifyContent: 'center',
  },
  phonicsWord: {
    fontSize: 27,
    fontWeight: '900',
    color: '#263238',
  },
  phonicsWordWide: {
    fontSize: 34,
  },
  phonicsWordInitial: {
    fontSize: 32,
    fontWeight: '900',
  },
  phonicsWordName: {
    color: '#37474F',
    fontWeight: '900',
  },
  wordPhonicsTag: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 3,
    alignSelf: 'flex-start',
  },
  wordPhonicsTagText: {
    fontSize: 11,
    fontWeight: '800',
  },

  // Storybook Sentence Ribbon
  sentenceWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: '#FFFDE7', // Warm parchment
    marginTop: 12,
    borderWidth: 2,
    borderColor: '#FFE082',
    borderStyle: 'dashed',
  },
  sentenceWrapWide: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 14,
  },
  sentenceIcon: {
    fontSize: 22,
  },
  phonicsSentence: {
    flex: 1,
    fontSize: 15.5,
    lineHeight: 22,
    fontWeight: '800',
    color: '#4E342E',
    textAlign: 'center',
  },
  phonicsSentenceWide: {
    fontSize: 18,
    lineHeight: 25,
  },

  // Big Tactile 3D Candy Audio Button
  heroAudioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderBottomWidth: 5,
    marginTop: 14,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  heroAudioButtonWide: {
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  heroAudioButtonPressed: {
    transform: [{ translateY: 3 }],
    borderBottomWidth: 2,
  },
  heroAudioIcon: {
    fontSize: 22,
  },
  heroAudioText: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  heroAudioTextWide: {
    fontSize: 17,
  },

  // Navigation row (Arcade 3D buttons)
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 16,
    gap: 8,
  },
  navRowWide: {
    marginTop: 20,
    gap: 12,
  },
  navBtnPrev: {
    flex: 1,
    backgroundColor: '#FF9100', // Tangerine Orange
    borderBottomWidth: 4,
    borderBottomColor: '#E65100',
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF9100',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  navBtnNext: {
    flex: 1,
    backgroundColor: '#00E676', // Emerald Green
    borderBottomWidth: 4,
    borderBottomColor: '#00B248',
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00E676',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  navBtnComplete: {
    flex: 1.35,
    backgroundColor: '#FF2A6D',
    borderBottomWidth: 4,
    borderBottomColor: '#C2185B',
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF2A6D',
    shadowOpacity: 0.45,
    shadowRadius: 6,
    elevation: 4,
  },
  navBtnWide: {
    paddingVertical: 13,
    borderRadius: 18,
  },
  navBtnPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  navBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: 0.3,
  },
  navBtnTextWide: {
    fontSize: 15.5,
  },
  autoPlayBtn: {
    flex: 1.15,
    backgroundColor: '#FFD54F', // Sunshine Gold
    borderBottomWidth: 4,
    borderBottomColor: '#FFA000',
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFD54F',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  autoPlayBtnActive: {
    backgroundColor: '#FF2A6D', // Active Strawberry Pink
    borderBottomColor: '#C2185B',
    shadowColor: '#FF2A6D',
  },
  autoPlayBtnWide: {
    paddingVertical: 13,
    borderRadius: 18,
  },
  autoPlayBtnText: {
    color: '#5D4037',
    fontWeight: '900',
    fontSize: 13.5,
  },
  autoPlayBtnTextActive: {
    color: '#FFFFFF',
  },

  // Progress Bar & Tracker
  progressContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 14,
  },
  progressBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#F3E5F5',
    marginBottom: 6,
  },
  progressBadgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#7B1FA2',
  },
  progressTrack: {
    width: '92%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },

  // 26-Letter quick rail
  railContainer: {
    width: '100%',
    maxWidth: 420,
    marginTop: 12,
    marginBottom: 8,
  },
  railContainerWide: {
    maxWidth: 640,
    marginTop: 16,
  },
  railHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  railTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#4A148C',
  },
  railCurrentBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  railCurrentBadgeText: {
    fontSize: 12,
    fontWeight: '900',
  },
  railScrollView: {
    width: '100%',
    flexGrow: 0,
  },
  alphabetRail: {
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  railChip: {
    width: 48,
    height: 54,
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    position: 'relative',
    paddingVertical: 2,
  },
  railChipSelected: {
    borderWidth: 3.5,
    transform: [{ scale: 1.2 }],
    shadowOpacity: 0.35,
    shadowRadius: 7,
    elevation: 7,
  },
  railChipCrown: {
    position: 'absolute',
    top: -12,
    fontSize: 13,
  },
  railChipText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  railChipTextBoth: {
    fontSize: 14,
  },
  railChipTextSelected: {
    color: '#FFFFFF',
  },
  railChipEmoji: {
    fontSize: 12,
    marginTop: -1,
  },

  // Round 1 Completion Celebration Card
  round1CelebrationCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#FFD700',
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 8,
    shadowColor: '#FFB300',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  round1CelebrationCardWide: {
    maxWidth: 640,
    paddingVertical: 18,
    paddingHorizontal: 22,
  },
  celebrationTrophyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  celebrationTrophyIcon: {
    fontSize: 28,
  },
  celebrationStarsIcon: {
    fontSize: 20,
    letterSpacing: 2,
  },
  celebrationHeading: {
    fontSize: 18,
    fontWeight: '900',
    color: '#D81B60',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  celebrationSubheading: {
    fontSize: 13,
    fontWeight: '800',
    color: '#37474F',
    textAlign: 'center',
    marginTop: 3,
  },
  celebrationDivider: {
    width: '80%',
    height: 2,
    backgroundColor: '#FFE082',
    marginVertical: 6,
    borderRadius: 1,
  },
  celebrationNextPrompt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#7B1FA2',
    textAlign: 'center',
  },

  // 3D Game Challenge Quest Banner for Round 2
  bottomAction: {
    width: '100%',
    maxWidth: 420,
    marginTop: 8,
    marginBottom: 12,
  },
  bottomActionWide: {
    maxWidth: 640,
    marginTop: 14,
  },
  questGuideBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 6,
    backgroundColor: '#FFF9C4',
    borderWidth: 2,
    borderColor: '#FBC02D',
    borderRadius: 16,
    paddingVertical: 5,
    paddingHorizontal: 12,
    marginBottom: 8,
    shadowColor: '#F57F17',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  questGuideBubbleCompleted: {
    backgroundColor: '#FFE082',
    borderColor: '#FFA000',
  },
  questGuideBubbleIcon: {
    fontSize: 16,
  },
  questGuideBubbleText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#E65100',
    letterSpacing: 0.2,
  },
  questBannerWrap: {
    width: '100%',
    position: 'relative',
  },
  questGlowHalo: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 26,
    borderWidth: 3.5,
    borderColor: '#00E676',
    backgroundColor: 'rgba(0, 230, 118, 0.12)',
  },
  questGlowHaloCompleted: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.16)',
  },
  questBannerBtn: {
    width: '100%',
    borderRadius: 22,
    backgroundColor: '#FF2A6D', // Vibrant Pink / Ruby
    borderWidth: 3,
    borderColor: '#FF80AB',
    borderBottomWidth: 6,
    borderBottomColor: '#C2185B',
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#FF2A6D',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  questBannerBtnCompleted: {
    backgroundColor: '#E91E63',
    borderColor: '#FFD700',
    borderBottomColor: '#AD1457',
    shadowColor: '#FFD700',
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  questBannerBtnPressed: {
    transform: [{ translateY: 3 }],
    borderBottomWidth: 3,
  },
  questBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  questGamepadIcon: {
    fontSize: 30,
  },
  questTextGroup: {
    flex: 1,
  },
  questBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  questRoundBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  questRoundBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  questUnlockedBadge: {
    backgroundColor: '#FFEB3B',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  questUnlockedBadgeText: {
    color: '#E65100',
    fontSize: 10,
    fontWeight: '900',
  },
  questTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  questSubtitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFF9C4',
    marginTop: 2,
  },
  questSpeakerCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FFE082',
    borderBottomWidth: 3.5,
    borderBottomColor: '#FFA000',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  questSpeakerIcon: {
    fontSize: 20,
  },

  // Round 2 styles
  promptRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 440,
    marginBottom: 14,
    marginTop: 6,
  },
  promptRowWide: {
    maxWidth: 640,
  },
  speechBubble: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 3,
    borderBottomWidth: 5.5,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    marginRight: 10,
    justifyContent: 'space-between',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  speechBubbleWide: {
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  speechHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 4,
  },
  listenPill: {
    backgroundColor: '#EDE7F6',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: '#B388FF',
  },
  listenPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#651FFF',
  },
  speechLine1: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1A237E',
  },
  speechLine1Success: {
    fontSize: 16,
    fontWeight: '900',
    color: '#2E7D32',
  },
  speechLine1Wide: {
    fontSize: 16,
  },
  speechLine2: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FF2A6D',
    marginVertical: 2,
  },
  speechLine2Wide: {
    fontSize: 21,
  },
  speechLine3: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#4A148C',
    marginVertical: 1,
  },
  speechLine3Wide: {
    fontSize: 15.5,
  },
  speechLine4: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#00897B',
    marginVertical: 1,
  },
  speechLine4Wide: {
    fontSize: 14,
  },
  speechLine5: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#7B1FA2',
    marginTop: 2,
  },
  speechLine5Wide: {
    fontSize: 13,
  },
  targetCard: {
    minWidth: 88,
    minHeight: 118,
    borderRadius: 24,
    backgroundColor: '#FF2A6D',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3.5,
    borderColor: '#FFD700',
    borderBottomWidth: 6,
    borderBottomColor: '#C2185B',
    shadowColor: '#FF2A6D',
    shadowOpacity: 0.35,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
    paddingHorizontal: 8,
    position: 'relative',
  },
  targetCardWide: {
    minWidth: 110,
    minHeight: 130,
  },
  targetHearIcon: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    fontSize: 12,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: '#FF2A6D',
    overflow: 'hidden',
  },
  targetCardSuccess: {
    backgroundColor: '#00E676',
    borderColor: '#FFEB3B',
    borderBottomColor: '#00B248',
  },
  targetEmoji: {
    fontSize: 28,
    lineHeight: 32,
  },
  targetEmojiWide: {
    fontSize: 34,
    lineHeight: 38,
  },
  targetLetter: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 38,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 3,
  },
  targetLetterWide: {
    fontSize: 42,
    lineHeight: 46,
  },
  bubbleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    width: '100%',
    maxWidth: 440,
  },
  bubbleGridWide: {
    maxWidth: 640,
  },
  bubbleSlot: {
    width: '33.33%',
    height: 98,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleSlotWide: {
    height: 118,
  },
  bubbleFill: {
    width: 86,
    height: 86,
  },
  bubbleFillWide: {
    width: 104,
    height: 104,
  },
  bubble: {
    width: 86,
    height: 86,
    borderRadius: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomWidth: 6,
    borderBottomColor: 'rgba(0, 0, 0, 0.15)',
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  bubbleWide: {
    width: 104,
    height: 104,
    borderRadius: 52,
  },
  bubblePressed: {
    transform: [{ scale: 0.93 }],
  },
  bubbleShine: {
    position: 'absolute',
    top: 7,
    left: 14,
    width: 18,
    height: 9,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    transform: [{ rotate: '-35deg' }],
  },
  bubbleShineWide: {
    top: 9,
    left: 18,
    width: 22,
    height: 11,
    borderRadius: 6,
  },
  bubbleLetter: {
    fontSize: 38,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 3,
  },
  bubbleLetterWide: {
    fontSize: 48,
  },
  /* Prominent Centered Celebration Feedback Card */
  feedbackCenterCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    borderWidth: 4,
    borderColor: '#00E676', // Emerald Green Victory Border
    borderBottomWidth: 8,
    borderBottomColor: '#00B248',
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    marginBottom: 20,
    shadowColor: '#00E676',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  feedbackCenterCardWide: {
    maxWidth: 580,
    paddingVertical: 32,
    paddingHorizontal: 30,
    borderRadius: 40,
  },
  feedbackCelebrationRibbon: {
    backgroundColor: '#E8F5E9',
    borderColor: '#81C784',
    borderWidth: 2,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 8,
    marginBottom: 16,
  },
  feedbackCelebrationText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1B5E20',
    textAlign: 'center',
  },
  feedbackHeroMedallion: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FF2A6D',
    borderWidth: 5,
    borderColor: '#FFD700', // Golden Victory Ring
    borderBottomWidth: 8,
    borderBottomColor: '#C2185B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    position: 'relative',
    shadowColor: '#FF2A6D',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  feedbackMedallionShine: {
    position: 'absolute',
    top: 10,
    left: 18,
    width: 28,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    transform: [{ rotate: '-30deg' }],
  },
  feedbackHeroEmoji: {
    fontSize: 44,
    lineHeight: 48,
  },
  feedbackHeroLetter: {
    fontSize: 38,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 42,
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 3,
  },
  feedbackHearBadge: {
    position: 'absolute',
    bottom: -6,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1.5,
    borderColor: '#FF2A6D',
  },
  feedbackHearText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#C2185B',
  },
  feedbackHeroWord: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FF2A6D',
    textAlign: 'center',
    marginBottom: 10,
  },
  feedbackHeroWordWide: {
    fontSize: 32,
  },
  feedbackFullMessageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: '#E8F5E9',
    borderWidth: 2,
    borderColor: '#81C784',
    marginBottom: 10,
  },
  feedbackFullMessageIcon: {
    fontSize: 20,
  },
  feedbackFullMessageText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '900',
    color: '#1B5E20',
    textAlign: 'center',
  },
  feedbackSentenceRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: '#FFFDE7',
    borderWidth: 2,
    borderColor: '#FFE082',
    borderStyle: 'dashed',
    marginBottom: 12,
  },
  feedbackSentenceIcon: {
    fontSize: 22,
  },
  feedbackSentenceText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    color: '#4E342E',
    textAlign: 'center',
  },
  feedbackSentenceTextWide: {
    fontSize: 18,
    lineHeight: 25,
  },
  feedbackPointsPill: {
    backgroundColor: '#E0F2F1',
    borderColor: '#4DB6AC',
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginBottom: 8,
  },
  feedbackPointsText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#00695C',
    textAlign: 'center',
  },
  feedbackNextPrompt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#7B1FA2',
    textAlign: 'center',
    marginTop: 4,
  },

  // Responsive wide-screen variants
  caseModeRowWide: {
    marginTop: 12,
    marginBottom: 14,
  },
  learnCardWide: {
    maxWidth: 640,
    padding: 24,
    borderRadius: 36,
  },
  autoPlayBtnTextWide: {
    fontSize: 15,
  },
});
