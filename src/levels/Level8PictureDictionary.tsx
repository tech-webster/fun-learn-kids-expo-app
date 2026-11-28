/**
 * Level 8 — Picture Dictionary.
 *
 * An interactive picture dictionary covering seven favourite word groups:
 * Animals, Vegetables, Flowers, Fruits, Colors, Birds and Everyday Objects.
 *
 * Flow:
 * 1. Browse the category tabs and rich picture cards — emoji artwork, clear
 *    word, pronunciation button and a read-aloud fun fact.
 * 2. Run the spelling mini-game: tap the scattered letter tiles in order to
 *    spell the current word, with speech feedback for every letter.
 * 3. After the category is completed, take the mini-quiz. Stars are awarded
 *    and the level completion callback fires with the final star rating.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playAnswerFeedback, playCelebration, playSound, speak, speakLetter, speakSpelling, stopSpeaking } from '@/utils/audio';
import {
  Burst,
  BigButton,
  GrandCelebrationConfetti,
  LevelHud,
  clampScore,
  starsForScore,
  useGameTimers,
} from './gameUi';
import RoundWelcomeModal from '@/components/RoundWelcomeModal';

import type { StarCount } from '@/types/game';

export type Level8Props = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type Phase = 'browse' | 'spell' | 'quiz';

type PictureItem = {
  id: string;
  name: string;
  emoji: string;
  funFact: string;
  /** Uppercase spelling letters, e.g. `['C', 'A', 'T']`. */
  spelling: string[];
};

type DictionaryCategory = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  accentColor: string;
  description: string;
  items: PictureItem[];
};

