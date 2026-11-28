/**
 * Level 2 — Match It.
 *
 * Six categories (alphabets, numbers, animals, fruits, vegetables, colours).
 * Each round shows 3–4 cards on the left and the same number shuffled on the
 * right. Tap a left card, then its partner on the right: a coloured connection
 * line, star burst and cheer confirm the match.
 *
 * Three rounds, 1–3 stars, scores are 0–100.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ALPHABET,
  NUMBERS,
  VOCABULARY_BY_CATEGORY,
} from '@/data/learningData';
import type { StarCount, VocabularyItem } from '@/types/game';
import { playSound, speak, stopSpeaking } from '@/utils/audio';

import {
  BigButton,
  Burst,
  KID,
  LevelHud,
  candyColor,
  clampScore,
  starsForScore,
  useGameTimers,
} from './gameUi';

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

export type Level2MatchItProps = {
  onComplete: (stars: StarCount, score: number) => void;
  onExit: () => void;
};

type MatchCategory =
  | 'alphabet'
  | 'numbers'
  | 'animals'
  | 'fruits'
  | 'vegetables'
  | 'colors';

type CellKind = 'letter' | 'number' | 'emoji' | 'swatch';

type MatchPair = {
  id: string;
  kind: CellKind;
  leftText: string;
  leftEmoji: string;
  leftColor: string;
  rightText: string;
  /** Short sentence spoken when the pair is selected / matched. */
  spoken: string;
  color: string;
};

type MatchRound = {
  pairs: MatchPair[];
  /** Right-hand position → index into `pairs`. Fixed derangements. */
  rightOrder: number[];
};

type Hint = { pairId: string; text: string };

/* -------------------------------------------------------------------------- */
/*                                  Content                                   */
/* -------------------------------------------------------------------------- */

const TOTAL_ROUNDS = 3;
const ROUND_SIZES = [3, 4, 4] as const;
/** Derangements so a right card never lines up with its left partner. */
const RIGHT_ORDER: Record<number, number[]> = {
  3: [2, 0, 1],
  4: [2, 0, 3, 1],
};

const CATEGORIES: {
  id: MatchCategory;
  title: string;
  emoji: string;
  color: string;
}[] = [
  { id: 'alphabet', title: 'Alphabets', emoji: '🔤', color: '#FF6B9D' },
  { id: 'numbers', title: 'Numbers', emoji: '🔢', color: '#4DB8FF' },
  { id: 'animals', title: 'Animals', emoji: '🐾', color: '#FFA931' },
  { id: 'fruits', title: 'Fruits', emoji: '🍎', color: '#6ADB8B' },
  { id: 'vegetables', title: 'Vegetables', emoji: '🥕', color: '#FFD93D' },
  { id: 'colors', title: 'Colors', emoji: '🎨', color: '#B388FF' },
];

const CATEGORY_META = new Map(CATEGORIES.map((entry) => [entry.id, entry]));

function vocabPair(item: VocabularyItem): Omit<MatchPair, 'color'> {
  return {
    id: item.id,
    kind: 'emoji',
    leftText: item.name,
    leftEmoji: item.emoji,
    leftColor: '',
    rightText: item.name,
    spoken: item.sound ? `${item.name}. ${item.sound}` : `${item.name}.`,
  };
}

/** Pure, deterministic pair pool for a category. */
function buildPool(category: MatchCategory): Omit<MatchPair, 'color'>[] {
  switch (category) {
    case 'alphabet':
      return ALPHABET.map((entry) => ({
        id: `alpha-${entry.letter}`,
        kind: 'letter' as const,
        leftText: entry.letter,
        leftEmoji: entry.emoji,
        leftColor: '',
        rightText: entry.lowercase,
        spoken: `${entry.letter}. ${entry.letter} is for ${entry.word}.`,
      }));
    case 'numbers':
      return NUMBERS.slice(0, 20).map((entry) => ({
        id: `number-${entry.value}`,
        kind: 'number' as const,
        leftText: String(entry.value),
        leftEmoji: entry.emoji,
        leftColor: '',
        rightText: entry.word,
        spoken: `${entry.value}. ${entry.word}.`,
      }));
    case 'animals':
      return VOCABULARY_BY_CATEGORY.animals.map(vocabPair);
    case 'fruits':
      return VOCABULARY_BY_CATEGORY.fruits.map(vocabPair);
    case 'vegetables':
      return VOCABULARY_BY_CATEGORY.vegetables.map(vocabPair);
    case 'colors':
      return VOCABULARY_BY_CATEGORY.colors.map((item) => ({
        id: item.id,
        kind: 'swatch' as const,
        leftText: item.name,
        leftEmoji: item.emoji,
        leftColor: item.colorHex ?? '#BDBDBD',
        rightText: item.name,
        spoken: `${item.name}.`,
      }));
    default:
      return [];
  }
}

