/**
 * FunLearn Kids — Level 7: Safari Sounds.
 *
 * An animal & bird discovery safari with a listening quiz:
 *
 * 1. **Discovery mode** — ten cartoon cards (dog, cat, cow, lion, elephant,
 *    monkey, duck, parrot, owl, peacock). Tapping a card says its name and its
 *    call, with an on-screen explanation: "This is a cow. A cow says moo!"
 * 2. **"Guess Who Said That!"** — finishing quiz: the safari guide calls out a
 *    sound ("Moo! Moo! Who said that?") and the child taps the right animal.
 *    Correct picks earn a colourful victory ring and sparkles.
 *
 * 5 quiz rounds, celebratory sounds and the standard `onComplete(stars, score)`
 * star reward.
 */

import { useCallback, useEffect, useState } from 'react';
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

interface SafariAnimal {
  name: string;
  emoji: string;
  /** The animal's call, spelled out so text-to-speech can voice it. */
  sound: string;
  funFact: string;
}

const SAFARI_ANIMALS: SafariAnimal[] = [
  {
    name: 'Dog',
    emoji: '🐶',
    sound: 'Woof woof!',
    funFact: 'Dogs wag their tails when they are happy.',
  },
  {
    name: 'Cat',
    emoji: '🐱',
    sound: 'Meow!',
    funFact: 'Cats purr when they feel calm and safe.',
  },
  {
    name: 'Cow',
    emoji: '🐮',
    sound: 'Moo!',
    funFact: 'Cows eat grass and give us milk.',
  },
  {
    name: 'Lion',
    emoji: '🦁',
    sound: 'Roar!',
    funFact: 'Lions are the kings of the savanna.',
  },
  {
    name: 'Elephant',
    emoji: '🐘',
    sound: 'Pawoo!',
    funFact: 'Elephants have long trunks and big ears.',
  },
  {
    name: 'Monkey',
    emoji: '🐵',
    sound: 'Ooh ooh, ah ah!',
    funFact: 'Monkeys love to swing from tree to tree.',
  },
  {
    name: 'Duck',
    emoji: '🦆',
    sound: 'Quack quack!',
    funFact: 'Ducks love to paddle in the water.',
  },
  {
    name: 'Parrot',
    emoji: '🦜',
    sound: 'Squawk!',
    funFact: 'Parrots can copy the words we say.',
  },
  {
    name: 'Owl',
    emoji: '🦉',
    sound: 'Hoo hoo!',
    funFact: 'Owls wake up at night and see in the dark.',
  },
  {
    name: 'Peacock',
    emoji: '🦚',
    sound: 'May-awe!',
    funFact: 'Peacocks show off beautiful feather fans.',
  },
];

/** Quick lookup by name for the quiz explainers. */
const ANIMALS_BY_NAME = new Map(SAFARI_ANIMALS.map((animal) => [animal.name, animal]));

function animalByName(name: string): SafariAnimal {
  return ANIMALS_BY_NAME.get(name) ?? SAFARI_ANIMALS[0];
}

interface QuizRound {
  answer: string;
  candidates: string[];
}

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

function buildQuizRounds(): QuizRound[] {
  const allNames = SAFARI_ANIMALS.map((animal) => animal.name);
  const answers = shuffle(allNames).slice(0, 5);
  return answers.map((answer) => {
    const decoys = shuffle(allNames.filter((name) => name !== answer)).slice(0, 3);
    return { answer, candidates: shuffle([answer, ...decoys]) };
  });
}

export type Level7SafariSoundsProps = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type Phase = 'discovery' | 'quiz';

const TOTAL_ROUNDS = 5;

/* -------------------------------------------------------------------------- */
/*                              Animation helpers                             */
/*                                                                            */
/* Shared values are mutated only inside these module-level helpers so the    */
/* component hooks stay free of imperative writes (React 19 immutability).    */
/* -------------------------------------------------------------------------- */

function popBounce(scale: SharedValue<number>): void {
  'worklet';
  scale.value = withSequence(
    withSpring(1.15, { damping: 4, stiffness: 300 }),
    withSpring(1, { damping: 8 }),
  );
}

