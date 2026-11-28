/**
 * Level 3 — Learn New Words
 *
 * Vocabulary learning activities across major categories:
 * - Vegetables (🥕 Carrot, Broccoli, Tomato, Potato, Pumpkin, Peas, etc.)
 * - Fruits (🍎 Apple, Banana, Mango, Strawberry, Watermelon, etc.)
 * - Flowers (🌸 Rose, Sunflower, Tulip, Daisy, Lotus, Hibiscus, etc.)
 * - Animals (🦁 Lion, Elephant, Tiger, Dog, Cat, Monkey, etc.)
 * - Birds (🦜 Parrot, Peacock, Owl, Penguin, Flamingo, Duck, etc.)
 * - Everyday Objects (🪑 Chair, Book, Clock, Bed, Spoon, Pencil, etc.)
 *
 * Activities:
 * 1. Explore & Learn: Category selector, large picture flashcards, speech
 *    pronunciation, spelling tiles with letter-by-letter phonics, and fun facts.
 * 2. Word Quiz: Identify and pick the requested words across categories
 *    with interactive spoken questions, audio feedback, and star rewards.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  playAnswerFeedback,
  playCelebration,
  playSound,
  speak,
  speakLetter,
  stopSpeaking,
} from '@/utils/audio';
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

export type Level3Props = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type Mode = 'explore' | 'quiz';

type WordCategory = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  accentColor: string;
  items: {
    name: string;
    emoji: string;
    fact: string;
  }[];
};

const CATEGORIES: WordCategory[] = [
  {
    id: 'vegetables',
    name: 'Vegetables',
    emoji: '🥕',
    color: '#2E7D32',
    accentColor: '#E8F5E9',
    items: [
      { name: 'Carrot', emoji: '🥕', fact: 'Carrots are crunchy orange roots that grow underground!' },
      { name: 'Broccoli', emoji: '🥦', fact: 'Broccoli looks like a tiny green tree and gives you super strength!' },
      { name: 'Tomato', emoji: '🍅', fact: 'Tomatoes are round, red, and juicy!' },
      { name: 'Potato', emoji: '🥔', fact: 'Potatoes grow under the soil and make yummy mashed potatoes!' },
      { name: 'Pumpkin', emoji: '🎃', fact: 'Pumpkins are huge, round, and bright orange!' },
      { name: 'Peas', emoji: '🫛', fact: 'Little green peas pop out of their cozy green pods!' },
      { name: 'Corn', emoji: '🌽', fact: 'Sweet corn grows on tall green stalks with golden kernels!' },
      { name: 'Cucumber', emoji: '🥒', fact: 'Cucumbers are cool, refreshing, and crunchy!' },
    ],
  },
  {
    id: 'fruits',
    name: 'Fruits',
    emoji: '🍎',
    color: '#D32F2F',
    accentColor: '#FFEBEE',
    items: [
      { name: 'Apple', emoji: '🍎', fact: 'Apples can be red, green, or yellow, and they grow on trees!' },
      { name: 'Banana', emoji: '🍌', fact: 'Bananas are sweet and yellow, and monkeys love them!' },
      { name: 'Strawberry', emoji: '🍓', fact: 'Strawberries have tiny seeds on the outside and taste sweet!' },
      { name: 'Mango', emoji: '🥭', fact: 'Mangoes are known as the king of tropical fruits!' },
      { name: 'Orange', emoji: '🍊', fact: 'Oranges are round and full of healthy vitamin C!' },
      { name: 'Grapes', emoji: '🍇', fact: 'Grapes grow in bunches on leafy vines!' },
      { name: 'Watermelon', emoji: '🍉', fact: 'Watermelon is green outside, sweet pink inside, and full of water!' },
      { name: 'Pineapple', emoji: '🍍', fact: 'Pineapples wear a prickly crown on top!' },
    ],
  },
  {
    id: 'flowers',
    name: 'Flowers',
    emoji: '🌸',
    color: '#C2185B',
    accentColor: '#FCE4EC',
    items: [
      { name: 'Rose', emoji: '🌹', fact: 'Roses have a lovely perfume and velvety soft red petals!' },
      { name: 'Sunflower', emoji: '🌻', fact: 'Sunflowers are tall and turn their bright faces toward the sun!' },
      { name: 'Tulip', emoji: '🌷', fact: 'Tulips look like colorful little cups dancing in the spring breeze!' },
      { name: 'Daisy', emoji: '🌼', fact: 'Daisies have sunny yellow centers surrounded by white petals!' },
      { name: 'Lotus', emoji: '🪷', fact: 'The beautiful lotus flower floats peacefully on water!' },
      { name: 'Hibiscus', emoji: '🌺', fact: 'Hibiscus blossoms have huge petals that butterflies love to visit!' },
      { name: 'Lily', emoji: '💐', fact: 'Lilies are sweet-smelling flowers that brighten up every room!' },
      { name: 'Marigold', emoji: '🏵️', fact: 'Marigolds have golden orange petals that shine like sunshine!' },
    ],
  },
  {
    id: 'animals',
    name: 'Animals',
    emoji: '🦁',
    color: '#E65100',
    accentColor: '#FFF3E0',
    items: [
      { name: 'Lion', emoji: '🦁', fact: 'The lion has a glorious mane and is known as the king of the jungle!' },
      { name: 'Elephant', emoji: '🐘', fact: 'Elephants have long trunks that they use like hands to grab water!' },
      { name: 'Tiger', emoji: '🐯', fact: 'Every tiger has a unique pattern of bold black stripes!' },
      { name: 'Monkey', emoji: '🐵', fact: 'Monkeys swing through jungle trees using their hands and long tail!' },
      { name: 'Dog', emoji: '🐶', fact: 'Dogs are loyal, playful friends that wag their tails when happy!' },
      { name: 'Cat', emoji: '🐱', fact: 'Cats purr softly when they are cozy, warm, and happy!' },
      { name: 'Horse', emoji: '🐴', fact: 'Horses can run very fast and can even sleep while standing up!' },
      { name: 'Rabbit', emoji: '🐰', fact: 'Rabbits hop around quickly and have long ears that twitch!' },
    ],
  },
  {
    id: 'birds',
    name: 'Birds',
    emoji: '🦜',
    color: '#0277BD',
    accentColor: '#E1F5FE',
    items: [
      { name: 'Parrot', emoji: '🦜', fact: 'Parrots have bright colorful feathers and can mimic sounds!' },
      { name: 'Peacock', emoji: '🦚', fact: 'The peacock opens its breathtaking fan of eye-pattern feathers!' },
      { name: 'Owl', emoji: '🦉', fact: 'Owls are wise night birds with big eyes that can turn their heads!' },
      { name: 'Penguin', emoji: '🐧', fact: 'Penguins cannot fly in the air, but they fly underwater like torpedoes!' },
      { name: 'Flamingo', emoji: '🦩', fact: 'Flamingos are pretty pink birds that love standing on one long leg!' },
      { name: 'Eagle', emoji: '🦅', fact: 'Eagles soar high in the sky with sharp eyes that see far below!' },
      { name: 'Duck', emoji: '🦆', fact: 'Ducks have webbed paddle feet and love swimming with a cheerful quack!' },
      { name: 'Swan', emoji: '🦢', fact: 'Swans glide gracefully across lakes with long elegant curved necks!' },
    ],
  },
  {
    id: 'objects',
    name: 'Objects',
    emoji: '🪑',
    color: '#5D4037',
    accentColor: '#EFEBE9',
    items: [
      { name: 'Chair', emoji: '🪑', fact: 'We sit comfortably on a chair while reading, drawing, or eating!' },
      { name: 'Book', emoji: '📚', fact: 'Books are filled with exciting stories, adventures, and knowledge!' },
      { name: 'Clock', emoji: '⏰', fact: 'A clock ticks and shows us the time throughout the sunny day!' },
      { name: 'Bed', emoji: '🛏️', fact: 'We snuggle in a cozy bed at night for sweet and happy dreams!' },
      { name: 'Spoon', emoji: '🥄', fact: 'A spoon helps us eat delicious warm soup, cereal, and yoghurt!' },
      { name: 'Pencil', emoji: '✏️', fact: 'We use a pencil to write neat words and draw wonderful pictures!' },
      { name: 'Cup', emoji: '🥛', fact: 'We drink refreshing water, fresh milk, and fruit juice from a cup!' },
      { name: 'Bag', emoji: '🎒', fact: 'A backpack carries all our favourite books and supplies to school!' },
    ],
  },
];

type QuizQuestion = {
  categoryName: string;
  targetName: string;
  targetEmoji: string;
  options: {
    name: string;
    emoji: string;
    isCorrect: boolean;
  }[];
};

function generateQuizQuestions(): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const allItems = CATEGORIES.flatMap((c) =>
    c.items.map((it) => ({ ...it, categoryName: c.name }))
  );

  // Pick 6 varied questions from different categories
  const targetIndices = [0, 8, 16, 24, 32, 40].map(
    (offset) => offset + Math.floor(Math.random() * 8)
  );

  for (const idx of targetIndices) {
    const target = allItems[idx % allItems.length];
    // Pick 3 distractors
    const distractors = allItems
      .filter((it) => it.name !== target.name)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    const options = [
      { name: target.name, emoji: target.emoji, isCorrect: true },
      ...distractors.map((d) => ({ name: d.name, emoji: d.emoji, isCorrect: false })),
    ].sort(() => Math.random() - 0.5);

    questions.push({
      categoryName: target.categoryName,
      targetName: target.name,
      targetEmoji: target.emoji,
      options,
    });
  }

  return questions;
}

export default function Level3LearnWords({ onComplete, onExit }: Level3Props) {
  const insets = useSafeAreaInsets();
  const setGameTimeout = useGameTimers();

  // Mode & navigation state
  const [mode, setMode] = useState<Mode>('explore');
  const [selectedCategoryIdx, setSelectedCategoryIdx] = useState(0);
  const [itemIdx, setItemIdx] = useState(0);
  const [learnedCount, setLearnedCount] = useState<Set<string>>(
    () => new Set([CATEGORIES[0].items[0].name])
  );

  // Quiz state
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => generateQuizQuestions());
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [burstActive, setBurstActive] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);

  const currentCategory = CATEGORIES[selectedCategoryIdx];
  const currentItem = currentCategory.items[itemIdx];

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  // Speak word when exploring card changes
  const speakCurrentWord = useCallback(() => {
    playSound('tap');
    speak(`${currentItem.name}!`, { pitch: 1.15, rate: 0.9 });
  }, [currentItem.name]);

  const speakFact = useCallback(() => {
    playSound('tap');
    speak(currentItem.fact, { pitch: 1.05, rate: 0.92 });
  }, [currentItem.fact]);

  const handleNextWord = () => {
    playSound('whoosh');
    const nextIdx = itemIdx < currentCategory.items.length - 1 ? itemIdx + 1 : 0;
    setItemIdx(nextIdx);
    setLearnedCount((prev) => new Set(prev).add(currentCategory.items[nextIdx].name));
  };

  const handlePrevWord = () => {
    playSound('whoosh');
    const prevIdx = itemIdx > 0 ? itemIdx - 1 : currentCategory.items.length - 1;
    setItemIdx(prevIdx);
    setLearnedCount((prev) => new Set(prev).add(currentCategory.items[prevIdx].name));
  };

  const handleCategorySelect = (idx: number) => {
    playSound('tap');
    setSelectedCategoryIdx(idx);
    setItemIdx(0);
    setLearnedCount((prev) => new Set(prev).add(CATEGORIES[idx].items[0].name));
  };

  // Start quiz mode
  const handleStartQuiz = () => {
    playSound('unlock');
    setQuestions(generateQuizQuestions());
    setQIdx(0);
    setScore(0);
    setQuizCompleted(false);
    setMode('quiz');
    setShowRound2Welcome(true);
  };

  const handleStartRound2FromModal = () => {
    setShowRound2Welcome(false);
    playSound('pop');
    if (questions[0]) {
      setTimeout(() => {
        speak(`Can you find the ${questions[0].targetName}?`, { pitch: 1.1, rate: 0.95 });
      }, 300);
    }
  };

  // Speak current quiz prompt
  const currentQ = questions[qIdx];
  useEffect(() => {
    if (mode === 'quiz' && currentQ && !quizCompleted && !showRound2Welcome) {
      const prompt = `Can you find the ${currentQ.targetName}?`;
      setGameTimeout(() => {
        speak(prompt, { pitch: 1.1, rate: 0.95 });
      }, 400);
    }
  }, [mode, currentQ, qIdx, quizCompleted, showRound2Welcome, setGameTimeout]);

  // Handle quiz option tap
  const handleOptionTap = (isCorrect: boolean) => {
    if (quizCompleted || !currentQ) return;

    if (isCorrect) {
      playSound('celebrate');
      void speak(`Woohoo! That's the ${currentQ.targetName}! Great job!`, { interrupt: true, pitch: 1.15 });
      setScore((s) => s + 100);
      setBurstKey((k) => k + 1);
      setBurstActive(true);

      const isLast = qIdx >= questions.length - 1;
      setGameTimeout(() => {
        setBurstActive(false);
        if (isLast) {
          setQuizCompleted(true);
          playCelebration();
          const finalScore = score + 100;
          const normalized = clampScore(Math.round((finalScore / 600) * 100));
          const stars: StarCount = starsForScore(normalized);
          setGameTimeout(() => {
            onComplete(stars, normalized);
          }, 1500);
        } else {
          setQIdx((q) => q + 1);
        }
      }, 900);
    } else {
      playAnswerFeedback(false);
    }
  };

  const spellingLetters = useMemo(() => {
    return currentItem.name.toUpperCase().split('');
  }, [currentItem.name]);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <LevelHud
        title="Learn New Words"
        emoji="📚"
        round={mode === 'explore' ? 0 : 1}
        totalRounds={2}
        score={score}
        onExit={() => {
          stopSpeaking();
          onExit();
        }}
        accent={currentCategory.color}
      />

      {/* Mode Switcher Tabs */}
      <View style={styles.modeTabBar}>
        <Pressable
          style={[styles.modeTab, mode === 'explore' && styles.modeTabActive]}
          onPress={() => {
            playSound('tap');
            setMode('explore');
          }}>
          <Text style={[styles.modeTabText, mode === 'explore' && styles.modeTabTextActive]}>
            📖 Word Explorer
          </Text>
        </Pressable>
        <Pressable
          style={[styles.modeTab, mode === 'quiz' && styles.modeTabActive]}
          onPress={handleStartQuiz}>
          <Text style={[styles.modeTabText, mode === 'quiz' && styles.modeTabTextActive]}>
            🎯 Word Quiz Challenge
          </Text>
        </Pressable>
      </View>

      {/* EXPLORE MODE */}
      {mode === 'explore' && (
        <ScrollView contentContainerStyle={styles.exploreScroll} showsVerticalScrollIndicator={false}>
          {/* Category Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryPillsRow}>
            {CATEGORIES.map((cat, idx) => {
              const isSelected = idx === selectedCategoryIdx;
              return (
                <Pressable
                  key={cat.id}
                  style={[
                    styles.categoryPill,
                    isSelected && { backgroundColor: cat.color, borderColor: cat.color },
                  ]}
                  onPress={() => handleCategorySelect(idx)}>
                  <Text style={styles.categoryPillEmoji}>{cat.emoji}</Text>
                  <Text
                    style={[
                      styles.categoryPillText,
                      isSelected && styles.categoryPillTextSelected,
                    ]}>
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Flashcard */}
          <Animated.View
            key={`${currentCategory.id}-${currentItem.name}`}
            entering={FadeInDown.duration(350)}
            style={[
              styles.cardContainer,
              { backgroundColor: currentCategory.accentColor, borderColor: currentCategory.color },
            ]}>
            <View style={styles.cardHeader}>
              <View style={[styles.badge, { backgroundColor: currentCategory.color }]}>
                <Text style={styles.badgeText}>{currentCategory.name.toUpperCase()}</Text>
              </View>
              <Text style={styles.itemProgressText}>
                {itemIdx + 1} of {currentCategory.items.length}
              </Text>
            </View>

            {/* Giant Emoji Illustration */}
            <Pressable onPress={speakCurrentWord} style={styles.emojiTouchArea}>
              <Text style={styles.cardEmoji}>{currentItem.emoji}</Text>
            </Pressable>

            {/* Word Name */}
            <Text style={[styles.cardWord, { color: currentCategory.color }]}>
              {currentItem.name}
            </Text>

            {/* Sound Button */}
            <Pressable
              style={[styles.speakButton, { backgroundColor: currentCategory.color }]}
              onPress={speakCurrentWord}>
              <Text style={styles.speakButtonText}>🔊 Tap to Hear Word</Text>
            </Pressable>

            {/* Phonics Spelling Letters */}
            <View style={styles.spellingSection}>
              <Text style={styles.spellingLabel}>Spelling Letters:</Text>
              <View style={styles.spellingRow}>
                {spellingLetters.map((char, cIdx) => (
                  <Pressable
                    key={cIdx}
                    style={styles.spellingTile}
                    onPress={() => {
                      playSound('tap');
                      speakLetter(char);
                    }}>
                    <Text style={styles.spellingTileChar}>{char}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Fun Fact */}
            <Pressable style={styles.factBox} onPress={speakFact}>
              <Text style={styles.factEmoji}>💡</Text>
              <Text style={styles.factText}>{currentItem.fact}</Text>
            </Pressable>
          </Animated.View>

          {/* Card Navigation Controls */}
          <View style={styles.navControlsRow}>
            <Pressable style={styles.navButton} onPress={handlePrevWord}>
              <Text style={styles.navButtonText}>◀ Previous</Text>
            </Pressable>

            <Pressable
              style={[styles.navButton, styles.navButtonNext, { backgroundColor: currentCategory.color }]}
              onPress={handleNextWord}>
              <Text style={styles.navButtonTextNext}>Next ▶</Text>
            </Pressable>
          </View>

          {/* Learned badge & Switch to Quiz button */}
          <View style={styles.bottomCtaBox}>
            <Text style={styles.learnedTrackerText}>
              🌟 {learnedCount.size} words explored! Ready for the quiz?
            </Text>
            <BigButton
              title="Take Word Quiz & Win Stars! 🎯"
              subtitle="Test what you learned across categories"
              color="#FF8F00"
              onPress={handleStartQuiz}
            />
          </View>
        </ScrollView>
      )}

      {/* QUIZ MODE */}
      {mode === 'quiz' && currentQ && (
        <View style={styles.quizContainer}>
          {burstActive && <GrandCelebrationConfetti burstKey={burstKey} count={40} />}

          {/* Question Banner */}
          <Animated.View entering={FadeIn.duration(300)} style={styles.quizHeader}>
            <Text style={styles.quizSubTitle}>
              Question {qIdx + 1} of {questions.length} • {currentQ.categoryName}
            </Text>
            <Text style={styles.quizQuestionPrompt}>
              Can you find the {currentQ.targetName}?
            </Text>
            <Pressable
              style={styles.repeatPromptBtn}
              onPress={() => speak(`Can you find the ${currentQ.targetName}?`, { pitch: 1.1 })}>
              <Text style={styles.repeatPromptText}>🔊 Repeat Question</Text>
            </Pressable>
          </Animated.View>

          {/* 4 Choices Grid */}
          <View style={styles.optionsGrid}>
            {currentQ.options.map((opt, idx) => (
              <Animated.View
                key={`${qIdx}-${opt.name}-${idx}`}
                entering={FadeInUp.delay(idx * 70).springify()}
                style={styles.optionCardWrapper}>
                <Pressable
                  style={styles.optionCard}
                  onPress={() => handleOptionTap(opt.isCorrect)}>
                  <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                  <Text style={styles.optionName}>{opt.name}</Text>
                </Pressable>
              </Animated.View>
            ))}
          </View>

          {quizCompleted && (
            <Animated.View entering={FadeIn.duration(400)} style={styles.celebrationCard}>
              <Text style={styles.celebrationEmoji}>🎉 ⭐ 🏆</Text>
              <Text style={styles.celebrationTitle}>Super Word Master!</Text>
              <Text style={styles.celebrationSub}>
                You earned {starsForScore(clampScore(Math.round((score / 600) * 100)))} Stars!
              </Text>
            </Animated.View>
          )}
        </View>
      )}

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={2}
        levelTitle="Level 3: Learn Words"
        roundTitle="Picture Word Quiz!"
        roundSubtitle="Listen to each question and find the matching picture card!"
        instructions={[
          {
            icon: '👂',
            title: 'Listen to the Word',
            desc: 'Hear which picture word you need to find.',
          },
          {
            icon: '🖼️',
            title: 'Spot the Matching Card',
            desc: 'Look at the 4 picture options and choose the right one.',
          },
          {
            icon: '🎉',
            title: 'Celebrate with Stars!',
            desc: 'Earn points and huge confetti celebrations for correct answers!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Picture Word Quiz! Listen carefully to the word, then tap the matching picture card to score points and celebrate! Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#E65100"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  modeTabBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderBottomWidth: 2,
    borderBottomColor: '#FFE082',
  },
  modeTab: {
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
  modeTabActive: {
    backgroundColor: '#00E676',
    borderColor: '#B9F6CA',
    borderBottomColor: '#00A344',
  },
  modeTabText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#E65100',
  },
  modeTabTextActive: {
    color: '#FFFFFF',
  },
  exploreScroll: {
    padding: 16,
    paddingBottom: 40,
    alignItems: 'center',
  },
  categoryPillsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 14,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E0E0E0',
  },
  categoryPillEmoji: {
    fontSize: 18,
  },
  categoryPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#424242',
  },
  categoryPillTextSelected: {
    color: '#FFFFFF',
  },
  cardContainer: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 3,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  itemProgressText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#757575',
  },
  emojiTouchArea: {
    padding: 10,
    marginVertical: 4,
  },
  cardEmoji: {
    fontSize: 84,
  },
  cardWord: {
    fontSize: 32,
    fontWeight: '900',
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  speakButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 16,
  },
  speakButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  spellingSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 14,
  },
  spellingLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#616161',
    marginBottom: 6,
  },
  spellingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  spellingTile: {
    width: 38,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#BDBDBD',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  spellingTileChar: {
    fontSize: 20,
    fontWeight: '900',
    color: '#212121',
  },
  factBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  factEmoji: {
    fontSize: 22,
  },
  factText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#424242',
    lineHeight: 18,
  },
  navControlsRow: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
    maxWidth: 420,
    marginTop: 16,
  },
  navButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#EEEEEE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonNext: {
    backgroundColor: '#43A047',
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#616161',
  },
  navButtonTextNext: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bottomCtaBox: {
    width: '100%',
    maxWidth: 420,
    marginTop: 24,
    alignItems: 'center',
    gap: 10,
  },
  learnedTrackerText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#558B2F',
  },
  quizContainer: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
  },
  quizHeader: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFD54F',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 20,
  },
  quizSubTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FB8C00',
    marginBottom: 4,
  },
  quizQuestionPrompt: {
    fontSize: 22,
    fontWeight: '900',
    color: '#212121',
    textAlign: 'center',
    marginBottom: 8,
  },
  repeatPromptBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#FFF8E1',
  },
  repeatPromptText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F57F17',
  },
  optionsGrid: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  optionCardWrapper: {
    width: '48%',
  },
  optionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFE082',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  optionEmoji: {
    fontSize: 56,
    marginBottom: 8,
  },
  optionName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#37474F',
  },
  celebrationCard: {
    position: 'absolute',
    top: '30%',
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#4CAF50',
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
    color: '#2E7D32',
    marginBottom: 6,
  },
  celebrationSub: {
    fontSize: 16,
    fontWeight: '700',
    color: '#616161',
  },
});