function buildRounds(category: MatchCategory): MatchRound[] {
  const pool = buildPool(category);
  let cursor = 0;

  return ROUND_SIZES.map((size, roundIndex) => {
    const pairs: MatchPair[] = [];
    for (let index = 0; index < size; index += 1) {
      const item = pool[(cursor + index) % pool.length];
      if (!item) {
        continue;
      }
      pairs.push({ ...item, color: candyColor(roundIndex * 6 + index) });
    }
    cursor += size + 1;
    return {
      pairs,
      rightOrder: RIGHT_ORDER[size] ?? pairs.map((_, index) => index),
    };
  });
}

/* -------------------------------------------------------------------------- */
/*                           Animation recipes                                */
/* -------------------------------------------------------------------------- */

function startWiggle(value: SharedValue<number>): void {
  value.value = withSequence(
    withTiming(-9, { duration: 55 }),
    withTiming(8, { duration: 55 }),
    withTiming(-6, { duration: 55 }),
    withTiming(5, { duration: 55 }),
    withTiming(0, { duration: 55 }),
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Screen                                    */
/* -------------------------------------------------------------------------- */

export default function Level2MatchIt({ onComplete, onExit }: Level2MatchItProps) {
  const insets = useSafeAreaInsets();
  const schedule = useGameTimers();

  const [category, setCategory] = useState<MatchCategory | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrongInRound, setWrongInRound] = useState(0);
  const [hint, setHint] = useState<Hint | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [shake, setShake] = useState<{ id: string; nonce: number } | null>(null);
  const [burstPairId, setBurstPairId] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [locked, setLocked] = useState(false);
  const [score, setScore] = useState(0);
  const [boardWidth, setBoardWidth] = useState(0);

  const matchedTotalRef = useRef(0);
  const wrongTotalRef = useRef(0);
  const finishedRef = useRef(false);

  const rounds = useMemo(() => (category ? buildRounds(category) : []), [category]);
  const round = rounds[roundIndex];
  const meta = category ? CATEGORY_META.get(category) : undefined;

  const totalPairs = useMemo(
    () => ROUND_SIZES.reduce((sum, size) => sum + size, 0),
    [],
  );

  useEffect(() => {
    return () => {
      void stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!category) {
      return;
    }
    void speak('Tap a picture on the left. Then tap its match on the right.');
  }, [category]);

  // Gentle help after a long pause.
  useEffect(() => {
    if (!round || locked || matched.length >= round.pairs.length) {
      return;
    }
    const handle = setTimeout(() => {
      if (selectedLeft) {
        setHint({ pairId: selectedLeft, text: 'Tap its match on the right.' });
        void speak('Tap the matching card on the right.');
        return;
      }
      const next = round.pairs.find((pair) => !matched.includes(pair.id));
      if (next) {
        setHint({ pairId: next.id, text: 'Tap a picture on the left to begin.' });
        void speak('Tap a picture on the left to begin.');
      }
    }, 8500);
    return () => clearTimeout(handle);
  }, [locked, matched, round, selectedLeft]);

  const advanceRound = useCallback(() => {
    if (roundIndex + 1 >= TOTAL_ROUNDS) {
      if (finishedRef.current) {
        return;
      }
      finishedRef.current = true;
      const finalScore = clampScore(100 - wrongTotalRef.current * 8);
      setFeedback('Level complete! 🏆');
      schedule(() => onComplete(starsForScore(finalScore), finalScore), 900);
      return;
    }

    setRoundIndex((index) => index + 1);
    setSelectedLeft(null);
    setMatched([]);
    setWrongInRound(0);
    setHint(null);
    setFeedback(null);
    setShake(null);
    setBurstPairId(null);
    setLocked(false);
    void speak(`Round ${roundIndex + 2}. Match them up!`);
  }, [onComplete, roundIndex, schedule]);

  const handleLeftPress = useCallback(
    (pairId: string) => {
      if (locked || matched.includes(pairId)) {
        return;
      }
      setHint(null);
      setFeedback(null);
      if (selectedLeft === pairId) {
        setSelectedLeft(null);
        void playSound('tap');
        return;
      }
      setSelectedLeft(pairId);
      void playSound('tap');
      const pair = round?.pairs.find((entry) => entry.id === pairId);
      if (pair) {
        void speak(pair.spoken);
      }
    },
    [locked, matched, round, selectedLeft],
  );

  const handleRightPress = useCallback(
    (pairId: string) => {
      if (!round || locked || matched.includes(pairId)) {
        return;
      }
      setFeedback(null);

      if (!selectedLeft) {
        setShake({ id: pairId, nonce: Date.now() });
        setHint({ pairId, text: 'First tap a card on the left.' });
        void playSound('tap');
        void speak('First tap a card on the left!');
        return;
      }

      if (selectedLeft !== pairId) {
        const nextWrong = wrongInRound + 1;
        setWrongInRound(nextWrong);
        wrongTotalRef.current += 1;
        setShake({ id: pairId, nonce: Date.now() });
        void playSound('tap');
        if (nextWrong >= 2) {
          setHint({ pairId: selectedLeft, text: 'Try this one!' });
          void speak('Here is a hint. Try the glowing card.');
        } else {
          void speak('Not quite. Try another card!');
        }
        return;
      }

      const pair = round.pairs.find((entry) => entry.id === pairId);
      const nextMatched = [...matched, pairId];
      setMatched(nextMatched);
      setSelectedLeft(null);
      setHint(null);
      setBurstPairId(pairId);
      setBurstKey((key) => key + 1);
      setFeedback(pair ? `${pair.rightText}! Great match!` : 'Great match!');

      matchedTotalRef.current += 1;
      setScore(Math.round((matchedTotalRef.current / totalPairs) * 100));
      void playSound('pop');
      if (pair) {
        void speak(`${pair.spoken} Well done!`);
      }

      if (nextMatched.length >= round.pairs.length) {
        setLocked(true);
        schedule(() => advanceRound(), 1250);
      }
    },
    [
      advanceRound,
      locked,
      matched,
      round,
      schedule,
      selectedLeft,
      totalPairs,
      wrongInRound,
    ],
  );

  /* ----------------------------- Category picker ---------------------------- */

  if (!category) {
    return (
      <View
        style={[
          styles.root,
          styles.modeRoot,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20 },
        ]}
      >
        <View style={styles.modeHeader}>
          <Text style={styles.modeEyebrow}>LEVEL 2</Text>
          <Text style={styles.modeTitle}>Match It!</Text>
          <Text style={styles.modeSubtitle}>
            Pick a category, then match every pair.
          </Text>
        </View>

        <View style={styles.categoryGrid}>
          {CATEGORIES.map((entry) => (
            <Pressable
              key={entry.id}
              accessibilityRole="button"
              accessibilityLabel={`${entry.title} matching`}
              onPress={() => {
                void playSound('pop');
                setCategory(entry.id);
              }}
              style={({ pressed }) => [
                styles.categoryCard,
                { borderColor: entry.color },
                pressed && styles.categoryPressed,
              ]}
            >
              <Text style={styles.categoryEmoji}>{entry.emoji}</Text>
              <Text style={styles.categoryTitle}>{entry.title}</Text>
              <View style={[styles.categoryStripe, { backgroundColor: entry.color }]} />
            </Pressable>
          ))}
        </View>

        <BigButton
          title="✕ Close"
          color="#FFFFFF"
          textColor={KID.muted}
          onPress={onExit}
          style={styles.closeWide}
        />
      </View>
    );
  }

  if (!round) {
    return null;
  }

  const statusText = feedback ?? hint?.text ?? 'Tap a picture on the left to begin.';

  /* -------------------------------- Gameplay -------------------------------- */

  return (
    <View
      style={[
        styles.root,
        styles.gameRoot,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 10 },
      ]}
    >
      <LevelHud
        title="Level 2: Match It"
        emoji={meta?.emoji ?? '🧩'}
        round={roundIndex}
        totalRounds={TOTAL_ROUNDS}
        score={score}
        onExit={onExit}
        accent={meta?.color ?? KID.purple}
      />

      <View style={styles.gamePanel}>
        <View style={styles.promptRow}>
          <View style={styles.promptBubble}>
            <Text style={styles.promptTitle}>{meta?.title ?? 'Match the pairs'}</Text>
            <Text style={styles.promptSmall}>Tap left, then tap its match.</Text>
          </View>
          <View style={styles.pairCount}>
            <Text style={styles.pairCountText}>
              {matched.length}/{round.pairs.length}
            </Text>
            <Text style={styles.pairCountLabel}>pairs</Text>
          </View>
        </View>

        <View style={styles.statusRow}>
          {feedback ? (
            <View style={styles.successChip}>
              <Text style={styles.successText}>🌟 {statusText}</Text>
            </View>
          ) : (
            <View style={[styles.statusChip, hint ? styles.statusChipHint : null]}>
              <Text style={styles.statusText}>
                {hint ? `👆 ${statusText}` : `💡 ${statusText}`}
              </Text>
            </View>
          )}
        </View>

        <View
          style={styles.boardWrap}
          onLayout={(event) => {
            const nextWidth = event.nativeEvent.layout.width;
            setBoardWidth((previous) =>
              Math.abs(previous - nextWidth) < 1 ? previous : nextWidth,
            );
          }}
        >
          {boardWidth > 0 ? (
            <Board
              round={round}
              boardWidth={boardWidth}
              selectedLeft={selectedLeft}
              matched={matched}
              hintPairId={hint?.pairId ?? null}
              shake={shake}
              burstPairId={burstPairId}
              burstKey={burstKey}
              disabled={locked}
              onLeftPress={handleLeftPress}
              onRightPress={handleRightPress}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Board                                   */
/* -------------------------------------------------------------------------- */

const BOARD_PAD = 6;
const ROW_H = 64;
const ROW_GAP = 10;
const COLUMN_GAP = 46;

type BoardProps = {
  round: MatchRound;
  boardWidth: number;
  selectedLeft: string | null;
  matched: string[];
  hintPairId: string | null;
  shake: { id: string; nonce: number } | null;
  burstPairId: string | null;
  burstKey: number;
  disabled: boolean;
  onLeftPress: (pairId: string) => void;
  onRightPress: (pairId: string) => void;
};

function Board({
  round,
  boardWidth,
  selectedLeft,
  matched,
  hintPairId,
  shake,
  burstPairId,
  burstKey,
  disabled,
  onLeftPress,
  onRightPress,
}: BoardProps) {
  const count = round.pairs.length;
  const cellW = Math.max(90, (boardWidth - BOARD_PAD * 2 - COLUMN_GAP) / 2);
  const boardH = BOARD_PAD * 2 + count * ROW_H + Math.max(count - 1, 0) * ROW_GAP;
  const rightX = BOARD_PAD + cellW + COLUMN_GAP;

  const rowTop = (row: number) => BOARD_PAD + row * (ROW_H + ROW_GAP);

  const findLeftIndex = (pairId: string) =>
    round.pairs.findIndex((pair) => pair.id === pairId);
  const findRightIndex = (pairId: string) =>
    round.rightOrder.findIndex((pairIndex) => round.pairs[pairIndex]?.id === pairId);

  return (
    <View style={{ width: boardWidth, height: boardH }}>
      {/* Connection lines live behind the cards. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {matched.map((pairId) => {
          const leftIndex = findLeftIndex(pairId);
          const rightIndex = findRightIndex(pairId);
          if (leftIndex < 0 || rightIndex < 0) {
            return null;
          }
          const x1 = BOARD_PAD + cellW;
          const y1 = rowTop(leftIndex) + ROW_H / 2;
          const x2 = rightX;
          const y2 = rowTop(rightIndex) + ROW_H / 2;
          const dx = x2 - x1;
          const dy = y2 - y1;
          const length = Math.hypot(dx, dy);
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2;
          const pair = round.pairs[leftIndex];

          return (
            <View key={`line-${pairId}`} style={StyleSheet.absoluteFill}>
              <Animated.View
                entering={FadeIn.duration(240)}
                style={[
                  styles.matchLine,
                  {
                    left: midX - length / 2,
                    top: midY - 3,
                    width: length,
                    backgroundColor: pair?.color ?? KID.green,
                    transform: [{ rotate: `${angle}deg` }],
                  },
                ]}
              />
              <Animated.View
                entering={ZoomIn.springify().damping(12)}
                style={[styles.matchStar, { left: midX - 13, top: midY - 13 }]}
              >
                <Text style={styles.matchStarText}>⭐</Text>
              </Animated.View>
              {burstPairId === pairId ? (
                <View style={[styles.burstAnchor, { left: midX - 1, top: midY - 1 }]}>
                  <Burst burstKey={burstKey} count={12} />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {round.pairs.map((pair, index) => (
        <MatchCell
          key={`left-${pair.id}`}
          pair={pair}
          side="left"
          left={BOARD_PAD}
          top={rowTop(index)}
          width={cellW}
          height={ROW_H}
          selected={selectedLeft === pair.id}
          matched={matched.includes(pair.id)}
          hinted={hintPairId === pair.id}
          shakeSignal={shake?.id === pair.id ? shake.nonce : 0}
          disabled={disabled}
          onPress={() => onLeftPress(pair.id)}
        />
      ))}

      {round.rightOrder.map((pairIndex, position) => {
        const pair = round.pairs[pairIndex];
        if (!pair) {
          return null;
        }
        return (
          <MatchCell
            key={`right-${pair.id}`}
            pair={pair}
            side="right"
            left={rightX}
            top={rowTop(position)}
            width={cellW}
            height={ROW_H}
            selected={false}
            matched={matched.includes(pair.id)}
            hinted={hintPairId === pair.id}
            shakeSignal={shake?.id === pair.id ? shake.nonce : 0}
            disabled={disabled}
            onPress={() => onRightPress(pair.id)}
          />
        );
      })}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Match cell                                */
/* -------------------------------------------------------------------------- */

type MatchCellProps = {
  pair: MatchPair;
  side: 'left' | 'right';
  left: number;
  top: number;
  width: number;
  height: number;
  selected: boolean;
  matched: boolean;
  hinted: boolean;
  shakeSignal: number;
  disabled: boolean;
  onPress: () => void;
};

function MatchCell({
  pair,
  side,
  left,
  top,
  width,
  height,
  selected,
  matched,
  hinted,
  shakeSignal,
  disabled,
  onPress,
}: MatchCellProps) {
  const wiggle = useSharedValue(0);
  const lastShake = useRef(0);

  useEffect(() => {
    if (shakeSignal > 0 && shakeSignal !== lastShake.current) {
      lastShake.current = shakeSignal;
      startWiggle(wiggle);
    }
  }, [shakeSignal, wiggle]);

  const cellStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: wiggle.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.cellWrap,
        { left, top, width, height },
        cellStyle,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          side === 'left' ? `Left card ${pair.leftText}` : `Right card ${pair.rightText}`
        }
        disabled={disabled || matched}
        onPress={onPress}
        style={({ pressed }) => [
          styles.cell,
          selected ? styles.cellSelected : null,
          matched ? styles.cellMatched : null,
          hinted && !matched ? styles.cellHinted : null,
          pressed && !disabled ? styles.cellPressed : null,
        ]}
      >
        {side === 'left' ? (
          <LeftFace pair={pair} />
        ) : (
          <Text
            style={styles.cellWord}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {pair.rightText}
          </Text>
        )}

        {matched ? (
          <View style={styles.checkBadge}>
            <Text style={styles.checkText}>✓</Text>
          </View>
        ) : null}
        {hinted && !matched ? (
          <Text style={styles.hintFinger} pointerEvents="none">
            👆
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

function LeftFace({ pair }: { pair: MatchPair }) {
  if (pair.kind === 'swatch') {
    return (
      <View style={styles.swatchWrap}>
        <View style={[styles.swatch, { backgroundColor: pair.leftColor }]} />
      </View>
    );
  }
  if (pair.kind === 'emoji') {
    return <Text style={styles.cellEmoji}>{pair.leftEmoji}</Text>;
  }
  return (
    <Text
      style={[styles.cellLarge, pair.kind === 'letter' ? styles.cellLetter : null]}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
    >
      {pair.leftText}
    </Text>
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

  // Category picker
  modeRoot: {
    alignItems: 'center',
    paddingHorizontal: 18,
    backgroundColor: 'transparent',
  },
  modeHeader: {
    alignItems: 'center',
  },
  modeEyebrow: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 3,
    color: KID.sky,
  },
  modeTitle: {
    marginTop: 4,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '900',
    color: KID.ink,
    textAlign: 'center',
  },
  modeSubtitle: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    color: KID.muted,
    textAlign: 'center',
  },
  categoryGrid: {
    marginTop: 18,
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  categoryCard: {
    width: '48%',
    minHeight: 98,
    borderRadius: 20,
    borderWidth: 3,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    overflow: 'hidden',
  },
  categoryPressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
  categoryEmoji: {
    fontSize: 32,
  },
  categoryTitle: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: '900',
    color: KID.ink,
  },
  categoryStripe: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 7,
  },
  closeWide: {
    marginTop: 18,
    width: '100%',
    maxWidth: 420,
    minHeight: 56,
    borderWidth: 3,
    borderColor: '#DCEEF8',
  },

  // Game panel
  gameRoot: {
    backgroundColor: '#F2FAFF',
  },
  gamePanel: {
    flex: 1,
    marginHorizontal: 10,
    marginTop: 4,
    borderRadius: 28,
    backgroundColor: '#FFFDF8',
    borderWidth: 3,
    borderColor: '#D8EEFB',
    padding: 10,
    overflow: 'hidden',
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  promptBubble: {
    flex: 1,
    backgroundColor: '#EAF7FF',
    borderWidth: 3,
    borderColor: KID.sky,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  promptTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0B6C9E',
  },
  promptSmall: {
    marginTop: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#4E93B3',
  },
  pairCount: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: KID.sky,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pairCountText: {
    fontSize: 17,
    fontWeight: '900',
    color: KID.ink,
  },
  pairCountLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: KID.muted,
  },

  statusRow: {
    height: 42,
    justifyContent: 'center',
    marginTop: 4,
  },
  statusChip: {
    backgroundColor: '#F4F1F8',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusChipHint: {
    backgroundColor: '#FFF3C4',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '800',
    color: KID.muted,
    textAlign: 'center',
  },
  successChip: {
    backgroundColor: '#E5FBEC',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  successText: {
    fontSize: 13,
    fontWeight: '900',
    color: KID.greenInk,
    textAlign: 'center',
  },

  boardWrap: {
    flex: 1,
    justifyContent: 'center',
  },

  cellWrap: {
    position: 'absolute',
  },
  cell: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#F0E4D4',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    shadowColor: '#3B1B4E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  cellSelected: {
    borderColor: KID.purple,
    backgroundColor: '#F4EEFF',
    borderWidth: 4,
  },
  cellMatched: {
    borderColor: KID.green,
    backgroundColor: '#E9FBF0',
    opacity: 0.62,
  },
  cellHinted: {
    borderColor: KID.gold,
    backgroundColor: '#FFF8DC',
    borderWidth: 4,
  },
  cellPressed: {
    transform: [{ scale: 0.95 }],
  },
  cellEmoji: {
    fontSize: 32,
  },
  cellLarge: {
    fontSize: 30,
    fontWeight: '900',
    color: KID.ink,
  },
  cellLetter: {
    color: '#B4235C',
  },
  cellWord: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
    color: KID.ink,
    textAlign: 'center',
  },
  checkBadge: {
    position: 'absolute',
    right: 5,
    top: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: KID.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  hintFinger: {
    position: 'absolute',
    left: 4,
    top: 3,
    fontSize: 16,
  },
  swatchWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E8E0D4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },

  matchLine: {
    position: 'absolute',
    height: 6,
    borderRadius: 3,
    opacity: 0.9,
  },
  matchStar: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: KID.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchStarText: {
    fontSize: 13,
    lineHeight: 16,
  },
  burstAnchor: {
    position: 'absolute',
    width: 2,
    height: 2,
  },
});