function wiggleRotate(rotate: SharedValue<number>): void {
  'worklet';
  rotate.value = withSequence(
    withTiming(-10, { duration: 90 }),
    withTiming(10, { duration: 90 }),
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

/** Colourful ring that appears around the animal who "said that". */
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

interface AnimalCardProps {
  animal: SafariAnimal;
  explored: boolean;
  isWinner: boolean;
  isWrong: boolean;
  size: 'discovery' | 'quiz';
  onPress: () => void;
}

/** A safari card. In discovery mode explored cards get a happy green tint. */
function AnimalCard({
  animal,
  explored,
  isWinner,
  isWrong,
  size,
  onPress,
}: AnimalCardProps) {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  const isDiscovery = size === 'discovery';

  useEffect(() => {
    if (isWrong) {
      wiggleRotate(rotate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- wobble exactly when marked wrong
  }, [isWrong]);

  return (
    <Animated.View
      style={[
        style,
        isDiscovery ? styles.discoveryCardWrap : styles.quizCardWrap,
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${animal.name}. Tap to hear about the ${animal.name}.`}
        onPress={() => {
          popBounce(scale);
          onPress();
        }}
        style={({ pressed }) => [
          styles.card,
          isDiscovery ? styles.discoveryCard : styles.quizCard,
          explored && isDiscovery && styles.cardExplored,
          pressed && styles.pressed,
          isWinner && styles.cardWinner,
        ]}>
        {isWinner ? <VictoryRing /> : null}
        <Text style={isDiscovery ? styles.discoveryEmoji : styles.quizEmoji}>
          {animal.emoji}
        </Text>
        <Text style={styles.cardName} numberOfLines={1}>
          {animal.name}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Main component                                */
/* -------------------------------------------------------------------------- */

export default function Level7SafariSounds({
  onComplete,
  onExit,
}: Level7SafariSoundsProps) {
  const insets = useSafeAreaInsets();
  const schedule = useGameTimers();

  const [phase, setPhase] = useState<Phase>('discovery');
  const [exploredIds, setExploredIds] = useState<string[]>([]);
  const [lastInfo, setLastInfo] = useState<SafariAnimal | null>(null);
  const [quizRounds, setQuizRounds] = useState<QuizRound[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [wrongName, setWrongName] = useState<string | null>(null);
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [score, setScore] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentRound = phase === 'quiz' ? quizRounds[roundIndex] ?? null : null;

  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  // Safari instructions after Level 7 welcome greeting
  useEffect(() => {
    schedule(() => {
      void speak(
        'Tap every animal to hear its name and its sound!',
        { interrupt: true },
      );
    }, 500);
  }, [schedule]);

  // Quiz round voice-over: the call sound, then "Who said that?".
  useEffect(() => {
    if (phase !== 'quiz' || !currentRound || showRound2Welcome) {
      return;
    }
    playSound('pop');
    const animal = animalByName(currentRound.answer);
    const prompt = `${animal.sound} ${animal.sound} Who said that?`;
    if (roundIndex === 0) {
      void speak('Guess Who Said That! Listen carefully and tap the right animal!', {
        interrupt: true,
      });
      schedule(() => void speak(prompt, { interrupt: true }), 1200);
    } else {
      schedule(() => void speak(prompt, { interrupt: true }), 200);
    }
  }, [phase, roundIndex, currentRound, showRound2Welcome, schedule]);

  /** Discovery mode: say the name + the call + a fun fact. */
  const handleDiscover = useCallback(
    (animal: SafariAnimal) => {
      playSound('pop');
      setLastInfo(animal);
      setExploredIds((prev) =>
        prev.includes(animal.name) ? prev : [...prev, animal.name],
      );
      void speak(
        `This is a ${animal.name}. A ${animal.name.toLowerCase()} says ${animal.sound}`,
        { interrupt: true },
      );
      schedule(() => void speak(animal.funFact, { interrupt: true }), 3000);
    },
    [schedule],
  );

  const startQuiz = useCallback(() => {
    setQuizRounds(buildQuizRounds());
    setRoundIndex(0);
    setFeedback('none');
    setWinnerName(null);
    setWrongName(null);
    setPhase('quiz');
    setShowRound2Welcome(true);
    playSound('star');
  }, []);

  const handleStartRound2FromModal = useCallback(() => {
    setShowRound2Welcome(false);
    playSound('pop');
    if (quizRounds[0]) {
      const animal = animalByName(quizRounds[0].answer);
      const prompt = `${animal.sound} ${animal.sound} Who said that?`;
      schedule(() => void speak(prompt, { interrupt: true }), 300);
    }
  }, [quizRounds, schedule]);

  /** Finish the level: celebrate, then hand the result to the parent. */
  const handleFinish = useCallback(
    (finalScore: number) => {
      setFinished(true);
      playSound('unlock');
      playCelebration();
      void speak('Hooray! What amazing ears! You know every safari sound!', {
        interrupt: true,
      });
      schedule(() => onComplete(starsForScore(finalScore), clampScore(finalScore)), 1400);
    },
    [onComplete, schedule],
  );

  /** Quiz mode: pick the animal that made the sound. */
  const handleQuizPick = useCallback(
    (pickedName: string) => {
      if (!currentRound || feedback !== 'none' || finished) {
        return;
      }
      const picked = animalByName(pickedName);

      if (pickedName === currentRound.answer) {
        const answerAnimal = animalByName(currentRound.answer);
        const nextCorrect = correctCount + 1;
        const nextScore = Math.round((nextCorrect / TOTAL_ROUNDS) * 100);
        setWinnerName(pickedName);
        setFeedback('correct');
        setAttempt((prev) => prev + 1);
        setCorrectCount(nextCorrect);
        setScore(clampScore(nextScore));
        playSound('celebrate');

        let safariAdvanced = false;
        const advanceSafariRound = () => {
          if (safariAdvanced) return;
          safariAdvanced = true;
          if (roundIndex + 1 >= TOTAL_ROUNDS) {
            handleFinish(nextScore);
            return;
          }
          setFeedback('none');
          setWinnerName(null);
          setRoundIndex((prev) => prev + 1);
        };

        void speak(
          `Woohoo! Yes! The ${answerAnimal.name.toLowerCase()} says ${answerAnimal.sound}! Great listening!`,
          {
            interrupt: true,
            pitch: 1.15,
            onDone: () => {
              setTimeout(advanceSafariRound, 600);
            },
          },
        );
        schedule(advanceSafariRound, 3800);
      } else {
        setWrongName(pickedName);
        setFeedback('wrong');
        playAnswerFeedback(false);
        void speak(
          `That is the ${picked.name.toLowerCase()}. Listen one more time!`,
          { interrupt: true },
        );
        schedule(() => {
          const answerAnimal = animalByName(currentRound.answer);
          void speak(`${answerAnimal.sound} Who said that?`, { interrupt: true });
          setFeedback('none');
          setWrongName(null);
        }, 2300);
      }
    },
    [correctCount, currentRound, feedback, finished, handleFinish, roundIndex, schedule],
  );

  const restart = useCallback(() => {
    setPhase('discovery');
    setExploredIds([]);
    setLastInfo(null);
    setQuizRounds([]);
    setRoundIndex(0);
    setFeedback('none');
    setWinnerName(null);
    setWrongName(null);
    setCorrectCount(0);
    setScore(0);
    setFinished(false);
    playSound('whoosh');
    void speak('Safari again! Tap the animals!', { interrupt: true });
  }, []);

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 12 },
      ]}>
      <LevelHud
        title="Level 7: Safari Sounds"
        emoji="🦁"
        round={phase === 'discovery' ? 0 : roundIndex}
        totalRounds={phase === 'discovery' ? 1 : TOTAL_ROUNDS}
        score={score}
        onExit={onExit}
        accent={phase === 'discovery' ? '#7CB342' : '#8E24AA'}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {phase === 'discovery' ? (
          <>
            <View style={styles.promptCard}>
              <Text style={styles.promptBig}>🐾 Tap an animal to hear its sound!</Text>
            </View>

            <View style={[styles.discoveryGrid, styles.gridSpacing]}>
              {SAFARI_ANIMALS.map((animal) => (
                <AnimalCard
                  key={animal.name}
                  animal={animal}
                  explored={exploredIds.includes(animal.name)}
                  isWinner={false}
                  isWrong={false}
                  size="discovery"
                  onPress={() => handleDiscover(animal)}
                />
              ))}
            </View>

            {lastInfo ? (
              <View style={styles.infoBanner}>
                <Text style={styles.infoEmoji}>{lastInfo.emoji}</Text>
                <View style={styles.infoBody}>
                  <Text style={styles.infoText}>
                    This is a {lastInfo.name}. A {lastInfo.name.toLowerCase()} says{' '}
                    {lastInfo.sound}
                  </Text>
                  <Text style={styles.infoFact}>💡 {lastInfo.funFact}</Text>
                </View>
              </View>
            ) : (
              <Text style={styles.exploreHint}>
                Explore all {SAFARI_ANIMALS.length} friends! 🌿
              </Text>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start the Guess Who Said That quiz"
              onPress={startQuiz}
              style={({ pressed }) => [styles.quizButton, pressed && styles.pressed]}>
              <Text style={styles.quizButtonText}>
                🎧 Guess Who Said That! ({exploredIds.length}/10 explored)
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Restart the safari from the beginning"
              onPress={restart}
              style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}>
              <Text style={styles.resetButtonText}>🔁 Restart Safari</Text>
            </Pressable>
          </>
        ) : null}

        {phase === 'quiz' && currentRound ? (
          <>
            <Animated.View key={`prompt-${roundIndex}`} entering={FadeInDown}>
              <View style={[styles.promptCard, styles.quizPromptCard]}>
                <Text style={styles.soundQuestion}>🔊 ??? said:</Text>
                <Text style={styles.soundText}>
                  “{animalByName(currentRound.answer).sound}”
                </Text>
                <Text style={styles.promptBig}>Who said that?</Text>
              </View>
            </Animated.View>

            <View style={styles.quizGridHost}>
              <View style={[styles.quizGrid, styles.gridSpacing]}>
                {currentRound.candidates.map((name) => {
                  const animal = ANIMALS_BY_NAME.get(name);
                  if (!animal) {
                    return null;
                  }
                  return (
                    <AnimalCard
                      key={name}
                      animal={animal}
                      explored={false}
                      isWinner={winnerName === name}
                      isWrong={wrongName === name}
                      size="quiz"
                      onPress={() => handleQuizPick(name)}
                    />
                  );
                })}
              </View>
              {feedback === 'correct' ? (
                <GrandCelebrationConfetti burstKey={`${roundIndex}-${attempt}`} count={40} />
              ) : null}
            </View>

            {feedback === 'wrong' ? (
              <Text style={styles.wrongHint}>Listen again and try! 👂</Text>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={2}
        levelTitle="Level 7: Safari Sounds"
        roundTitle="Guess Who Said That!"
        roundSubtitle="Listen carefully to each animal call and tap who made the sound!"
        instructions={[
          {
            icon: '👂',
            title: 'Listen to the Call',
            desc: 'Hear the unique sound made by a safari animal.',
          },
          {
            icon: '🦁',
            title: 'Identify the Animal',
            desc: 'Look through the animal cards and find who said it.',
          },
          {
            icon: '🎉',
            title: 'Celebrate with Confetti!',
            desc: 'Tap the correct animal to trigger colorful celebrations and earn stars!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Guess Who Said That! Listen closely to the animal call, and tap the animal who made the sound to win stars and celebrate! Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#7CB342"
      />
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
  quizPromptCard: {
    borderColor: '#BA68C8',
  },
  promptBig: {
    fontSize: 20,
    fontWeight: '900',
    color: '#33691E',
    textAlign: 'center',
  },
  soundQuestion: {
    fontSize: 16,
    fontWeight: '800',
    color: '#7B1FA2',
    marginBottom: 4,
  },
  soundText: {
    fontSize: 30,
    fontWeight: '900',
    color: '#F57C00',
    textAlign: 'center',
    marginBottom: 6,
  },
  discoveryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 460,
  },
  quizGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    width: '100%',
    maxWidth: 430,
  },
  gridSpacing: {
    marginVertical: 10,
  },
  quizGridHost: {
    width: '100%',
    alignItems: 'center',
  },
  discoveryCardWrap: {
    width: '30%',
  },
  quizCardWrap: {
    width: '46%',
  },
  card: {
    width: '100%',
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#C5E1A5',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 9,
    elevation: 6,
  },
  discoveryCard: {
    aspectRatio: 1.05,
    padding: 6,
  },
  quizCard: {
    aspectRatio: 1,
  },
  cardExplored: {
    borderColor: '#8BC34A',
    backgroundColor: '#F9FBE7',
  },
  cardWinner: {
    borderColor: '#FFD54F',
  },
  discoveryEmoji: {
    fontSize: 46,
  },
  quizEmoji: {
    fontSize: 62,
  },
  cardName: {
    fontSize: 15,
    fontWeight: '900',
    color: '#4E342E',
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
    borderRadius: 30,
    borderWidth: 5,
    borderColor: 'rgba(255, 235, 59, 0.75)',
  },
  ringArcA: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 30,
    borderWidth: 6,
    borderColor: 'transparent',
    borderTopColor: '#FFB300',
    borderRightColor: '#FFB300',
  },
  ringArcB: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 30,
    borderWidth: 6,
    borderColor: 'transparent',
    borderBottomColor: '#4FC3F7',
    borderLeftColor: '#4FC3F7',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#FFCC80',
    padding: 12,
    marginTop: 8,
    width: '100%',
    maxWidth: 460,
  },
  infoEmoji: {
    fontSize: 34,
  },
  infoBody: {
    flex: 1,
  },
  infoText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#3E2723',
  },
  infoFact: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6D4C41',
    marginTop: 2,
  },
  exploreHint: {
    fontSize: 15,
    fontWeight: '800',
    color: '#689F38',
    marginTop: 10,
  },
  quizButton: {
    backgroundColor: '#7CB342',
    borderRadius: 26,
    minHeight: 58,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    maxWidth: 460,
    width: '100%',
  },
  quizButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  resetButton: {
    backgroundColor: '#FFE082',
    borderRadius: 22,
    minHeight: 50,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    maxWidth: 460,
    width: '100%',
  },
  resetButtonText: {
    color: '#5D4037',
    fontSize: 16,
    fontWeight: '900',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  wrongHint: {
    fontSize: 18,
    fontWeight: '800',
    color: '#E65100',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
    marginTop: 10,
    textAlign: 'center',
  },
});
