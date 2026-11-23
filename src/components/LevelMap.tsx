/**
 * FunLearn Kids — interactive level map.
 *
 * A colorful, vertical "Adventure Island" with every `GameLevel` rendered as
 * an oversized, high-contrast card along a winding trail of hop-stones.
 *
 * - Cards alternate left / right so the island path reads as a winding trail.
 * - Unfinished progress auto-scrolls into view, so the child lands on the
 *   level they should play next.
 * - Locked levels are greyed out with a big lock; tapping them gives a gentle
 *   wiggle (and optionally spoken feedback) instead of a dead tap.
 * - Every unlocked card is a huge tappable target with strong pressed-state
 *   feedback, suitable for three-year-old hands.
 */

import { Fragment, useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { GameLevel, LevelProgress } from '@/types/game';
import { Spacing } from '@/constants/theme';
import { playSound, speak } from '@/utils/audio';
import { notifyScrollActivity } from '@/utils/scrollState';

export type LevelMapProps = {
  levels: GameLevel[];
  /** Child progress keyed by level id. Missing entries fall back to sensible unlocks. */
  progress: Record<string, LevelProgress>;
  /** Called when the child taps an unlocked level. */
  onLevelPress?: (level: GameLevel) => void;
  /** Island banner title. */
  title?: string;
  /** Total stars shown in the banner pill; computed from progress when omitted. */
  totalStars?: number;
  /** Optional custom header to render above the level trail */
  headerComponent?: React.ReactNode;
  /** Whether dark mode theme is enabled. */
  isDark?: boolean;
};

export default function LevelMap({
  levels,
  progress,
  onLevelPress,
  title = 'Kids Learning Adventure',
  totalStars,
  headerComponent,
  isDark = false,
}: LevelMapProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const layoutHeights = useRef<number[]>([]);

  const stars =
    totalStars ??
    Object.values(progress).reduce((sum, p) => sum + (p?.stars ?? 0), 0);

  /* ------------------------------------------------------------------ */
  /* Resolve per-level state                                             */
  /* ------------------------------------------------------------------ */
  const statuses = useMemo(
    () =>
      levels.map((level) => {
        const p = progress[level.id];
        const isCompleted = !!p && (p.completed === true || (p.stars ?? 0) > 0);
        let isUnlocked = false;

        if (level.id === 'level-1' || !level.prerequisiteLevelId) {
          // Level 1: always unlocked by default initially
          isUnlocked = true;
        } else {
          // Next level unlocks strictly after completing the previous level
          const prereqId = level.prerequisiteLevelId;
          const prereq = prereqId ? progress[prereqId] : null;
          const prereqCompleted = !!prereq && (prereq.completed === true || (prereq.stars ?? 0) > 0);
          isUnlocked = prereqCompleted;
        }

        return {
          level,
          unlocked: isUnlocked,
          stars: (p?.stars ?? 0) as 0 | 1 | 2 | 3,
          completed: isCompleted,
        };
      }),
    [levels, progress],
  );

  /** The first unlocked-but-not-completed level is "Play me next". */
  const nextIndex = statuses.findIndex(
    (s) => s.unlocked && !s.completed,
  );

  const allComplete =
    statuses.length > 0 && statuses.every((s) => s.completed || !s.unlocked);

  /* ------------------------------------------------------------------ */
  /* Auto-scroll the "next" level into view                              */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    if (nextIndex <= 0) {
      return;
    }
    const t = setTimeout(() => {
      const offset = Math.max(
        0,
        (layoutHeights.current.slice(0, nextIndex).reduce((a, b) => a + b, 0)) - 120,
      );
      scrollRef.current?.scrollTo({ y: offset, animated: true });
    }, 260);
    return () => clearTimeout(t);
  }, [nextIndex]);

  const measureRow = (index: number, height: number) => {
    layoutHeights.current[index] = height;
  };

  return (
    <View style={[styles.water, isDark && styles.waterDark]}>
      {/* Cheerful Tropical Sky Clouds & Island Decorations */}
      <View style={[styles.cloud, isDark && styles.cloudDark, { top: 30, left: -20, width: 130, height: 55 }]} pointerEvents="none" />
      <View style={[styles.cloud, isDark && styles.cloudDark, { top: 160, right: -30, width: 160, height: 65 }]} pointerEvents="none" />
      <View style={[styles.cloud, isDark && styles.cloudDark, { top: 460, left: -40, width: 170, height: 70 }]} pointerEvents="none" />
      <View style={[styles.cloud, isDark && styles.cloudDark, { top: 780, right: -25, width: 140, height: 60 }]} pointerEvents="none" />

      {/* Tropical Island Patches */}
      <View style={[styles.islandPatch, styles.islandGrass, { top: 90, left: -50 }]} pointerEvents="none">
        <Text style={styles.islandDecorEmoji}>🌸</Text>
      </View>
      <View style={[styles.islandPatch, styles.islandSand, { top: 380, right: -60 }]} pointerEvents="none">
        <Text style={styles.islandDecorEmoji}>⭐</Text>
      </View>
      <View style={[styles.islandPatch, styles.islandGrass, { top: 680, left: -45 }]} pointerEvents="none">
        <Text style={styles.islandDecorEmoji}>🌼</Text>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces
        onScroll={notifyScrollActivity}
        scrollEventThrottle={16}
        onScrollBeginDrag={notifyScrollActivity}
        onScrollEndDrag={notifyScrollActivity}
        onMomentumScrollBegin={notifyScrollActivity}
        onMomentumScrollEnd={notifyScrollActivity}
      >
        {headerComponent}

        {/* Adventure Treasure Signpost Banner */}
        <View style={[styles.banner, isDark && styles.bannerDark]}>
          <View style={styles.bannerIconWrap}>
            <Text style={styles.bannerIcon}>🗺️</Text>
          </View>
          <View style={styles.bannerTextCol}>
            <Text style={styles.bannerTitle}>{title}</Text>
          </View>
          <View style={[styles.bannerPill, isDark && styles.bannerPillDark]}>
            <Text style={styles.bannerPillStar}>⭐</Text>
            <Text style={[styles.bannerPillText, isDark && styles.bannerPillTextDark]}>{stars}</Text>
          </View>
        </View>

        {statuses.map((s, index) => {
          const isNext = index === nextIndex;
          const rightSide = index % 2 === 1;
          return (
            <Fragment key={s.level.id}>
              {index > 0 && (
                <TrailConnector filled={statuses[index - 1]?.completed ?? false} nextSide={rightSide ? 'left' : 'right'} />
              )}
              <View
                onLayout={(e) => measureRow(index, e.nativeEvent.layout.height + CONNECTOR_HEIGHT)}
                style={styles.rowSlot}
              >
                <LevelCard
                  level={s.level}
                  unlocked={s.unlocked}
                  completed={s.completed}
                  stars={s.stars}
                  isNext={isNext}
                  rightSide={rightSide}
                  isDark={isDark}
                  onPress={() => {
                    if (s.unlocked) {
                      void playSound('tap');
                      onLevelPress?.(s.level);
                    }
                    // Locked levels: polite wiggle happens inside the card.
                  }}
                />
              </View>
            </Fragment>
          );
        })}

        {/* Finish cap */}
        <View style={[styles.finishCap, isDark && styles.finishCapDark]}>
          <Text style={[styles.finishText, isDark && styles.finishTextDark]}>
            {allComplete ? '🎉 All levels done — you are a superstar!' : '🏁 Keep going, Little Explorer!'}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Animation                                   */
/* -------------------------------------------------------------------------- */

/** Gentle side-to-side "not yet!" wiggle for locked cards. */
function wiggleCard(value: SharedValue<number>): void {
  value.value = withSequence(
    withTiming(-7, { duration: 80 }),
    withTiming(7, { duration: 80 }),
    withTiming(0, { duration: 90 }),
  );
}

/* -------------------------------------------------------------------------- */
/*                              Trail connector                               */
/* -------------------------------------------------------------------------- */

const CONNECTOR_HEIGHT = 56;

function TrailConnector({
  filled,
  nextSide,
}: {
  filled: boolean;
  /** Side the path leans toward for the next card. */
  nextSide: 'left' | 'right';
}) {
  const dotBg = filled ? '#00E676' : '#FFD54F';
  const dotBottom = filled ? '#00A344' : '#FFA000';

  return (
    <View
      style={[
        styles.connector,
        nextSide === 'right' ? { justifyContent: 'flex-end', paddingRight: 40 } : { justifyContent: 'flex-start', paddingLeft: 40 },
      ]}
      pointerEvents="none"
    >
      {[0, 1, 2, 3].map((i) => (
        <View
          key={i}
          style={[
            styles.hopStone,
            {
              backgroundColor: dotBg,
              borderBottomColor: dotBottom,
              marginTop: i % 2 === 0 ? 0 : 8,
            },
          ]}
        >
          <View style={styles.hopStoneGloss} />
        </View>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Level card                                 */
/* -------------------------------------------------------------------------- */

function LevelCard({
  level,
  unlocked,
  completed,
  stars,
  isNext,
  rightSide,
  isDark = false,
  onPress,
}: {
  level: GameLevel;
  unlocked: boolean;
  completed: boolean;
  stars: 0 | 1 | 2 | 3;
  isNext: boolean;
  rightSide: boolean;
  isDark?: boolean;
  onPress: () => void;
}) {
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  const isCompleted = completed || stars > 0;
  const currentLvl = level.order || level.levelNumber || 1;
  const prevLvl = currentLvl - 1;

  const handlePress = () => {
    if (unlocked) {
      onPress();
      return;
    }
    // Gentle "not yet" wiggle — no scary buzz, no dead silence.
    wiggleCard(shake);
    void playSound('tap');
    void speak(
      `Level ${currentLvl} is locked! Complete Level ${prevLvl} to unlock.`,
      { interrupt: true },
    );
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(320).delay(40)}
      style={shakeStyle}
    >
      <View style={styles.cardSlot}>
        <Pressable
          onPress={handlePress}
          style={({ pressed }) => [
            styles.card,
            isDark && styles.cardDark,
            rightSide ? styles.cardRight : styles.cardLeft,
            !unlocked
              ? (isDark ? styles.cardLockedDark : styles.cardLocked)
              : isCompleted
              ? (isDark ? styles.cardCompletedDark : styles.cardCompleted)
              : [
                  isDark ? styles.cardUnlockedDark : styles.cardUnlocked,
                  {
                    borderColor: level.color,
                    borderBottomColor: level.color,
                    shadowColor: level.color,
                  },
                ],
            pressed && unlocked && styles.cardPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            !unlocked
              ? `Locked level ${level.title}. Complete Level ${prevLvl} to unlock.`
              : isCompleted
              ? `Completed Level ${level.title}. ${stars} of 3 stars.`
              : `Level ${level.title}. Unlocked, tap to play!`
          }
          accessibilityState={{ disabled: !unlocked }}
        >
          {/* 3D Circular Medallion */}
          <View
            style={[
              styles.iconBadge,
              !unlocked
                ? styles.iconBadgeLocked
                : isCompleted
                ? styles.iconBadgeCompleted
                : {
                    backgroundColor: level.accentColor,
                    borderColor: '#FFFFFF',
                    borderBottomColor: level.color,
                  },
            ]}
          >
            <Text
              style={[styles.iconText, !unlocked && styles.iconTextLocked]}
              accessibilityElementsHidden
            >
              {!unlocked ? '🔒' : level.icon}
            </Text>
            {isCompleted && (
              <View style={styles.completedCrownBadge}>
                <Text style={styles.completedCrownText}>👑</Text>
              </View>
            )}
          </View>

          {/* Level Details Column */}
          <View style={styles.cardTextWrap}>
            <View style={styles.cardHeaderRow}>
              <View
                style={[
                  styles.levelNumberPill,
                  !unlocked
                    ? styles.levelNumberPillLocked
                    : isCompleted
                    ? styles.levelNumberPillCompleted
                    : { backgroundColor: level.color },
                ]}
              >
                <Text style={styles.levelNumberPillText}>
                  LEVEL {currentLvl}
                </Text>
              </View>

              {/* Status Badge */}
              {!unlocked ? (
                <View style={[styles.lockedBadge, isDark && styles.lockedBadgeDark]}>
                  <Text style={[styles.lockedBadgeText, isDark && styles.lockedBadgeTextDark]}>🔒 LOCKED</Text>
                </View>
              ) : isCompleted ? (
                <View style={styles.completedBadge}>
                  <Text style={styles.completedBadgeText}>🏆 DONE! ✓</Text>
                </View>
              ) : (
                <View style={[styles.unlockedReadyBadge, { borderColor: level.color }, isDark && styles.unlockedReadyBadgeDark]}>
                  <Text style={[styles.unlockedReadyBadgeText, { color: level.color }]}>
                    ✨ UNLOCKED
                  </Text>
                </View>
              )}
            </View>

            <Text
              style={[
                styles.cardTitle,
                isDark
                  ? styles.cardTitleDark
                  : !unlocked
                  ? styles.cardTitleLocked
                  : isCompleted
                  ? styles.cardTitleCompleted
                  : styles.cardTitleUnlocked,
              ]}
              numberOfLines={1}
            >
              {level.title}
            </Text>

            <Text
              style={[
                styles.cardSubtitle,
                isDark
                  ? styles.cardSubtitleDark
                  : !unlocked
                  ? styles.cardSubtitleLocked
                  : isCompleted
                  ? styles.cardSubtitleCompleted
                  : styles.cardSubtitleUnlocked,
              ]}
              numberOfLines={1}
            >
              {!unlocked
                ? `🔒 Complete Level ${prevLvl} to unlock!`
                : isCompleted
                ? `✓ Completed • ${stars} of 3 Stars! ⭐`
                : level.subtitle}
            </Text>

            {/* Glowing 3D Reward Stars */}
            <View style={styles.starRow}>
              {[1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.starBadge,
                    !unlocked
                      ? styles.starBadgeLocked
                      : i <= stars
                      ? styles.starBadgeFilled
                      : styles.starBadgeEmpty,
                  ]}
                >
                  <Text
                    style={[
                      styles.starText,
                      !unlocked
                        ? styles.starTextLocked
                        : i <= stars
                        ? styles.starTextFilled
                        : styles.starTextEmpty,
                    ]}
                  >
                    {!unlocked ? '🔒' : i <= stars ? '⭐' : '★'}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Play Me Next Bouncy Badge */}
          {isNext && unlocked && !isCompleted && (
            <View style={styles.playBadge} pointerEvents="none">
              <Text style={styles.playBadgeText}>▶ PLAY NOW! 🚀</Text>
            </View>
          )}
        </Pressable>
      </View>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  water: {
    flex: 1,
    backgroundColor: '#6A1FBF', // Rich vibrant purple — matches overall kid-friendly theme
    overflow: 'hidden',
  },
  scroll: { flex: 1 },
  content: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    paddingBottom: 110,
  },

  // Fluffy cartoon clouds — white with higher opacity on purple bg
  cloud: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 40,
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 1,
  },

  // Tropical island patches
  islandPatch: {
    position: 'absolute',
    width: 140,
    height: 90,
    borderRadius: 50,
    opacity: 0.92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  islandGrass: {
    backgroundColor: '#00E676',
    borderWidth: 2.5,
    borderColor: '#69F0AE',
  },
  islandSand: {
    backgroundColor: '#FFD600',
    borderWidth: 2.5,
    borderColor: '#FFE57F',
  },
  islandDecorEmoji: {
    fontSize: 24,
  },

  // Adventure Treasure Signpost Banner
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FF9800',
    borderColor: '#FFE082',
    borderWidth: 2.5,
    borderBottomWidth: 4.5,
    borderBottomColor: '#E65100',
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 14,
    shadowColor: '#E65100',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  bannerIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerIcon: {
    fontSize: 20,
  },
  bannerTextCol: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 17.5,
    lineHeight: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(230, 81, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 2,
  },
  bannerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF9C4',
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 2,
    borderColor: '#FFE082',
    borderBottomWidth: 3.5,
    borderBottomColor: '#FFB300',
  },
  bannerPillStar: {
    fontSize: 14,
  },
  bannerPillText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#E65100',
  },

  // Rows
  rowSlot: { width: '100%' },
  connector: {
    height: CONNECTOR_HEIGHT,
    flexDirection: 'row',
    gap: 10,
  },
  hopStone: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    borderBottomWidth: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
    position: 'relative',
  },
  hopStoneGloss: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    position: 'absolute',
    top: 2,
    left: 3,
  },

  // Cards Base
  cardSlot: { width: '100%' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '88%',
    minHeight: 96,
    borderRadius: 26,
    borderWidth: 3.5,
    borderBottomWidth: 6.5,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 12,
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  cardRight: { alignSelf: 'flex-end' },
  cardLeft: { alignSelf: 'flex-start' },

  // Three Visually Distinct Card States
  cardLocked: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
    borderBottomColor: '#94A3B8',
    shadowColor: '#64748B',
    shadowOpacity: 0.08,
    elevation: 1,
  },
  cardCompleted: {
    backgroundColor: '#FFFFFF',
    borderColor: '#00C853',
    borderBottomColor: '#007E33',
    shadowColor: '#00C853',
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 6,
  },
  cardUnlocked: {
    backgroundColor: '#FFFFFF',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  cardPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },

  // Medallions
  iconBadge: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderBottomWidth: 4.5,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative',
  },
  iconBadgeLocked: {
    backgroundColor: '#E2E8F0',
    borderColor: '#CBD5E1',
    borderBottomColor: '#94A3B8',
  },
  iconBadgeCompleted: {
    backgroundColor: '#E8F8F0',
    borderColor: '#FFD700',
    borderBottomColor: '#00C853',
  },
  iconText: { fontSize: 34, textAlign: 'center' },
  iconTextLocked: { fontSize: 30, textAlign: 'center' },
  completedCrownBadge: {
    position: 'absolute',
    top: -8,
    right: -6,
    backgroundColor: '#FFF9C4',
    borderColor: '#FFD700',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  completedCrownText: {
    fontSize: 12,
  },

  cardTextWrap: { flex: 1, minWidth: 0 },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  levelNumberPill: {
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    borderRadius: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(0, 0, 0, 0.2)',
  },
  levelNumberPillLocked: {
    backgroundColor: '#94A3B8',
  },
  levelNumberPillCompleted: {
    backgroundColor: '#00C853',
  },
  levelNumberPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },

  // Status Badges
  completedBadge: {
    backgroundColor: '#FFD700',
    borderColor: '#FFE082',
    borderWidth: 1.5,
    borderBottomWidth: 2.5,
    borderBottomColor: '#FFA000',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  completedBadgeText: {
    color: '#5D3A00',
    fontSize: 10.5,
    fontWeight: '900',
  },
  unlockedReadyBadge: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  unlockedReadyBadgeText: {
    fontSize: 10,
    fontWeight: '900',
  },
  lockedBadge: {
    backgroundColor: '#E2E8F0',
    borderColor: '#CBD5E1',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  lockedBadgeText: {
    color: '#475569',
    fontSize: 10,
    fontWeight: '800',
  },

  // Typography for 3 States
  cardTitle: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  cardTitleLocked: {
    color: '#64748B',
  },
  cardTitleCompleted: {
    color: '#0F172A',
  },
  cardTitleUnlocked: {
    color: '#0F172A',
  },
  cardSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    marginTop: 1,
  },
  cardSubtitleLocked: {
    color: '#94A3B8',
  },
  cardSubtitleCompleted: {
    color: '#007E33',
    fontWeight: '800',
  },
  cardSubtitleUnlocked: {
    color: '#475569',
  },

  // Stars
  starRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 4,
  },
  starBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starBadgeFilled: {
    backgroundColor: '#FFF9C4',
    borderWidth: 1,
    borderColor: '#FFE082',
  },
  starBadgeEmpty: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  starBadgeLocked: {
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  starText: { fontSize: 13, lineHeight: 16 },
  starTextFilled: { color: '#FFB300' },
  starTextEmpty: { color: '#CBD5E1' },
  starTextLocked: { fontSize: 10, lineHeight: 13 },

  // "Play me next" sticker
  playBadge: {
    position: 'absolute',
    top: -13,
    right: 12,
    backgroundColor: '#00E676',
    borderColor: '#FFFFFF',
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderBottomColor: '#00A344',
    borderRadius: 14,
    paddingVertical: 4,
    paddingHorizontal: 10,
    transform: [{ rotate: '4deg' }],
    shadowColor: '#00A344',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  playBadgeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  // Finish cap
  finishCap: {
    marginTop: Spacing.three,
    backgroundColor: '#FFFFFF',
    borderColor: '#FFE082',
    borderWidth: 3,
    borderBottomWidth: 5,
    borderBottomColor: '#FFB300',
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: Spacing.three,
    shadowColor: '#FF6F00',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  finishText: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '900',
    color: '#BF360C',
    textAlign: 'center',
  },

  // Dark Mode Style Overrides
  waterDark: {
    backgroundColor: '#0D0A1C',
  },
  cloudDark: {
    backgroundColor: 'rgba(147, 130, 220, 0.16)',
    shadowColor: '#9C27B0',
  },
  bannerDark: {
    backgroundColor: '#231A47',
    borderColor: '#43347A',
    borderBottomColor: '#160F33',
  },
  bannerPillDark: {
    backgroundColor: '#352963',
    borderColor: '#51408F',
    borderBottomColor: '#251A4C',
  },
  bannerPillTextDark: {
    color: '#FFD54F',
  },
  cardDark: {
    backgroundColor: '#1E173C',
    shadowColor: '#000000',
  },
  cardLockedDark: {
    backgroundColor: '#16122C',
    borderColor: '#2A224B',
    borderBottomColor: '#1E1738',
    shadowColor: '#000000',
  },
  cardCompletedDark: {
    backgroundColor: '#1D173C',
    borderColor: '#00E676',
    borderBottomColor: '#00A344',
    shadowColor: '#00E676',
  },
  cardUnlockedDark: {
    backgroundColor: '#1E173C',
  },
  iconBadgeLockedDark: {
    backgroundColor: '#201938',
    borderColor: '#332857',
    borderBottomColor: '#1B1432',
  },
  lockedBadgeDark: {
    backgroundColor: '#201938',
    borderColor: '#332857',
  },
  lockedBadgeTextDark: {
    color: '#A89DC9',
  },
  unlockedReadyBadgeDark: {
    backgroundColor: '#241D42',
  },
  cardTitleDark: {
    color: '#FFFFFF',
  },
  cardSubtitleDark: {
    color: '#C5BCED',
  },
  finishCapDark: {
    backgroundColor: '#1D163A',
    borderColor: '#453578',
    borderBottomColor: '#1A1235',
  },
  finishTextDark: {
    color: '#FFD54F',
  },
});