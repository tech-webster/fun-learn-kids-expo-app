/**
 * Level 9 — Count, Write & Sing.
 *
 * Combines three essential developmental milestones:
 * Part A: Count and write numbers (visual item arrays with toddler keypad).
 * Part B: Letter & number tracing guidance (touch drawing with dotted guides).
 * Part C: Nursery rhyme karaoke player with synchronized line speech.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RHYMES } from '@/data/learningData';
import type { RhymeEntry, StarCount } from '@/types/game';
import { playAnswerFeedback, playCelebration, playSound, speak, stopSpeaking } from '@/utils/audio';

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

export type Level9Props = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type Mode = 'count' | 'trace' | 'sing';

type CountChallenge = {
  emoji: string;
  count: number;
  name: string;
};

type GuidePoint = { x: number; y: number };
type GuideStroke = GuidePoint[];

const COUNT_CHALLENGES: CountChallenge[] = [
  { emoji: '⭐', count: 3, name: 'twinkling stars' },
  { emoji: '🍎', count: 2, name: 'red apples' },
  { emoji: '🎈', count: 4, name: 'colorful balloons' },
  { emoji: '🦆', count: 1, name: 'little yellow ducks' },
  { emoji: '🌸', count: 5, name: 'pretty flowers' },
];

const RHYME_IDS = [
  'rhyme-five-little-ducks',
  'rhyme-twinkle',
  'rhyme-humpty-dumpty',
  'rhyme-wheels-on-the-bus',
];

const KEYPAD_NUMBERS: number[] = Array.from({ length: 20 }, (_, index) => index + 1);

const TRACE_GUIDES: Record<string, GuideStroke[]> = {
  '1': [[{ x: 50, y: 10 }, { x: 50, y: 80 }]],
  '2': [[{ x: 20, y: 30 }, { x: 20, y: 80 }, { x: 50, y: 80 }, { x: 50, y: 30 }, { x: 80, y: 30 }, { x: 80, y: 60 }]],
  '3': [[{ x: 75, y: 30 }, { x: 75, y: 80 }, { x: 50, y: 80 }, { x: 50, y: 30 }, { x: 25, y: 30 }, { x: 25, y: 80 }]],
  '4': [[{ x: 25, y: 80 }, { x: 25, y: 30 }, { x: 75, y: 80 }]],
  '5': [[{ x: 50, y: 10 }, { x: 90, y: 10 }, { x: 90, y: 50 }, { x: 50, y: 50 }, { x: 50, y: 80 }, { x: 30, y: 80 }]],
  A: [
    [{ x: 30, y: 70 }, { x: 30, y: 12 }, { x: 70, y: 12 }, { x: 70, y: 70 }],
    [{ x: 30, y: 45 }, { x: 70, y: 45 }],
  ],
  C: [[{ x: 30, y: 12 }, { x: 70, y: 12 }, { x: 70, y: 70 }, { x: 30, y: 70 }, { x: 30, y: 12 }]],
  E: [
    [{ x: 30, y: 12 }, { x: 30, y: 70 }],
    [{ x: 30, y: 12 }, { x: 70, y: 12 }],
    [{ x: 30, y: 50 }, { x: 70, y: 50 }],
    [{ x: 30, y: 70 }, { x: 70, y: 70 }],
  ],
  G: [
    [{ x: 30, y: 12 }, { x: 70, y: 12 }, { x: 70, y: 70 }, { x: 30, y: 70 }, { x: 30, y: 12 }],
    [{ x: 30, y: 38 }, { x: 70, y: 38 }],
  ],
  I: [
    [{ x: 30, y: 12 }, { x: 30, y: 70 }],
    [{ x: 30, y: 35 }, { x: 70, y: 35 }],
  ],
  L: [
    [{ x: 30, y: 80 }, { x: 30, y: 12 }],
    [{ x: 30, y: 80 }, { x: 70, y: 80 }],
  ],
  O: [[{ x: 30, y: 12 }, { x: 70, y: 12 }, { x: 70, y: 70 }, { x: 30, y: 70 }, { x: 30, y: 12 }]],
  T: [
    [{ x: 50, y: 80 }, { x: 50, y: 12 }],
    [{ x: 30, y: 12 }, { x: 70, y: 12 }],
  ],
  U: [[{ x: 30, y: 80 }, { x: 30, y: 12 }, { x: 70, y: 12 }, { x: 70, y: 80 }, { x: 30, y: 80 }]],
};

const PAD_WIDTH = 320;
const PAD_HEIGHT = 240;
const GUIDE_TOLERANCE = 12;

type PadTouchEvent = {
  nativeEvent: {
    locationX: number;
    locationY: number;
  };
};

type TracePadProps = {
  guideKey: string;
  onTraceComplete: (percent: number) => void;
};

function samplePoints(points: GuidePoint[]): GuidePoint[] {
  const out: GuidePoint[] = [];
  if (points.length === 0) {
    return out;
  }
  if (points.length === 1) {
    out.push(points[0]);
    return out;
  }
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const steps = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 6));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

function TracePad({ guideKey, onTraceComplete }: TracePadProps) {
  const drawingRef = useRef(false);
  const drawnRef = useRef<GuidePoint[]>([]);
  const [guide] = useState<GuideStroke[]>(() => TRACE_GUIDES[guideKey] ?? TRACE_GUIDES['1']);
  const [drawn, setDrawn] = useState<GuidePoint[]>([]);
  const [percent, setPercent] = useState(0);

  const guideDots = useMemo<GuidePoint[]>(() => {
    const dots: GuidePoint[] = [];
    for (const stroke of guide) {
      for (let i = 0; i < stroke.length - 1; i += 1) {
        const a = stroke[i];
        const b = stroke[i + 1];
        const steps = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 8));
        for (let s = 0; s <= steps; s += 1) {
          const t = s / steps;
          dots.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        }
      }
    }
    return dots;
  }, [guide]);

  const drawnDots = useMemo(() => samplePoints(drawn), [drawn]);

  const computePercent = useCallback(
    (drawnPoints: GuidePoint[]): number => {
      if (guideDots.length === 0) {
        return 100;
      }
      const sampled = samplePoints(drawnPoints);
      let hits = 0;
      for (const g of guideDots) {
        let minDist = Number.POSITIVE_INFINITY;
        for (const d of sampled) {
          const dist = Math.hypot(d.x - g.x, d.y - g.y);
          if (dist < minDist) {
            minDist = dist;
          }
        }
        if (minDist <= GUIDE_TOLERANCE) {
          hits += 1;
        }
      }
      return Math.round((hits / guideDots.length) * 100);
    },
    [guideDots],
  );

  const normalize = (e: PadTouchEvent) => ({
    x: (e.nativeEvent.locationX / PAD_WIDTH) * 100,
    y: (e.nativeEvent.locationY / PAD_HEIGHT) * 100,
  });

  const handleStart = (e: PadTouchEvent) => {
    drawingRef.current = true;
    const first = [normalize(e)];
    drawnRef.current = first;
    setDrawn(first);
    return true;
  };

  const handleMove = (e: PadTouchEvent) => {
    if (!drawingRef.current) {
      return;
    }
    const next = [...drawnRef.current, normalize(e)];
    drawnRef.current = next;
    setDrawn(next);
  };

  const handleRelease = (e: PadTouchEvent) => {
    if (!drawingRef.current) {
      return;
    }
    drawingRef.current = false;
    const value = computePercent(drawnRef.current);
    setPercent(value);
    onTraceComplete(value);
  };

  return (
    <View
      style={styles.pad}
      onStartShouldSetResponder={() => true}
      onResponderGrant={handleStart}
      onResponderMove={handleMove}
      onResponderRelease={handleRelease}>
      {guideDots.map((dot, index) => (
        <View key={`guide-${index}`} style={[styles.guideDot, { left: `${dot.x}%`, top: `${dot.y}%` }]} />
      ))}
      {drawnDots.map((dot, index) => (
        <View key={`drawn-${index}`} style={[styles.drawnDot, { left: `${dot.x}%`, top: `${dot.y}%` }]} />
      ))}
      <Text style={styles.padPercent}>{percent}%</Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Component                                 */