const CATEGORIES: DictionaryCategory[] = [
  {
    id: 'animals',
    name: 'Animals',
    emoji: '🦁',
    color: '#FB8C00',
    accentColor: '#FFE0B2',
    description: 'Meet the animal friends.',
    items: [
      { id: 'animal-dog', name: 'Dog', emoji: '🐶', funFact: 'Dogs wag their tails when they are happy!', spelling: ['D', 'O', 'G'] },
      { id: 'animal-cat', name: 'Cat', emoji: '🐱', funFact: 'Cats purr when they feel calm and safe!', spelling: ['C', 'A', 'T'] },
      { id: 'animal-lion', name: 'Lion', emoji: '🦁', funFact: 'Lions live in family groups called prides.', spelling: ['L', 'I', 'O', 'N'] },
      { id: 'animal-bear', name: 'Bear', emoji: '🐻', funFact: 'Bears can run faster than a grown-up!', spelling: ['B', 'E', 'A', 'R'] },
    ],
  },
  {
    id: 'vegetables',
    name: 'Vegetables',
    emoji: '🥕',
    color: '#66BB6A',
    accentColor: '#C8E6C9',
    description: 'Crunchy, colorful vegetables.',
    items: [
      { id: 'veg-carrot', name: 'Carrot', emoji: '🥕', funFact: 'Carrots are orange roots that grow under the ground!', spelling: ['C', 'A', 'R', 'R', 'O', 'T'] },
      { id: 'veg-broccoli', name: 'Broccoli', emoji: '🥦', funFact: 'Broccoli looks like a tiny green tree!', spelling: ['B', 'R', 'O', 'C', 'C', 'O'] },
      { id: 'veg-corn', name: 'Corn', emoji: '🌽', funFact: 'Corn grows on tall stalks and each kernel is a seed!', spelling: ['C', 'O', 'R', 'N'] },
      { id: 'veg-tomato', name: 'Tomato', emoji: '🍅', funFact: 'Tomatoes are juicy and red!', spelling: ['T', 'O', 'M', 'A', 'T'] },
    ],
  },
  {
    id: 'flowers',
    name: 'Flowers',
    emoji: '🌸',
    color: '#EC407A',
    accentColor: '#F8BBD0',
    description: 'Beautiful blooming flowers.',
    items: [
      { id: 'flower-rose', name: 'Rose', emoji: '🌹', funFact: 'Roses are red because of natural pigments!', spelling: ['R', 'O', 'S', 'E'] },
      { id: 'flower-tulip', name: 'Tulip', emoji: '🌷', funFact: 'Tulips bloom in bright spring colours.', spelling: ['T', 'U', 'L', 'I', 'P'] },
      { id: 'flower-sunflower', name: 'Sunflower', emoji: '🌻', funFact: 'Sunflowers always face the sunshine!', spelling: ['S', 'U', 'N', 'F', 'L', 'O', 'W', 'E'] },
      { id: 'flower-daisy', name: 'Daisy', emoji: '🌼', funFact: 'Daisies close up at night and open in the morning!', spelling: ['D', 'A', 'I', 'S', 'Y'] },
    ],
  },
  {
    id: 'fruits',
    name: 'Fruits',
    emoji: '🍎',
    color: '#EF5350',
    accentColor: '#FFCDD2',
    description: 'Sweet and juicy fruits.',
    items: [
      { id: 'fruit-apple', name: 'Apple', emoji: '🍎', funFact: 'Apples can be red, green or yellow!', spelling: ['A', 'P', 'P', 'L', 'E'] },
      { id: 'fruit-banana', name: 'Banana', emoji: '🍌', funFact: 'Bananas are berries, and monkeys love them!', spelling: ['B', 'A', 'N', 'A', 'N', 'A'] },
      { id: 'fruit-grapes', name: 'Grapes', emoji: '🍇', funFact: 'Grapes grow in bunches and are tiny juicy balls!', spelling: ['G', 'R', 'A', 'P', 'E', 'S'] },
      { id: 'fruit-strawberry', name: 'Strawberry', emoji: '🍓', funFact: 'Strawberries have tiny seeds on the outside!', spelling: ['S', 'T', 'R', 'A', 'W', 'B', 'E', 'R', 'R', 'Y'] },
    ],
  },
  {
    id: 'colors',
    name: 'Colors',
    emoji: '🌈',
    color: '#8E24AA',
    accentColor: '#E1BEE7',
    description: 'A rainbow of colour words.',
    items: [
      { id: 'color-red', name: 'Red', emoji: '🔴', funFact: 'Strawberries, fire trucks and stop signs are red!', spelling: ['R', 'E', 'D'] },
      { id: 'color-orange', name: 'Orange', emoji: '🟠', funFact: 'Oranges and pumpkins are orange!', spelling: ['O', 'R', 'A', 'N', 'G', 'E'] },
      { id: 'color-yellow', name: 'Yellow', emoji: '🟡', funFact: 'The sun and bananas are yellow!', spelling: ['Y', 'E', 'L', 'L', 'O', 'W'] },
      { id: 'color-green', name: 'Green', emoji: '🟢', funFact: 'Grass, leaves and broccoli are green!', spelling: ['G', 'R', 'E', 'E', 'N'] },
      { id: 'color-blue', name: 'Blue', emoji: '🔵', funFact: 'The sky and the sea look blue!', spelling: ['B', 'L', 'U', 'E'] },
      { id: 'color-purple', name: 'Purple', emoji: '🟣', funFact: 'Grapes and eggplants can be purple!', spelling: ['P', 'U', 'R', 'P', 'L', 'E'] },
    ],
  },
  {
    id: 'birds',
    name: 'Birds',
    emoji: '🦜',
    color: '#29B6F6',
    accentColor: '#B3E5FC',
    description: 'Feathered flyers.',
    items: [
      { id: 'bird-parrot', name: 'Parrot', emoji: '🦜', funFact: 'Parrots can copy sounds and even words!', spelling: ['P', 'A', 'R', 'R', 'O', 'T'] },
      { id: 'bird-owl', name: 'Owl', emoji: '🦉', funFact: 'Owls can turn their heads far around to look for food!', spelling: ['O', 'W', 'L'] },
      { id: 'bird-duck', name: 'Duck', emoji: '🦆', funFact: 'Ducks have webbed feet that help them paddle!', spelling: ['D', 'U', 'C', 'K'] },
      { id: 'bird-penguin', name: 'Penguin', emoji: '🐧', funFact: 'Penguins cannot fly, but they are amazing swimmers!', spelling: ['P', 'E', 'N', 'G', 'U', 'I', 'N'] },
      { id: 'bird-eagle', name: 'Eagle', emoji: '🦅', funFact: 'Eagles have sharp eyes and can spot food from high in the sky!', spelling: ['E', 'A', 'G', 'L', 'E'] },
    ],
  },
  {
    id: 'everyday-objects',
    name: 'Everyday Objects',
    emoji: '🪑',
    color: '#26A69A',
    accentColor: '#B2DFDB',
    description: 'Things all around us.',
    items: [
      { id: 'obj-chair', name: 'Chair', emoji: '🪑', funFact: 'We sit on a chair at the table!', spelling: ['C', 'H', 'A', 'I', 'R'] },
      { id: 'obj-book', name: 'Book', emoji: '📚', funFact: 'Books are full of stories and pictures!', spelling: ['B', 'O', 'O', 'K'] },
      { id: 'obj-cup', name: 'Cup', emoji: '☕', funFact: 'We drink water or milk from a cup!', spelling: ['C', 'U', 'P'] },
      { id: 'obj-door', name: 'Door', emoji: '🚪', funFact: 'We open a door to go into a room!', spelling: ['D', 'O', 'O', 'R'] },
      { id: 'obj-key', name: 'Key', emoji: '🔑', funFact: 'A key opens a lock!', spelling: ['K', 'E', 'Y'] },
    ],
  },
];

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % 997;
  }
  return hash;
}

