/**
 * Level 10 — Body Parts: Learn, Read and Write.
 *
 * Interactive body anatomy exploration for young learners:
 * Part 1: Tap the cartoon character to explore and read aloud body parts.
 * Part 2: Body parts matching challenge ("Where is the nose?").
 * Part 3: Missing letters spelling puzzle with big letter tiles.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BODY_PARTS, getBodyPart } from '@/data/learningData';
import type { BodyPartEntry, StarCount } from '@/types/game';
import { playAnswerFeedback, playCelebration, playSound, speak, speakLetter, stopSpeaking } from '@/utils/audio';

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

export type Level10Props = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type Step = 'explore' | 'quiz' | 'spell';

type CharacterZone = {
  key: string;
  label: string;
  emoji: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

const CHARACTER_SIZE = { width: 320, height: 380 };
const SKIN = '#FFCC99';
const SOFT_SKIN = '#F0A868';
const ACCENT = '#FF6B9D';

const ZONES: CharacterZone[] = [
  { key: 'head', label: 'Head', emoji: '🙂', left: 90, top: 0, width: 140, height: 140 },
  { key: 'eye-left', label: 'Eyes', emoji: '👀', left: 108, top: 52, width: 46, height: 24 },
  { key: 'eye-right', label: 'Eyes', emoji: '👀', left: 166, top: 52, width: 46, height: 24 },
  { key: 'ear-left', label: 'Ears', emoji: '👂', left: 62, top: 40, width: 34, height: 60 },
  { key: 'ear-right', label: 'Ears', emoji: '👂', left: 224, top: 40, width: 34, height: 60 },
  { key: 'nose', label: 'Nose', emoji: '👃', left: 142, top: 82, width: 36, height: 34 },
  { key: 'mouth', label: 'Mouth', emoji: '👄', left: 114, top: 112, width: 84, height: 28 },
  { key: 'arm-left', label: 'Arms', emoji: '💪', left: 60, top: 138, width: 30, height: 130 },
  { key: 'hand-left', label: 'Hands', emoji: '🤲', left: 48, top: 232, width: 46, height: 46 },
  { key: 'fingers-left', label: 'Fingers', emoji: '🖐️', left: 30, top: 246, width: 34, height: 12 },
  { key: 'arm-right', label: 'Arms', emoji: '💪', left: 230, top: 138, width: 30, height: 130 },
  { key: 'hand-right', label: 'Hands', emoji: '🤲', left: 234, top: 232, width: 46, height: 46 },
  { key: 'fingers-right', label: 'Fingers', emoji: '🖐️', left: 258, top: 248, width: 34, height: 12 },
  { key: 'leg-left', label: 'Legs', emoji: '🧍', left: 108, top: 268, width: 44, height: 62 },
  { key: 'knee-left', label: 'Knees', emoji: '🦵', left: 108, top: 266, width: 44, height: 16 },
  { key: 'leg-right', label: 'Legs', emoji: '🧍', left: 168, top: 268, width: 44, height: 62 },
  { key: 'knee-right', label: 'Knees', emoji: '🦵', left: 168, top: 266, width: 44, height: 16 },
  { key: 'foot-left', label: 'Feet', emoji: '🦶', left: 92, top: 326, width: 56, height: 26 },
  { key: 'foot-right', label: 'Feet', emoji: '🦶', left: 172, top: 326, width: 56, height: 26 },
];

const ZONE_TO_PART_NAME: Record<string, string> = {
  head: 'Head',
  'eye-left': 'Eyes',
  'eye-right': 'Eyes',
  'ear-left': 'Ears',
  'ear-right': 'Ears',
  nose: 'Nose',
  mouth: 'Mouth',
  'arm-left': 'Arms',
  'arm-right': 'Arms',
  'hand-left': 'Hands',
  'hand-right': 'Hands',
  'fingers-left': 'Fingers',
  'fingers-right': 'Fingers',
  'leg-left': 'Legs',
  'leg-right': 'Legs',
  'knee-left': 'Knees',
  'knee-right': 'Knees',
  'foot-left': 'Feet',
  'foot-right': 'Feet',
};

const ZONE_BG: Record<string, string> = {
  head: SKIN,
  'ear-left': SOFT_SKIN,
  'ear-right': SOFT_SKIN,
  'eye-left': '#FFFFFF',
  'eye-right': '#FFFFFF',
  nose: '#FF8A65',
  mouth: '#F06292',
  'arm-left': SKIN,
  'arm-right': SKIN,
  'hand-left': SKIN,
  'hand-right': SKIN,
  'fingers-left': SKIN,
  'fingers-right': SKIN,
  'leg-left': SKIN,
  'leg-right': SKIN,
  'knee-left': SKIN,
  'knee-right': SKIN,
  'foot-left': SOFT_SKIN,
  'foot-right': SOFT_SKIN,
};

export default function Level10BodyParts({ onComplete, onExit }: Level10Props) {
  const insets = useSafeAreaInsets();
  const schedule = useGameTimers();

  const [step, setStep] = useState<Step>('explore');
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [selectedPart, setSelectedPart] = useState<BodyPartEntry>(BODY_PARTS[0]);
  const [selectedZoneKey, setSelectedZoneKey] = useState<string | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [spellLetters, setSpellLetters] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [celebrate, setCelebrate] = useState(false);

  const quizTargets = useMemo(() => BODY_PARTS.slice(0, 5), []);
  const currentQuiz = quizTargets[quizIndex];

  const targetLetters = useMemo(
    () => selectedPart.spelling.map((letter) => letter.toUpperCase()),
    [selectedPart],
  );

  const scrambledLetters = useMemo(
    () => [...selectedPart.spelling].sort((a, b) => b.localeCompare(a)),
    [selectedPart],
  );

  const isFirstMountRef = useRef(true);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  const handleStartRound2FromModal = useCallback(() => {
    setShowRound2Welcome(false);
    playSound('pop');
    if (currentQuiz) {
      schedule(() => void speak(`Where is the ${currentQuiz.name}?`, { interrupt: true }), 300);
    }
  }, [currentQuiz, schedule]);

  useEffect(() => {
    if (step === 'explore') {
      const delay = isFirstMountRef.current ? 500 : 100;
      isFirstMountRef.current = false;
      schedule(() => {
        void speak(`This is your ${selectedPart.name}! ${selectedPart.definition}`);
      }, delay);
    }
  }, [step, selectedPart, schedule]);

  const handleZonePress = useCallback(
    (zone: CharacterZone) => {
      const partName = ZONE_TO_PART_NAME[zone.key];
      const part = partName ? BODY_PARTS.find((entry) => entry.name === partName) : undefined;
      if (!part) {
        return;
      }
      setSelectedPart(part);
      setSelectedZoneKey(zone.key);
      playSound('pop');
      setSpellLetters([]);
      void speak(`${part.name}. ${part.definition}`, { interrupt: true });
      setScore((prev) => prev + 5);
    },
    [],
  );

  const handleQuizAnswer = useCallback(
    (partId: string) => {
      const part = getBodyPart(partId);
      if (!part) {
        return;
      }
      if (part.id === currentQuiz?.id) {
        playSound('celebrate');
        setBurstKey((k) => k + 1);
        setScore((prev) => prev + 20);
        setSelectedPart(part);
        setSelectedZoneKey(null);
        let bodyQuizAdvanced = false;
        const advanceBodyQuiz = () => {
          if (bodyQuizAdvanced) return;
          bodyQuizAdvanced = true;
          if (quizIndex < quizTargets.length - 1) {
            setQuizIndex((prev) => prev + 1);
          } else {
            setStep('spell');
            playSound('star');
            void speak('Now let us practice spelling the body parts with letter tiles!');
          }
        };

        void speak(`Woohoo! Yes! You found the ${part.name}! Wonderful!`, {
          interrupt: true,
          pitch: 1.15,
          onDone: () => {
            setTimeout(advanceBodyQuiz, 600);
          },
        });

        schedule(advanceBodyQuiz, 3200);
      } else {
        playSound('incorrect');
        void speak(`Almost! Look for the ${currentQuiz?.name}!`, { interrupt: true });
      }
    },
    [currentQuiz, quizIndex, quizTargets, schedule],
  );

  const handleTilePress = useCallback(
    (letter: string) => {
      const nextIndex = spellLetters.length;
      const expected = targetLetters[nextIndex];

      if (expected && letter === expected) {
        playSound('pop');
        void speakLetter(letter);
        const updated = [...spellLetters, letter];
        setSpellLetters(updated);

        if (updated.length === targetLetters.length) {
          playAnswerFeedback(true);
          setScore((prev) => prev + 20);

          let spellCelebrated = false;
          const celebrateSpelling = () => {
            if (spellCelebrated) return;
            spellCelebrated = true;
            playCelebration();
            setCelebrate(true);
          };

          void speak(`Awesome! You spelled ${selectedPart.name}!`, {
            interrupt: true,
            onDone: () => {
              setTimeout(celebrateSpelling, 600);
            },
          });

          schedule(celebrateSpelling, 3000);
        }
      } else {
        playSound('incorrect');
        const fallback = targetLetters[nextIndex];
        void speak(`Try again! Next letter is ${fallback ?? ''}`, { interrupt: true });
      }
    },
    [schedule, selectedPart, spellLetters, targetLetters],
  );

  const handleFinish = useCallback(
    (final: number) => {
      playSound('unlock');
      playCelebration();
      void speak('Amazing body parts! You are a body expert!', { interrupt: true });
      schedule(() => onComplete(starsForScore(final), clampScore(final)), 1400);
    },
    [onComplete, schedule],
  );

  if (celebrate) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 20 }]}>
        <View style={styles.celebrateCard}>
          <Text style={styles.celebrateEmoji}>🧒⭐</Text>
          <Text style={styles.celebrateTitle}>Body Parts Champion!</Text>
          <Text style={styles.celebrateSubtitle}>
            You identified all the parts of the human body and spelled them correctly!
          </Text>
          <Burst burstKey={777} count={24} />
          <BigButton title="Collect Stars ▶" onPress={() => handleFinish(score)} color="#00897B" />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }]}>
      <LevelHud
        title="Level 10: Body Parts"
        emoji="🧒"
        round={step === 'explore' ? 0 : step === 'quiz' ? quizIndex : 2}
        totalRounds={step === 'explore' ? 1 : step === 'quiz' ? Math.max(quizTargets.length, 1) : 1}
        score={score}
        onExit={onExit}
        accent="#00897B"
      />

      {step === 'explore' ? (
        <ScrollView contentContainerStyle={styles.contentScroll}>
          <View style={styles.activeCard}>
            <Text style={styles.cardEmoji}>{selectedPart.emoji}</Text>
            <Text style={styles.cardTitle}>{selectedPart.name}</Text>
            <Text style={styles.cardDesc}>{selectedPart.definition}</Text>
            <Text style={styles.cardFact}>💡 {selectedPart.funFact}</Text>

            <Pressable
              onPress={() =>
                void speak(`This is your ${selectedPart.name}! ${selectedPart.definition}`, { interrupt: true })
              }
              style={styles.listenBtn}>
              <Text style={styles.listenBtnText}>🔊 Say Explanation</Text>
            </Pressable>
          </View>

          <View style={styles.characterWrap}>
            <View style={styles.characterBody}>
              {ZONES.map((zone) => (
                <Pressable
                  key={zone.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Body part ${zone.label}`}
                  onPress={() => handleZonePress(zone)}
                  style={({ pressed }) => [
                    styles.zone,
                    {
                      left: zone.left,
                      top: zone.top,
                      width: zone.width,
                      height: zone.height,
                      backgroundColor: ZONE_BG[zone.key] ?? SKIN,
                      borderColor: selectedZoneKey === zone.key ? ACCENT : 'transparent',
                    },
                    pressed && styles.zonePressed,
                  ]}>
                  <Text style={styles.zoneEmoji}>{zone.emoji}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Text style={styles.hint}>Tap any body part on the character! 👆</Text>
        </ScrollView>
      ) : null}

      {step === 'quiz' ? (
        <ScrollView contentContainerStyle={styles.contentScroll}>
          <View style={styles.quizPromptCard}>
            <Text style={styles.quizPromptTitle}>Can you find the:</Text>
            <Text style={styles.quizTargetName}>{currentQuiz?.name}?</Text>
            <Pressable
              onPress={() => void speak(`Can you find the ${currentQuiz?.name}?`, { interrupt: true })}
              style={styles.listenBtn}>
              <Text style={styles.listenBtnText}>🔊 Repeat Prompt</Text>
            </Pressable>
          </View>

          <View style={styles.zonesGrid}>
            {ZONES.map((zone) => {
              const part = ZONE_TO_PART_NAME[zone.key]
                ? getBodyPart(ZONE_TO_PART_NAME[zone.key])
                : undefined;
              return (
                <Pressable
                  key={zone.key}
                  onPress={() => part && handleQuizAnswer(part.id)}
                  style={({ pressed }) => [styles.quizZoneBtn, pressed && styles.zonePressed]}>
                  <Text style={styles.zoneEmoji}>{zone.emoji}</Text>
                  <Text style={styles.quizZoneName}>{zone.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {step === 'spell' ? (
        <ScrollView contentContainerStyle={styles.contentScroll}>
          <View style={styles.activeCard}>
            <Text style={styles.cardEmoji}>{selectedPart.emoji}</Text>
            <Text style={styles.cardTitle}>{selectedPart.name}</Text>

            <View style={styles.slotsRow}>
              {targetLetters.map((char, index) => (
                <View key={index} style={styles.slotBox}>
                  <Text style={styles.slotLetter}>{spellLetters[index] ?? '_'}</Text>
                </View>
              ))}
            </View>

            <View style={styles.tilesRow}>
              {scrambledLetters.map((char, index) => (
                <Pressable key={index} onPress={() => handleTilePress(char)} style={styles.tileBtn}>
                  <Text style={styles.tileChar}>{char}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : null}

      {/* Step tabs */}
      <View style={styles.stepTabs}>
        <Pressable
          onPress={() => setStep('explore')}
          style={[styles.stepBtn, step === 'explore' && styles.stepBtnActive]}>
          <Text style={[styles.stepText, step === 'explore' && styles.stepTextActive]}>
            🔍 1. Explore
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setStep('quiz');
            setShowRound2Welcome(true);
          }}
          style={[styles.stepBtn, step === 'quiz' && styles.stepBtnActive]}>
          <Text style={[styles.stepText, step === 'quiz' && styles.stepTextActive]}>
            🎯 2. Find Part
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setStep('spell');
            setSpellLetters([]);
          }}
          style={[styles.stepBtn, step === 'spell' && styles.stepBtnActive]}>
          <Text style={[styles.stepText, step === 'spell' && styles.stepTextActive]}>
            🔤 3. Spell
          </Text>
        </Pressable>
      </View>

      {step === 'quiz' && burstKey > 0 ? (
        <GrandCelebrationConfetti burstKey={burstKey} count={40} />
      ) : null}

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={3}
        levelTitle="Level 10: Body Parts"
        roundTitle="Find the Body Part!"
        roundSubtitle="Listen to the question and find where each body part is!"
        instructions={[
          {
            icon: '👂',
            title: 'Listen to the Prompt',
            desc: 'Hear which body part to find on the character.',
          },
          {
            icon: '🎯',
            title: 'Tap the Body Part',
            desc: 'Tap the matching part or option on screen.',
          },
          {
            icon: '🎉',
            title: 'Celebrate and Score!',
            desc: 'Earn stars and enjoy flying confetti celebrations!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Find the Body Part! Listen to the prompt, then tap where each body part is on the cartoon friend. Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#00897B"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  contentScroll: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  activeCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 26,
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    padding: 20,
    alignItems: 'center',
    marginVertical: 10,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
  },
  cardEmoji: {
    fontSize: 64,
  },
  cardTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#00796B',
    marginTop: 4,
  },
  cardDesc: {
    fontSize: 16,
    fontWeight: '600',
    color: '#455A64',
    textAlign: 'center',
    marginVertical: 6,
  },
  cardFact: {
    fontSize: 14,
    fontWeight: '600',
    color: '#004D40',
    backgroundColor: '#E0F2F1',
    padding: 10,
    borderRadius: 14,
    marginTop: 6,
    textAlign: 'center',
  },
  listenBtn: {
    backgroundColor: '#E0F2F1',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 16,
    marginTop: 10,
  },
  listenBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#00796B',
  },
  characterWrap: {
    width: CHARACTER_SIZE.width,
    height: CHARACTER_SIZE.height,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  characterBody: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  zone: {
    position: 'absolute',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  zonePressed: {
    opacity: 0.75,
  },
  zoneEmoji: {
    fontSize: 22,
  },
  hint: {
    fontSize: 15,
    fontWeight: '700',
    color: '#00695C',
    textAlign: 'center',
    marginTop: 8,
  },
  stepTabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginVertical: 6,
  },
  stepBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#80CBC4',
    borderRadius: 18,
    paddingVertical: 10,
    alignItems: 'center',
    minHeight: 46,
    justifyContent: 'center',
  },
  stepBtnActive: {
    backgroundColor: '#B2DFDB',
    borderColor: '#00796B',
  },
  stepText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#37474F',
  },
  stepTextActive: {
    color: '#004D40',
  },
  quizPromptCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    borderWidth: 4,
    borderColor: '#80CBC4',
    padding: 20,
    alignItems: 'center',
    marginVertical: 12,
  },
  quizPromptTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#546E7A',
  },
  quizTargetName: {
    fontSize: 32,
    fontWeight: '900',
    color: '#00796B',
    marginVertical: 4,
  },
  zonesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginVertical: 10,
  },
  quizZoneBtn: {
    width: 100,
    height: 90,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#80CBC4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizZoneName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#004D40',
    marginTop: 4,
  },
  slotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 14,
  },
  slotBox: {
    width: 44,
    height: 48,
    backgroundColor: '#F5F5F5',
    borderBottomWidth: 3,
    borderBottomColor: '#00796B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotLetter: {
    fontSize: 24,
    fontWeight: '900',
    color: '#004D40',
  },
  tilesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginTop: 10,
  },
  tileBtn: {
    width: 50,
    height: 50,
    backgroundColor: '#E0F2F1',
    borderWidth: 2,
    borderColor: '#00796B',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileChar: {
    fontSize: 24,
    fontWeight: '900',
    color: '#00796B',
  },
  celebrateCard: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    padding: 28,
    borderRadius: 32,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#80CBC4',
  },
  celebrateEmoji: {
    fontSize: 64,
  },
  celebrateTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#004D40',
    marginTop: 10,
  },
  celebrateSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#455A64',
    textAlign: 'center',
    marginVertical: 12,
  },
});