/* -------------------------------------------------------------------------- */

export default function Level9CountWriteSing({ onComplete, onExit }: Level9Props) {
  const insets = useSafeAreaInsets();
  const schedule = useGameTimers();

  const [mode, setMode] = useState<Mode>('count');
  const [showRound2Welcome, setShowRound2Welcome] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [countRound, setCountRound] = useState(0);
  const [selectedNum, setSelectedNum] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [celebrate, setCelebrate] = useState(false);
  const [traceGuideKey, setTraceGuideKey] = useState('1');

  const [rhymeIndex, setRhymeIndex] = useState(0);
  const [activeLineIndex, setActiveLineIndex] = useState(0);
  const [isPlayingSong, setIsPlayingSong] = useState(false);

  const rhymes = useMemo(
    () =>
      RHYME_IDS.map((id) => RHYMES.find((r) => r.id === id)).filter(
        (r): r is RhymeEntry => Boolean(r),
      ),
    [],
  );
  const activeRhyme = rhymes[Math.min(rhymeIndex, rhymes.length - 1)] ?? rhymes[0];

  const currentChallenge = COUNT_CHALLENGES[countRound];

  const isFirstMountRef = useRef(true);

  // Stop all audio on unmount
  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  const handleStartRound2FromModal = useCallback(() => {
    setShowRound2Welcome(false);
    playSound('pop');
    void speak('Trace the number! Follow the dotted guide with your finger!', { interrupt: true });
  }, []);

  /* Voice narration on round start. */
  useEffect(() => {
    if (mode === 'count' && currentChallenge) {
      const delay = isFirstMountRef.current ? 500 : 100;
      isFirstMountRef.current = false;
      schedule(() => {
        void speak(`Can you count the ${currentChallenge.name}?`);
      }, delay);
    }
  }, [mode, currentChallenge, schedule]);

  const handleKeypadPress = useCallback(
    (num: number) => {
      if (!currentChallenge || selectedNum !== null) {
        return;
      }
      setSelectedNum(num);

      if (num === currentChallenge.count) {
        playSound('celebrate');
        setBurstKey((k) => k + 1);
        setScore((prev) => Math.min(100, prev + 20));
        void speak(`Woohoo! That's right! Exactly ${num} ${currentChallenge.name}!`);

        schedule(() => {
          setSelectedNum(null);
          if (countRound < COUNT_CHALLENGES.length - 1) {
            setCountRound((prev) => prev + 1);
          } else {
            // Counting complete — guide the child through tracing the last number.
            setTraceGuideKey(String(currentChallenge.count));
            setMode('trace');
            setShowRound2Welcome(true);
            playSound('star');
          }
        }, 1400);
      } else {
        playSound('incorrect');
        void speak('Good try! Count again: one by one!');
        schedule(() => setSelectedNum(null), 800);
      }
    },
    [currentChallenge, countRound, schedule, selectedNum],
  );

  const handleTraceComplete = useCallback(
    (percent: number) => {
      if (percent >= 50) {
        playSound('celebrate');
        setBurstKey((k) => k + 1);
        setScore((prev) => Math.min(100, prev + 20));
        void speak('Woohoo! Great tracing! Super job!');

        schedule(() => {
          setMode('sing');
          playSound('star');
        }, 1400);
      } else {
        playSound('incorrect');
        void speak('Good try! Keep practicing a little more!');
      }
    },
    [schedule],
  );

  const handleSingRhyme = useCallback(() => {
    if (isPlayingSong) {
      stopSpeaking();
      setIsPlayingSong(false);
      return;
    }

    setIsPlayingSong(true);
    playSound('star');

    const lines = activeRhyme.lines;
    lines.forEach((line, idx) => {
      schedule(() => {
        setActiveLineIndex(idx);
        void speak(line, { interrupt: true });
        if (idx === lines.length - 1) {
          setIsPlayingSong(false);
          setScore((prev) => Math.min(100, prev + 20));
        }
      }, idx * 2800);
    });
  }, [activeRhyme, isPlayingSong, schedule]);

  const handleFinish = useCallback(
    (final: number) => {
      playSound('unlock');
      playCelebration();
      void speak('Super counting and singing! You did amazing!', { interrupt: true });
      schedule(() => onComplete(starsForScore(final), clampScore(final)), 1400);
    },
    [onComplete, schedule],
  );

  if (celebrate) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 20 }]}>
        <View style={styles.celebrateCard}>
          <Text style={styles.celebrateEmoji}>🎶⭐</Text>
          <Text style={styles.celebrateTitle}>Super Singer & Counter!</Text>
          <Text style={styles.celebrateSubtitle}>
            You counted objects, traced numbers and sang nursery rhymes!
          </Text>
          <Burst burstKey={888} count={24} />
          <BigButton title="Collect Stars ▶" onPress={() => handleFinish(score)} color="#2E7D32" />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }]}>
      <LevelHud
        title="Level 9: Count, Write & Sing"
        emoji="🔢"
        round={
          mode === 'count' ? countRound : mode === 'trace' ? 0 : Math.min(rhymeIndex, rhymes.length - 1)
        }
        totalRounds={
          mode === 'count'
            ? COUNT_CHALLENGES.length
            : mode === 'trace'
              ? 1
              : Math.max(rhymes.length, 1)
        }
        score={score}
        onExit={onExit}
        accent="#1E88E5"
      />

      {mode === 'count' && currentChallenge ? (
        <ScrollView contentContainerStyle={styles.contentScroll}>
          <View style={styles.countCard}>
            <Text style={styles.countTitle}>How many can you count?</Text>
            <View style={styles.emojiGrid}>
              {Array.from({ length: currentChallenge.count }).map((_, index) => (
                <Text key={index} style={styles.gridEmoji}>
                  {currentChallenge.emoji}
                </Text>
              ))}
            </View>
          </View>

          <View style={styles.keypadGrid}>
            {KEYPAD_NUMBERS.map((num) => {
              const isSelected = selectedNum === num;
              const isCorrect = isSelected && num === currentChallenge.count;
              const isWrong = isSelected && num !== currentChallenge.count;

              return (
                <Pressable
                  key={num}
                  onPress={() => handleKeypadPress(num)}
                  style={({ pressed }) => [
                    styles.keypadBtn,
                    isCorrect && styles.keypadBtnCorrect,
                    isWrong && styles.keypadBtnWrong,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.keypadNum}>{num}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {mode === 'trace' ? (
        <ScrollView contentContainerStyle={styles.contentScroll}>
          <View style={styles.traceCard}>
            <Text style={styles.countTitle}>Trace the number!</Text>
            <Text style={styles.countSubtitle}>Follow the dotted guide with your finger.</Text>
            <TracePad guideKey={traceGuideKey} onTraceComplete={handleTraceComplete} />
          </View>
        </ScrollView>
      ) : null}

      {mode === 'sing' ? (
        <ScrollView contentContainerStyle={styles.contentScroll}>
          <View style={styles.rhymeCard}>
            <Text style={styles.rhymeEmoji}>{activeRhyme.emoji}</Text>
            <Text style={styles.rhymeTitle}>{activeRhyme.title}</Text>

            <View style={styles.lyricsBox}>
              {activeRhyme.lines.map((line, idx) => (
                <Text
                  key={idx}
                  style={[
                    styles.lyricLine,
                    isPlayingSong && activeLineIndex === idx && styles.lyricLineActive,
                  ]}>
                  {line}
                </Text>
              ))}
            </View>

            <Pressable onPress={handleSingRhyme} style={styles.singBtn}>
              <Text style={styles.singBtnText}>
                {isPlayingSong ? '⏸️ Pause Sing-Along' : '▶️ Sing Together!'}
              </Text>
            </Pressable>

            <View style={styles.rhymeListRow}>
              {rhymes.map((rhyme, idx) => (
                <Pressable
                  key={rhyme.id}
                  onPress={() => {
                    setRhymeIndex(idx);
                    setActiveLineIndex(0);
                    stopSpeaking();
                    playSound('pop');
                  }}
                  style={[styles.miniRhymeBtn, rhymeIndex === idx && styles.miniRhymeBtnActive]}>
                  <Text style={styles.miniRhymeEmoji}>{rhyme.emoji}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.celebrateButtonWrap}>
            <BigButton title="Finish Level 9 🏆" onPress={() => setCelebrate(true)} color="#2E7D32" />
          </View>
        </ScrollView>
      ) : null}

      {burstKey > 0 ? <GrandCelebrationConfetti burstKey={burstKey} count={40} /> : null}

      <RoundWelcomeModal
        visible={showRound2Welcome}
        roundNumber={2}
        totalRounds={3}
        levelTitle="Level 9: Count, Write & Sing"
        roundTitle="Trace the Numbers & Letters!"
        roundSubtitle="Follow the dotted guide with your finger to write!"
        instructions={[
          {
            icon: '👆',
            title: 'Touch the Screen',
            desc: 'Place your finger on the starting dot.',
          },
          {
            icon: '✍️',
            title: 'Trace along the Guide',
            desc: 'Follow the glowing line smoothly to draw the shape.',
          },
          {
            icon: '🎉',
            title: 'Score & Sing Along!',
            desc: 'Complete the trace to celebrate and unlock cheerful nursery rhymes!',
          },
        ]}
        spokenPrompt="Welcome to Round 2! Trace the numbers and letters! Follow the dotted line with your finger. Let's play!"
        onStart={handleStartRound2FromModal}
        accentColor="#1E88E5"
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
  countCard: {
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
  countTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1565C0',
    marginBottom: 12,
    textAlign: 'center',
  },
  countSubtitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#546E7A',
    textAlign: 'center',
    marginBottom: 12,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
    minHeight: 80,
    alignItems: 'center',
  },
  gridEmoji: {
    fontSize: 48,
  },
  keypadGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    maxWidth: 360,
    justifyContent: 'center',
    marginTop: 10,
  },
  keypadBtn: {
    width: 62,
    height: 62,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#64B5F6',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keypadBtnCorrect: {
    backgroundColor: '#C8E6C9',
    borderColor: '#43A047',
  },
  keypadBtnWrong: {
    backgroundColor: '#FFCDD2',
    borderColor: '#E53935',
  },
  keypadNum: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0D47A1',
  },
  traceCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    borderWidth: 4,
    borderColor: '#90CAF9',
    padding: 20,
    alignItems: 'center',
    marginVertical: 10,
  },
  pad: {
    width: PAD_WIDTH,
    height: PAD_HEIGHT,
    borderRadius: 20,
    borderWidth: 4,
    borderColor: '#FFB74D',
    backgroundColor: '#FFFDF5',
    overflow: 'hidden',
    marginVertical: 12,
  },
  guideDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    marginLeft: -4,
    marginTop: -4,
    borderRadius: 4,
    backgroundColor: '#FFB74D',
  },
  drawnDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    marginLeft: -4,
    marginTop: -4,
    borderRadius: 4,
    backgroundColor: '#4FC3F7',
  },
  padPercent: {
    position: 'absolute',
    top: 8,
    right: 10,
    fontSize: 16,
    fontWeight: '900',
    color: '#0277BD',
  },
  rhymeCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    borderWidth: 4,
    borderColor: '#90CAF9',
    padding: 20,
    alignItems: 'center',
    marginVertical: 10,
  },
  rhymeEmoji: {
    fontSize: 54,
  },
  rhymeTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0D47A1',
    marginVertical: 6,
    textAlign: 'center',
  },
  lyricsBox: {
    width: '100%',
    backgroundColor: '#F5F9FD',
    borderRadius: 18,
    padding: 14,
    marginVertical: 10,
    gap: 6,
  },
  lyricLine: {
    fontSize: 16,
    fontWeight: '600',
    color: '#455A64',
    textAlign: 'center',
  },
  lyricLineActive: {
    color: '#E65100',
    fontWeight: '900',
    backgroundColor: '#FFF9C4',
    borderRadius: 8,
  },
  singBtn: {
    backgroundColor: '#43A047',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 20,
    marginTop: 8,
  },
  singBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  rhymeListRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  miniRhymeBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F0F4C3',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#DCE775',
  },
  miniRhymeBtnActive: {
    backgroundColor: '#FFD54F',
    borderColor: '#FFA000',
  },
  miniRhymeEmoji: {
    fontSize: 24,
  },
  celebrateButtonWrap: {
    marginTop: 16,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  celebrateCard: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    padding: 28,
    borderRadius: 32,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#64B5F6',
  },
  celebrateEmoji: {
    fontSize: 64,
  },
  celebrateTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0D47A1',
    marginTop: 10,
  },
  celebrateSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#455A64',
    textAlign: 'center',
    marginVertical: 12,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
});