/* -------------------------------------------------------------------------- */
/*                          Module-level animations                          */
/* -------------------------------------------------------------------------- */

function popBounce(scale: SharedValue<number>): void {
  'worklet';
  scale.value = withSequence(
    withSpring(1.15, { damping: 4, stiffness: 300 }),
    withSpring(1, { damping: 8 }),
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Types                                    */
/* -------------------------------------------------------------------------- */

type SpellingTile = {
  key: string;
  letter: string;
  used: boolean;
  x: number;
  y: number;
};

type SpellingState = {
  item: PictureItem;
  tiles: SpellingTile[];
};

type QuizChoice = { id: string; label: string };
type QuizQuestion = {
  prompt: string;
  answerId: string;
  choices: QuizChoice[];
};

/* -------------------------------------------------------------------------- */
/*                                  Component                                 */
/* -------------------------------------------------------------------------- */

export default function Level8PictureDictionary({
  onComplete,
  onExit,
}: Level8Props) {
  const insets = useSafeAreaInsets();
  const schedule = useGameTimers();
  const cardScale = useSharedValue(1);

  const [phase, setPhase] = useState<Phase>('browse');
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [categoryId, setCategoryId] = useState<string>(CATEGORIES[0].id);
  const [itemIndex, setItemIndex] = useState(0);
  const [spelling, setSpelling] = useState<SpellingState | null>(null);
  const [built, setBuilt] = useState('');

  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswerCorrect, setIsAnswerCorrect] = useState<boolean | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const [score, setScore] = useState(0);

  const category = useMemo(
    () => CATEGORIES.find((entry) => entry.id === categoryId) ?? CATEGORIES[0],
    [categoryId],
  );
  const currentItem = category.items[Math.min(itemIndex, category.items.length - 1)];
  const isLastItem = itemIndex >= category.items.length - 1;

  const quizQuestions = useMemo<QuizQuestion[]>(() => {
    const items = category.items;
    const questions: QuizQuestion[] = [];
    for (const item of items.slice(0, 3)) {
      const pool = [item, ...items.filter((entry) => entry.id !== item.id)].slice(0, 3);
      questions.push({
        prompt: `Which one is ${item.name}?`,
        answerId: item.id,
        choices: pool.map((entry) => ({ id: entry.id, label: `${entry.emoji} ${entry.name}` })),
      });
    }
    return questions;
  }, [category]);

  const currentQuiz = quizQuestions[Math.min(quizIndex, quizQuestions.length - 1)];

  /* Speech cleanup on unmount. */
  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  const bounceCard = useCallback(() => {
    popBounce(cardScale);
  }, [cardScale]);

  const speakCurrentItem = useCallback(() => {
    bounceCard();
    playSound('pop');
    if (!currentItem) {
      return;
    }
    void speak(`${currentItem.name}. ${currentItem.funFact}`, { interrupt: true });
  }, [bounceCard, currentItem]);

  const handleCategorySelect = useCallback((id: string) => {
    setCategoryId(id);
    setItemIndex(0);
    setPhase('browse');
    setSpelling(null);
    setBuilt('');
    setQuizIndex(0);
    setSelectedAnswer(null);
    setIsAnswerCorrect(null);
    setQuizScore(0);
  }, []);

  const handleNext = useCallback(() => {
    if (phase !== 'browse') {
      return;
    }
    if (itemIndex < category.items.length - 1) {
      setItemIndex((prev) => prev + 1);
      playSound('pop');
    } else {
      // Category fully explored — hand over to the mini-quiz.
      setPhase('quiz');
      setShowRound2Welcome(true);
      playSound('star');
    }
  }, [category.items.length, itemIndex, phase]);

  const handleStartRound2FromModal = useCallback(() => {
    setShowRound2Welcome(false);
    playSound('pop');
    if (quizQuestions[0]) {
      void speak(quizQuestions[0].prompt, { interrupt: true });
    }
  }, [quizQuestions]);

  const handlePrev = useCallback(() => {
    if (phase !== 'browse') {
      return;
    }
    if (itemIndex > 0) {
      setItemIndex((prev) => prev - 1);
      playSound('pop');
    }
  }, [itemIndex, phase]);

  const handleStartSpelling = useCallback(
    (item: PictureItem) => {
      setBuilt('');
      setSpelling({
        item,
        tiles: item.spelling.map((letter, index) => ({
          key: `${item.id}-${index}`,
          letter,
          used: false,
          x: 12 + (hashString(`${letter}${index}`) * 58) % 60,
          y: 12 + (hashString(`${letter}${index}y`) * 38) % 30,
        })),
      });
      setPhase('spell');
      playSound('pop');
    },
    [],
  );

  const handleTilePress = useCallback(
    (tile: SpellingTile) => {
      if (!spelling) {
        return;
      }
      if (tile.used || built.length >= spelling.item.spelling.length) {
        return;
      }
      const expected = spelling.item.spelling[built.length];
      if (tile.letter !== expected) {
        playAnswerFeedback(false);
        return;
      }
      const next = built + tile.letter;
      setBuilt(next);
      setSpelling((prev) => {
        if (!prev) {
          return prev;
        }
        return { ...prev, tiles: prev.tiles.map((t) => (t.key === tile.key ? { ...t, used: true } : t)) };
      });
      void speakLetter(tile.letter);
      if (next === spelling.item.spelling.join('')) {
        playAnswerFeedback(true);
        void speakSpelling(spelling.item.name);
        setSpelling(null);
        setScore((prev) => prev + 10);
        if (!isLastItem) {
          setItemIndex((prev) => prev + 1);
          setPhase('browse');
        } else {
          setPhase('quiz');
          setShowRound2Welcome(true);
        }
      }
    },
    [built, isLastItem, spelling],
  );

  const handleQuizAnswer = useCallback(
    (choiceId: string) => {
      if (selectedAnswer !== null || !currentQuiz) {
        return;
      }
      const correct = choiceId === currentQuiz.answerId;
      setSelectedAnswer(choiceId);
      setIsAnswerCorrect(correct);
      let quizStepAdvanced = false;
      const advanceQuiz = () => {
        if (quizStepAdvanced) return;
        quizStepAdvanced = true;
        setSelectedAnswer(null);
        setIsAnswerCorrect(null);
        if (quizIndex < quizQuestions.length - 1) {
          setQuizIndex((prev) => prev + 1);
        } else {
          const total = quizQuestions.length;
          const finalScoreValue = total > 0 ? Math.round(((quizScore + (correct ? 1 : 0)) / total) * 100) : 0;
          setFinalScore(finalScoreValue);
          setFinished(true);
          playSound('star');
          playCelebration();
          void speak('Hooray! What amazing words you know!', { interrupt: true });
        }
      };

      if (correct) {
        playSound('celebrate');
        setBurstKey((k) => k + 1);
        setQuizScore((prev) => prev + 1);
        void speak('Woohoo! Great job! That is correct!', {
          interrupt: true,
          pitch: 1.15,
          onDone: () => {
            setTimeout(advanceQuiz, 500);
          },
        });
      } else {
        playAnswerFeedback(false);
        void speak('Nice try! Keep going!', {
          interrupt: true,
          onDone: () => {
            setTimeout(advanceQuiz, 500);
          },
        });
      }

      schedule(advanceQuiz, 2600);
    },
    [currentQuiz, quizIndex, quizQuestions, quizScore, schedule, selectedAnswer],
  );

  const handleFinish = useCallback(
    (final: number) => {
      playSound('unlock');
      playCelebration();
      void speak('Hooray! What amazing words you know!', { interrupt: true });
      schedule(() => onComplete(starsForScore(final), clampScore(final)), 1400);
    },
    [onComplete, schedule],
  );

  if (finished) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 20 }]}>
        <View style={styles.celebrateCard}>
          <Text style={styles.celebrateEmoji}>{category.emoji}</Text>
          <Text style={styles.celebrateTitle}>Word Explorer!</Text>
          <Text style={styles.celebrateSubtitle}>
            You explored {category.name} words and spelled them all by yourself!
          </Text>
          <Burst burstKey={888} count={24} />
          <BigButton
            title="Collect Stars ▶"
            onPress={() => handleFinish(finalScore)}
            color={category.color}
          />
        </View>
      </View>
    );
  }

  const wordLetters = spelling?.item.spelling ?? currentItem.spelling;
  const displayWord = wordLetters.map((letter, index) => built[index] ?? '_').join('');

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }]}>
      <LevelHud
        title="Level 8: Picture Dictionary"
        emoji={category.emoji}
        round={phase === 'quiz' ? quizIndex : 0}
        totalRounds={phase === 'quiz' ? Math.max(quizQuestions.length, 1) : 1}
        score={score}
        onExit={onExit}
        accent={category.color}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {phase === 'browse' ? (
          <>
            <Text style={styles.sectionTitle}>Pick a word to explore! 👀</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryTabs}
              style={styles.categoryTabsScroll}
            >
              {CATEGORIES.map((cat) => {
                const active = cat.id === categoryId;
                return (
                  <Pressable
                    key={cat.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Category ${cat.name}`}
                    onPress={() => handleCategorySelect(cat.id)}
                    style={({ pressed }) => [
                      styles.categoryTab,
                      active && { backgroundColor: cat.color, borderColor: cat.color },
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.categoryTabEmoji}>{cat.emoji}</Text>
                    <Text style={[styles.categoryTabText, active && styles.categoryTabTextActive]}>
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Animated.View style={[styles.card, animatedCardStyle]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tap to hear the word"
                onPress={speakCurrentItem}
                style={({ pressed }) => [styles.cardPressable, pressed && styles.pressed]}>
                <Text style={styles.cardEmoji}>{currentItem.emoji}</Text>
                <Text style={styles.cardWord}>{currentItem.name}</Text>
                <Text style={styles.funFact}>💡 {currentItem.funFact}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Pronounce word"
                  onPress={speakCurrentItem}
                  style={({ pressed }) => [styles.ghostButton, pressed && styles.pressed]}>
                  <Text style={styles.ghostButtonText}>🔊 Hear It</Text>
                </Pressable>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Spell the word"
                onPress={() => handleStartSpelling(currentItem)}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                <Text style={styles.primaryButtonText}>✏️ Spell It!</Text>
              </Pressable>

              <View style={styles.navRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous word"
                  disabled={itemIndex === 0}
                  onPress={handlePrev}
                  style={({ pressed }) => [
                    styles.navButton,
                    itemIndex === 0 && styles.navButtonDisabled,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.navButtonText}>◀ Back</Text>
                </Pressable>
                <Text style={styles.counterText}>
                  {itemIndex + 1} / {category.items.length}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next word"
                  onPress={handleNext}
                  style={({ pressed }) => [styles.navButton, styles.navButtonPrimary, pressed && styles.pressed]}>
                  <Text style={[styles.navButtonText, styles.navButtonTextPrimary]}>
                    {isLastItem ? '🎯 Finish' : 'Next ▶'}
                  </Text>
                </Pressable>
              </View>
            </Animated.View>

            <View style={styles.mascotFooter}>
              <Text style={styles.hint}>Finish the last word to start the quiz! 🎯</Text>
            </View>
          </>
        ) : null}

        {phase === 'spell' && spelling ? (
          <Animated.View entering={FadeInDown} style={styles.card}>
            <Text style={styles.quizTitle}>✏️ Spelling Star!</Text>
            <Text style={styles.spellPrompt}>Spell the word!</Text>
            <Text style={styles.spellWord}>{displayWord}</Text>

            <View style={styles.tileScramble}>
              {spelling.tiles.map((tile) => (
                <Pressable
                  key={tile.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Letter tile ${tile.letter}`}
                  onPress={() => handleTilePress(tile)}
                  disabled={tile.used}
                  style={({ pressed }) => [
                    styles.tilePositioned,
                    { left: tile.x, top: tile.y },
                    tile.used && styles.tileUsed,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.tileText, tile.used && styles.tileTextUsed]}>{tile.letter}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.spellFeedback}>
              {built === spelling.item.spelling.join('')
                ? '🎉 You spelled it!'
                : `Tap the tiles in order… ${built.length}/${spelling.item.spelling.length}`}
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to browsing"
              onPress={() => setPhase('browse')}
              style={({ pressed }) => [styles.ghostButton, pressed && styles.pressed]}>
              <Text style={styles.ghostButtonText}>🏠 Back to Words</Text>
            </Pressable>
          </Animated.View>
        ) : null}

        {phase === 'quiz' && currentQuiz ? (
          <Animated.View entering={FadeInDown} style={styles.card}>
            <Text style={styles.quizTitle}>🎯 Mini-Quiz Challenge!</Text>
            <Text style={styles.quizPrompt}>{currentQuiz.prompt}</Text>
            <View style={styles.choicesGrid}>
              {currentQuiz.choices.map((choice) => {
                const isSelected = selectedAnswer === choice.id;
                const isCorrect = isAnswerCorrect === true && isSelected;
                const isWrong = isAnswerCorrect === false && isSelected;
                return (
                  <Pressable
                    key={choice.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Choice ${choice.label}`}
                    onPress={() => handleQuizAnswer(choice.id)}
                    style={({ pressed }) => [
                      styles.choiceButton,
                      isSelected && styles.choiceButtonSelected,
                      isCorrect && styles.choiceButtonCorrect,
                      isWrong && styles.choiceButtonWrong,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.choiceButtonText}>{choice.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.quizProgressText}>
              Question {quizIndex + 1} of {quizQuestions.length}
            </Text>

            {isAnswerCorrect && <GrandCelebrationConfetti burstKey={burstKey} count={40} />}
          </Animated.View>
        ) : null}

        <View style={styles.mascotFooter}>
          <Text style={styles.hint}>
            {phase === 'browse'
              ? 'Explore the pictures, then spell your favourite words!'
              : phase === 'spell'
                ? 'Spelling is like a puzzle — put the tiles in the right order!'
                : 'Quick question about the words you met!'}
          </Text>
        </View>
      </ScrollView>

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={2}
        levelTitle="Level 8: Picture Dictionary"
        roundTitle="Picture Dictionary Quiz!"
        roundSubtitle="Test what you learned and match words with their pictures!"
        instructions={[
          {
            icon: '👂',
            title: 'Listen to the Question',
            desc: 'Hear which picture word you need to identify.',
          },
          {
            icon: '🖼️',
            title: 'Pick the Picture Option',
            desc: 'Find the picture card that matches the word.',
          },
          {
            icon: '🎉',
            title: 'Score & Celebrate!',
            desc: 'Collect stars and enjoy colourful confetti celebrations!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Picture Dictionary Quiz! Look at the picture cards and tap the correct choice to score points and celebrate! Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#FB8C00"
      />
    </View>
  );
}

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
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#78350F',
    textAlign: 'center',
    marginBottom: 10,
    textShadowColor: 'rgba(255, 255, 255, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  categoryTabsScroll: {
    alignSelf: 'stretch',
    marginBottom: 12,
  },
  categoryTabs: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  categoryTab: {
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    minHeight: 56,
    justifyContent: 'center',
  },
  categoryTabEmoji: {
    fontSize: 22,
  },
  categoryTabText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#78350F',
  },
  categoryTabTextActive: {
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 28,
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    padding: 20,
    alignItems: 'center',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
    marginVertical: 12,
  },
  cardPressable: {
    alignItems: 'center',
    padding: 8,
  },
  cardEmoji: {
    fontSize: 72,
    marginVertical: 4,
  },
  cardWord: {
    fontSize: 34,
    fontWeight: '900',
    color: '#1565C0',
    marginTop: 4,
  },
  funFact: {
    fontSize: 15,
    fontWeight: '600',
    color: '#37474F',
    textAlign: 'center',
    marginTop: 8,
    backgroundColor: '#ECEFF1',
    padding: 10,
    borderRadius: 14,
    marginBottom: 8,
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 22,
    marginTop: 12,
    minHeight: 52,
    minWidth: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  ghostButton: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 22,
    marginTop: 10,
    minHeight: 48,
    minWidth: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2E7D32',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 14,
  },
  navButton: {
    backgroundColor: '#E0E0E0',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 22,
    minHeight: 52,
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonPrimary: {
    backgroundColor: '#4CAF50',
  },
  navButtonDisabled: {
    opacity: 0.4,
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#424242',
  },
  navButtonTextPrimary: {
    color: '#FFFFFF',
  },
  counterText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#546E7A',
  },
  quizTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0277BD',
    marginBottom: 8,
  },
  spellPrompt: {
    fontSize: 18,
    fontWeight: '800',
    color: '#37474F',
    textAlign: 'center',
    marginBottom: 8,
  },
  spellWord: {
    fontSize: 44,
    fontWeight: '900',
    color: '#D32F2F',
    letterSpacing: 4,
    marginVertical: 10,
    textAlign: 'center',
  },
  tileScramble: {
    position: 'relative',
    width: '100%',
    height: 170,
    marginVertical: 10,
  },
  tilePositioned: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFB74D',
    borderWidth: 3,
    borderColor: '#F57C00',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileUsed: {
    backgroundColor: '#C8E6C9',
    borderColor: '#66BB6A',
  },
  tileText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#E65100',
  },
  tileTextUsed: {
    color: '#2E7D32',
  },
  spellFeedback: {
    fontSize: 16,
    fontWeight: '800',
    color: '#546E7A',
    textAlign: 'center',
    marginBottom: 8,
  },
  quizPrompt: {
    fontSize: 20,
    fontWeight: '800',
    color: '#263238',
    textAlign: 'center',
    marginVertical: 12,
  },
  choicesGrid: {
    width: '100%',
    gap: 12,
    marginVertical: 14,
  },
  choiceButton: {
    backgroundColor: '#F5F5F5',
    borderWidth: 3,
    borderColor: '#E0E0E0',
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  choiceButtonSelected: {
    borderColor: '#29B6F6',
    backgroundColor: '#E1F5FE',
  },
  choiceButtonCorrect: {
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E9',
  },
  choiceButtonWrong: {
    borderColor: '#F44336',
    backgroundColor: '#FFEBEE',
  },
  choiceButtonText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#212121',
    textAlign: 'center',
  },
  quizProgressText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#78909C',
    marginTop: 8,
  },
  mascotFooter: {
    marginTop: 18,
    alignItems: 'center',
  },
  hint: {
    fontSize: 15,
    fontWeight: '700',
    color: '#8D6E63',
    textAlign: 'center',
    maxWidth: 340,
  },
  celebrateCard: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    padding: 28,
    borderRadius: 32,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFB74D',
  },
  celebrateEmoji: {
    fontSize: 64,
  },
  celebrateTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#4A3421',
    marginTop: 10,
  },
  celebrateSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7A6B96',
    textAlign: 'center',
    marginVertical: 12,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
