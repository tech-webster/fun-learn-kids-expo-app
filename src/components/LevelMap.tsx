/**
 * FunLearn Kids — Realistic Tropical Island Adventure Map.
 *
 * Implements a clean tropical island level map:
 * - High-resolution realistic 3D island artwork with its own original roads & paths.
 * - Clean neutral numbered level markers placed along the island's original layout:
 *     1. Level 1: Alphabet Beach (Actual bottom beach start above LEVEL 1 banner)
 *     2. Level 2: Number Coral (Right coastal path marker "2")
 *     3. Level 3: Color Lagoon (Lagoon bridge marker "3")
 *     4. Level 4: Shape Shore (Left mountain trail milestone)
 *     5. Level 5: Animal Jungle (Left plateau marker "5")
 *     6. Level 6: Treasure Milestone (Mid-right wooden bridge)
 *     7. Level 7: Dino Canyon (Upper-right cliff trail)
 *     8. Level 8: Sky Lookout (Upper waterfall bridge)
 *     9. Level 9: Melody Ridge (Upper mountain marker "9")
 *     10. Level 10: Summit Champion (Summit marker "10" below the Golden Trophy)
 */

import React, { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { GameLevel, LevelProgress } from '@/types/game';
import { playSound, speak } from '@/utils/audio';
import { notifyScrollActivity } from '@/utils/scrollState';

function buildConnectingRoadPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  const factor = 1 / 7;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) * factor;
    const cp1y = p1.y + (p2.y - p0.y) * factor;
    const cp2x = p2.x - (p3.x - p1.x) * factor;
    const cp2y = p2.y - (p3.y - p1.y) * factor;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

// 10 Level positions aligned to the tropical island artwork's original layout
export interface LevelThemeConfig {
  xRatio: number;
  yRatio: number;
  name: string;
  subtitle: string;
  icon: string;
  speechText: string;
}

const LEVEL_THEMES: LevelThemeConfig[] = [
  {
    xRatio: 0.500,
    yRatio: 0.855,
    name: 'Alphabet Beach',
    subtitle: 'ABC Quest',
    icon: '🔤',
    speechText: 'Welcome to Alphabet Beach! Tap Level 1 to start your learning journey!',
  },
  {
    xRatio: 0.616,
    yRatio: 0.720,
    name: 'Number Coral',
    subtitle: '123 Count',
    icon: '🔢',
    speechText: 'Level 2 is coming soon! Play Level 1 now!',
  },
  {
    xRatio: 0.430,
    yRatio: 0.665,
    name: 'Color Lagoon',
    subtitle: 'Lagoon Bridge',
    icon: '🎨',
    speechText: 'Level 3 is coming soon! Play Level 1 now!',
  },
  {
    xRatio: 0.312,
    yRatio: 0.588,
    name: 'Shape Shore',
    subtitle: 'Mountain Trail',
    icon: '🔶',
    speechText: 'Level 4 is coming soon! Play Level 1 now!',
  },
  {
    xRatio: 0.382,
    yRatio: 0.502,
    name: 'Animal Jungle',
    subtitle: 'Rocky Plateau',
    icon: '🦁',
    speechText: 'Level 5 is coming soon! Play Level 1 now!',
  },
  {
    xRatio: 0.580,
    yRatio: 0.464,
    name: 'Treasure Milestone',
    subtitle: 'Jungle Bridge',
    icon: '👑',
    speechText: 'Level 6 is coming soon! Play Level 1 now!',
  },
  {
    xRatio: 0.646,
    yRatio: 0.386,
    name: 'Dino Canyon',
    subtitle: 'Cliff Ascent',
    icon: '🦕',
    speechText: 'Level 7 is coming soon! Play Level 1 now!',
  },
  {
    xRatio: 0.520,
    yRatio: 0.322,
    name: 'Sky Lookout',
    subtitle: 'Waterfall Bridge',
    icon: '🚀',
    speechText: 'Level 8 is coming soon! Play Level 1 now!',
  },
  {
    xRatio: 0.395,
    yRatio: 0.260,
    name: 'Melody Ridge',
    subtitle: 'Upper Mountain',
    icon: '🎵',
    speechText: 'Level 9 is coming soon! Play Level 1 now!',
  },
  {
    xRatio: 0.510,
    yRatio: 0.204,
    name: 'Summit Champion',
    subtitle: 'Grand Finish Point',
    icon: '🏆',
    speechText: 'Level 10 Finish Point is coming soon! Play Level 1 now!',
  },
];

export type LevelMapProps = {
  levels: GameLevel[];
  /** Child progress keyed by level id. */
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
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = windowWidth >= 768;

  // Fully responsive edge-to-edge layout: fills 100% of the screen on all devices
  const mapWidth = windowWidth;
  // Artwork aspect ratio is 1376 / 768 (~1.7917)
  const mapHeight = Math.round(mapWidth * (1376 / 768));

  // Compact, game-like numbered platforms sized cleanly so they sit on the roads without overlapping
  const platformSize = isDesktop ? 46 : Math.max(34, Math.min(40, Math.round(mapWidth * 0.095)));
  const bossPlatformSize = isDesktop ? 54 : Math.max(40, Math.min(46, Math.round(mapWidth * 0.11)));

  // Easter Egg Modals
  const [giftModalVisible, setGiftModalVisible] = useState(false);
  const [spinModalVisible, setSpinModalVisible] = useState(false);
  const [mailModalVisible, setMailModalVisible] = useState(false);

  // Selected Level Index (defaults to next active playable level)
  const [selectedOverride, setSelectedOverride] = useState<{ base: number; idx: number } | null>(
    null,
  );

  /* ------------------------------------------------------------------ */
  /* Resolve Per-Level State                                            */
  /* ------------------------------------------------------------------ */
  const statuses = useMemo(() => {
    return levels.map((level, idx) => {
      const p = progress[level.id];

      const isLevel1 =
        level.id === 'level-1' || level.order === 1 || level.levelNumber === 1;

      // Launch scope: Only Level 1 is playable for now; Levels 2-10 are Coming Soon
      const isComingSoon = !isLevel1;
      const isUnlocked = isLevel1;

      const isCompleted = !isComingSoon && !!p && (p.completed === true || (p.stars ?? 0) > 0);
      const mapIndex = Math.max(
        0,
        Math.min(LEVEL_THEMES.length - 1, (level.order || level.levelNumber || idx + 1) - 1),
      );
      const isSummit = mapIndex === 9;
      const theme = LEVEL_THEMES[mapIndex] ?? LEVEL_THEMES[0];

      return {
        level,
        mapIndex,
        unlocked: isUnlocked,
        isComingSoon,
        isSummit,
        stars: (p?.stars ?? 0) as 0 | 1 | 2 | 3,
        completed: isCompleted,
        theme,
      };
    });
  }, [levels, progress]);

  const activeLevelIndex = statuses.findIndex((s) => s.unlocked && !s.completed);
  const nextIdx = activeLevelIndex >= 0 ? activeLevelIndex : 0;
  const selectedLevelIndex =
    selectedOverride && selectedOverride.base === nextIdx ? selectedOverride.idx : nextIdx;

  /* ------------------------------------------------------------------ */
  /* Map Point Coordinates Following the Island's Original Layout       */
  /* ------------------------------------------------------------------ */
  const levelPoints = useMemo(() => {
    return LEVEL_THEMES.map((theme) => ({
      x: mapWidth * theme.xRatio,
      y: mapHeight * theme.yRatio,
    }));
  }, [mapWidth, mapHeight]);

  const connectingRoadPath = useMemo(() => {
    return buildConnectingRoadPath(levelPoints);
  }, [levelPoints]);

  /* ------------------------------------------------------------------ */
  /* Auto-scroll to active level on mount                                */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    if (nextIdx === 0) return;
    const activeStatus = statuses[nextIdx];
    const targetPoint = activeStatus ? levelPoints[activeStatus.mapIndex] : undefined;
    if (!targetPoint) return;
    const t = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, targetPoint.y - 280),
        animated: true,
      });
    }, 320);
    return () => clearTimeout(t);
  }, [nextIdx, statuses, levelPoints]);

  const handleOpenGift = () => {
    void playSound('celebrate');
    setGiftModalVisible(true);
    void speak('Surprise! Daily Island Gift unlocked! You earned 100 bonus gold coins!', {
      interrupt: true,
    });
  };

  const handleOpenSpin = () => {
    void playSound('pop');
    setSpinModalVisible(true);
    void speak('Lucky Wheel! Spin for awesome rewards on your island quest!', {
      interrupt: true,
    });
  };

  const handleOpenMail = () => {
    void playSound('pop');
    setMailModalVisible(true);
    void speak('You have messages from Sparky! Great job exploring the island!', {
      interrupt: true,
    });
  };

  const summitStatus = statuses.find((s) => s.mapIndex === 9);
  const firstStatus = statuses.find((s) => s.mapIndex === 0);

  return (
    <View style={styles.outerContainer}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
        onScroll={notifyScrollActivity}
        scrollEventThrottle={16}
        onScrollBeginDrag={notifyScrollActivity}
        onScrollEndDrag={notifyScrollActivity}
        onMomentumScrollBegin={notifyScrollActivity}
        onMomentumScrollEnd={notifyScrollActivity}
      >
        {headerComponent ? (
          <View style={styles.headerLayer} pointerEvents="box-none">
            {headerComponent}
          </View>
        ) : null}

        {/* ============================================================ */}
        {/* REALISTIC 3D TROPICAL ISLAND WORLD CANVAS                    */}
        {/* ============================================================ */}
        <View
          style={[
            styles.mapCanvas,
            {
              width: mapWidth,
              height: mapHeight,
              marginTop: isDesktop ? -14 : -8,
            },
          ]}
        >
          {/* 1. High-Resolution Realistic Island Game Artwork */}
          <Image
            source={require('@/assets/images/tropical_island_map.jpg')}
            style={[styles.mapBackgroundImage, { width: mapWidth, height: mapHeight }]}
            resizeMode="stretch"
          />

          {/* Seamless sky blend overlay at the top edge of the map canvas */}
          <LinearGradient
            colors={
              isDark
                ? ['rgba(9, 26, 54, 0.96)', 'rgba(9, 26, 54, 0.55)', 'rgba(9, 26, 54, 0)']
                : ['#2EA5EC', 'rgba(46, 165, 236, 0.55)', 'rgba(46, 165, 236, 0)']
            }
            style={styles.topSkySeamlessBlend}
            pointerEvents="none"
          />

          {/* Seamless ocean blend overlay at the bottom edge of the map canvas */}
          <LinearGradient
            colors={
              isDark
                ? ['rgba(20, 60, 116, 0)', 'rgba(20, 60, 116, 0.72)', '#143C74']
                : ['rgba(24, 137, 197, 0)', 'rgba(24, 137, 197, 0.65)', '#1889C5']
            }
            style={styles.bottomOceanSeamlessBlend}
            pointerEvents="none"
          />

          {/* Continuous Connecting Game Road From Level 1 Through Level 10 */}
          {connectingRoadPath ? (
            <View
              style={[styles.roadOverlayWrap, { width: mapWidth, height: mapHeight }]}
              pointerEvents="none"
            >
              <Svg width={mapWidth} height={mapHeight}>
                <Path
                  d={connectingRoadPath}
                  y={2.5}
                  stroke="rgba(15, 23, 42, 0.28)"
                  strokeWidth={isDesktop ? 21 : 16}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d={connectingRoadPath}
                  stroke="#B0895A"
                  strokeWidth={isDesktop ? 17 : 13}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d={connectingRoadPath}
                  stroke="#FDE6BA"
                  strokeWidth={isDesktop ? 11.5 : 8.5}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d={connectingRoadPath}
                  stroke="rgba(148, 102, 52, 0.68)"
                  strokeWidth={isDesktop ? 3.4 : 2.6}
                  strokeDasharray="6, 9"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          ) : null}

          {/* Floating Action Buttons (Mail, Gift, Wheel) integrated into upper-right island sky */}
          <View
            style={[
              styles.floatingRightActionDock,
              {
                right: isDesktop ? 24 : 14,
                top: Math.max(28, Math.round(mapHeight * 0.135)),
              },
            ]}
            pointerEvents="box-none"
          >
            {/* Mail Envelope */}
            <Pressable
              onPress={handleOpenMail}
              style={({ pressed }) => [styles.roundSideBtn, styles.mailBtn, pressed && styles.btnPressed]}
              accessibilityRole="button"
              accessibilityLabel="Mail messages"
            >
              <Text style={{ fontSize: 20 }}>✉️</Text>
              <View style={styles.sideBadgeRed}><Text style={styles.sideBadgeText}>4</Text></View>
            </Pressable>

            {/* Golden Gift Box */}
            <Pressable
              onPress={handleOpenGift}
              style={({ pressed }) => [styles.roundSideBtn, styles.giftBoxBtn, pressed && styles.btnPressed]}
              accessibilityRole="button"
              accessibilityLabel="Daily Gift Box"
            >
              <Text style={{ fontSize: 20 }}>🎁</Text>
              <View style={styles.sideBadgeRed}><Text style={styles.sideBadgeText}>!</Text></View>
            </Pressable>

            {/* Lucky Spin Wheel */}
            <Pressable
              onPress={handleOpenSpin}
              style={({ pressed }) => [styles.roundSideBtn, styles.spinWheelBtn, pressed && styles.btnPressed]}
              accessibilityRole="button"
              accessibilityLabel="Lucky Spin Wheel"
            >
              <Text style={{ fontSize: 20 }}>🎡</Text>
              <View style={styles.spinTimerPill}><Text style={styles.spinTimerText}>Free</Text></View>
            </Pressable>
          </View>

          {/* 2. Realistic Water Sparkle Highlights */}
          <WaterGlint x={mapWidth * 0.25} y={mapHeight * 0.82} delay={0} />
          <WaterGlint x={mapWidth * 0.72} y={mapHeight * 0.88} delay={600} />
          <WaterGlint x={mapWidth * 0.76} y={mapHeight * 0.62} delay={1200} />
          <WaterGlint x={mapWidth * 0.16} y={mapHeight * 0.44} delay={400} />
          <WaterGlint x={mapWidth * 0.14} y={mapHeight * 0.24} delay={900} />

          {/* ========================================================== */}
          {/* FINISH POINT BANNER ABOVE LEVEL 10 (BELOW SUMMIT TROPHY)   */}
          {/* ========================================================== */}
          {levelPoints[9] && summitStatus && (
            <View
              style={[
                styles.finishPointBannerWrap,
                {
                  left: levelPoints[9].x - 52,
                  top: levelPoints[9].y - (bossPlatformSize / 2 + 28),
                },
              ]}
              pointerEvents="box-none"
            >
              <Pressable
                onPress={() => {
                  if (summitStatus.unlocked) {
                    void playSound('tap');
                    onLevelPress?.(summitStatus.level);
                  } else {
                    void playSound('tap');
                    void speak(
                      'Level 10 Finish Point is coming soon! Play Level 1 now!',
                      { interrupt: true },
                    );
                  }
                }}
                style={({ pressed }) => [
                  styles.finishPointBadge,
                  pressed && styles.btnPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Finish Point Level 10"
              >
                <View style={styles.finishPointNeutral}>
                  <Text style={styles.finishFlagIcon}>🏁</Text>
                  <Text style={styles.finishPointLabel}>FINISH</Text>
                  <Text style={styles.finishTrophyIcon}>🏆</Text>
                </View>
                <View style={styles.finishPointer} pointerEvents="none" />
              </Pressable>
            </View>
          )}

          {/* ========================================================== */}
          {/* LEVEL 1 LABEL / PLAY PIN POSITIONED DIRECTLY ABOVE LEVEL 1 */}
          {/* ========================================================== */}
          {levelPoints[0] && firstStatus && (
            <View
              style={[
                styles.floatingPlayPinWrap,
                {
                  left: levelPoints[0].x - 52,
                  top: levelPoints[0].y - (platformSize / 2 + 46),
                },
              ]}
              pointerEvents="box-none"
            >
              <Pressable
                onPress={() => {
                  void playSound('tap');
                  onLevelPress?.(firstStatus.level);
                }}
                style={({ pressed }) => [
                  styles.playButtonPin,
                  pressed && styles.btnPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Level 1 Start"
              >
                <View style={styles.playButtonNeutral}>
                  <Text style={styles.playButtonArrow}>▶</Text>
                  <Text style={styles.playButtonLabel}>LEVEL 1</Text>
                </View>
                {/* Downward pointer triangle pointing directly down to Level 1 */}
                <View style={styles.playButtonPointer} pointerEvents="none" />
              </Pressable>
            </View>
          )}

          {/* ========================================================== */}
          {/* INTERACTIVE LEVEL BUTTONS (ALL 10 LEVELS ON ISLAND LAYOUT) */}
          {/* ========================================================== */}
          {statuses.map((s, idx) => {
            const pt = levelPoints[s.mapIndex] ?? { x: mapWidth / 2, y: 800 };
            const isSummit = s.isSummit;
            const currentSize = isSummit ? bossPlatformSize : platformSize;
            const currentRadius = currentSize / 2;
            const isSelected = idx === selectedLevelIndex;

            return (
              <View
                key={s.level.id}
                style={[
                  styles.nodeAbsoluteSlot,
                  {
                    width: currentSize,
                    height: currentSize,
                    left: pt.x - currentRadius,
                    top: pt.y - currentRadius,
                    zIndex: isSelected ? 25 : 10 + s.mapIndex,
                  },
                ]}
              >
                <MapLevelPlatform
                  level={s.level}
                  index={s.mapIndex}
                  theme={s.theme}
                  unlocked={s.unlocked}
                  isComingSoon={s.isComingSoon}
                  stars={s.stars}
                  isSummit={isSummit}
                  isDesktop={isDesktop}
                  size={currentSize}
                  onPress={() => {
                    setSelectedOverride({ base: nextIdx, idx });
                    if (s.unlocked) {
                      void playSound('tap');
                      onLevelPress?.(s.level);
                    } else {
                      void playSound('tap');
                      void speak(
                        `Level ${s.mapIndex + 1} is coming soon! Play Level 1 now!`,
                        { interrupt: true },
                      );
                    }
                  }}
                />
              </View>
            );
          })}

        </View>

        {/* Seamless bottom ocean extension matching the artwork's bottom edge (#1889C5) */}
        <View
          style={[
            styles.bottomOceanExtension,
            {
              width: mapWidth,
              backgroundColor: isDark ? '#143C74' : '#1889C5',
            },
          ]}
          pointerEvents="none"
        />
      </ScrollView>

      {/* Daily Gift Modal */}
      <Modal visible={giftModalVisible} transparent animationType="fade" onRequestClose={() => setGiftModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <Animated.View entering={FadeInUp.duration(320)} style={styles.modalCard}>
            <Text style={{ fontSize: 56, marginBottom: 6 }}>🎁✨</Text>
            <Text style={styles.modalTitle}>Daily Island Gift!</Text>
            <Text style={styles.modalMessage}>You earned a special explorer reward!</Text>
            <View style={styles.modalRewardRow}>
              <View style={styles.modalRewardItem}><Text style={{ fontSize: 26 }}>🪙</Text><Text style={styles.modalRewardVal}>+100 Coins</Text></View>
              <View style={styles.modalRewardItem}><Text style={{ fontSize: 26 }}>❤️</Text><Text style={styles.modalRewardVal}>Full Lives</Text></View>
            </View>
            <Pressable onPress={() => { void playSound('pop'); setGiftModalVisible(false); }} style={styles.modalClaimBtn}>
              <Text style={styles.modalClaimBtnText}>CLAIM BONUS! 🌟</Text>
            </Pressable>
          </Animated.View>
        </View>
      </Modal>

      {/* Lucky Spin Modal */}
      <Modal visible={spinModalVisible} transparent animationType="fade" onRequestClose={() => setSpinModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <Animated.View entering={FadeInUp.duration(320)} style={styles.modalCard}>
            <Text style={{ fontSize: 56, marginBottom: 6 }}>🎡🎉</Text>
            <Text style={styles.modalTitle}>Lucky Island Wheel!</Text>
            <Text style={styles.modalMessage}>Spin the wheel to win stars and coins!</Text>
            <View style={styles.luckySpinWheelGraphic}><Text style={{ fontSize: 56 }}>🌟</Text></View>
            <Pressable onPress={() => { void playSound('pop'); setSpinModalVisible(false); }} style={[styles.modalClaimBtn, { backgroundColor: '#00C853', borderBottomColor: '#007E33' }]}>
              <Text style={styles.modalClaimBtnText}>SPIN NOW! 🎯</Text>
            </Pressable>
          </Animated.View>
        </View>
      </Modal>

      {/* Mail Modal */}
      <Modal visible={mailModalVisible} transparent animationType="fade" onRequestClose={() => setMailModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <Animated.View entering={FadeInUp.duration(320)} style={styles.modalCard}>
            <Text style={{ fontSize: 52, marginBottom: 6 }}>✉️🌟</Text>
            <Text style={styles.modalTitle}>Island Mailbox</Text>
            <Text style={styles.modalMessage}>&ldquo;Keep exploring the island! You are doing fantastic, Little Explorer!&rdquo; — Sparky ⭐</Text>
            <Pressable onPress={() => { void playSound('pop'); setMailModalVisible(false); }} style={styles.modalClaimBtn}>
              <Text style={styles.modalClaimBtnText}>AWESOME! 👍</Text>
            </Pressable>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Animation                                   */
/* -------------------------------------------------------------------------- */

function wigglePedestal(value: SharedValue<number>): void {
  value.value = withSequence(
    withTiming(-7, { duration: 60 }),
    withTiming(7, { duration: 60 }),
    withTiming(-4, { duration: 60 }),
    withTiming(4, { duration: 60 }),
    withTiming(0, { duration: 70 }),
  );
}

/**
 * Animated Water Shimmer Glint
 */
function WaterGlint({ x, y, delay }: { x: number; y: number; delay: number }) {
  const scale = useSharedValue(0.7);
  const opacity = useSharedValue(0.2);

  useEffect(() => {
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.2, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.6, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.85, { duration: 1600 }),
          withTiming(0.2, { duration: 1600 }),
        ),
        -1,
        true,
      ),
    );
  }, [delay, scale, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.waterGlintWrap,
        { left: x - 12, top: y - 12 },
        animStyle,
      ]}
      pointerEvents="none"
    >
      <Text style={styles.waterGlintEmoji}>✨</Text>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*         Natural Map Level Platform (Clean Neutral Island Marker)           */
/* -------------------------------------------------------------------------- */

function MapLevelPlatform({
  level,
  index,
  theme,
  unlocked,
  isComingSoon = false,
  stars,
  isSummit = false,
  isDesktop = false,
  size,
  onPress,
}: {
  level: GameLevel;
  index: number;
  theme: LevelThemeConfig;
  unlocked: boolean;
  isComingSoon?: boolean;
  stars: 0 | 1 | 2 | 3;
  isSummit?: boolean;
  isDesktop?: boolean;
  size: number;
  onPress: () => void;
}) {
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  const currentLvl = level.order || level.levelNumber || index + 1;
  const numberFontSize = isSummit
    ? isDesktop
      ? 20
      : 16
    : isDesktop
      ? 18
      : 15;

  const handlePress = () => {
    if (unlocked) {
      onPress();
      return;
    }
    wigglePedestal(shake);
    onPress();
  };

  return (
    <Animated.View style={[styles.platformWrapper, shakeStyle]}>
      {/* Clean Neutral Level Button (Levels 1 to 10) */}
      <Pressable
        onPress={handlePress}
        hitSlop={8}
        style={({ pressed }) => [
          styles.levelButton,
          unlocked ? styles.levelButtonUnlocked : styles.levelButtonLocked,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
          pressed && styles.hotspotPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={
          isComingSoon
            ? `${theme.name} Level ${currentLvl} Coming Soon`
            : `${theme.name} Level ${currentLvl}`
        }
      >
        <View
          style={[
            styles.levelGlossBevel,
            {
              width: Math.round(size * 0.62),
              height: Math.max(5, Math.round(size * 0.22)),
              borderRadius: Math.round(size * 0.12),
            },
          ]}
          pointerEvents="none"
        />
        <Text
          style={[
            styles.levelNumberText,
            { fontSize: numberFontSize },
            unlocked ? styles.levelNumberTextUnlocked : styles.levelNumberTextLocked,
          ]}
        >
          {currentLvl}
        </Text>
      </Pressable>

      {/* Lock Badge on Top-Right Rim for Locked / Coming Soon Levels */}
      {!unlocked && (
        <View style={styles.lockBadgeCorner} pointerEvents="none">
          <Text style={styles.lockBadgeEmoji}>🔒</Text>
        </View>
      )}

      {/* Coming Soon Pill below Levels 2-10; Star Rating Pill below Level 1 */}
      {isComingSoon ? (
        <View
          style={[
            styles.comingSoonWrap,
            { bottom: isDesktop ? -16 : -12 },
          ]}
          pointerEvents="none"
        >
          <View style={styles.comingSoonPill}>
            <Text
              style={[
                styles.comingSoonText,
                !isDesktop && styles.comingSoonTextCompact,
              ]}
              numberOfLines={1}
            >
              Coming Soon
            </Text>
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.platformStarRatingPill,
            { bottom: isDesktop ? -14 : -11 },
          ]}
          pointerEvents="none"
        >
          {[1, 2, 3].map((starIdx) => {
            const isFilled = starIdx <= stars;
            return (
              <Text
                key={starIdx}
                style={[
                  styles.starIconText,
                  !isDesktop && styles.starIconTextCompact,
                  isFilled ? styles.starIconFilled : styles.starIconEmpty,
                ]}
              >
                {isFilled ? '★' : '☆'}
              </Text>
            );
          })}
        </View>
      )}
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: 'transparent',
  },
  scroll: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    alignItems: 'center',
    width: '100%',
    paddingBottom: 0,
  },
  headerLayer: {
    width: '100%',
    zIndex: 10,
  },

  // =========================================================================
  // Floating Action Dock (Mail, Gift, Wheel on Right Side)
  // =========================================================================
  floatingRightActionDock: {
    position: 'absolute',
    zIndex: 45,
    gap: 10,
    alignItems: 'center',
  },
  roundSideBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderBottomWidth: 3.5,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 5,
    position: 'relative',
  },
  mailBtn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderBottomColor: '#94A3B8',
  },
  sideBadgeRed: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FF1744',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  sideBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
    lineHeight: 12,
  },
  giftBoxBtn: {
    backgroundColor: '#FFD600',
    borderColor: '#FFF9C4',
    borderBottomColor: '#FF8F00',
  },
  spinWheelBtn: {
    backgroundColor: '#7C4DFF',
    borderColor: '#D1C4E9',
    borderBottomColor: '#4A148C',
  },
  spinTimerPill: {
    position: 'absolute',
    bottom: -7,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderRadius: 5,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  spinTimerText: {
    color: '#FFFFFF',
    fontSize: 7.5,
    fontWeight: '900',
  },

  btnPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.92,
  },

  // =========================================================================
  // Map Canvas & Background Artwork
  // =========================================================================
  mapCanvas: {
    position: 'relative',
    overflow: 'hidden',
    zIndex: 1,
  },
  topSkySeamlessBlend: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 34,
    zIndex: 2,
  },
  bottomOceanSeamlessBlend: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 44,
    zIndex: 2,
  },
  roadOverlayWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 4,
  },
  bottomOceanExtension: {
    height: 92,
    marginTop: -2,
  },
  mapBackgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  waterGlintWrap: {
    position: 'absolute',
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterGlintEmoji: {
    fontSize: 18,
    color: '#FFFFFF',
    textShadowColor: '#00E5FF',
    textShadowRadius: 8,
  },

  // =========================================================================
  // Finish Point Banner Positioned Above Level 10 (Below Summit Trophy)
  // =========================================================================
  finishPointBannerWrap: {
    position: 'absolute',
    width: 104,
    alignItems: 'center',
    zIndex: 40,
  },
  finishPointBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  finishPointNeutral: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    borderBottomWidth: 2.5,
    borderBottomColor: '#94A3B8',
  },
  finishFlagIcon: {
    fontSize: 10,
  },
  finishPointLabel: {
    color: '#0F172A',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  finishTrophyIcon: {
    fontSize: 10,
  },
  finishPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#94A3B8',
    alignSelf: 'center',
    marginTop: -1,
  },

  // =========================================================================
  // Primary Play Button Positioned Above Level 1
  // =========================================================================
  floatingPlayPinWrap: {
    position: 'absolute',
    width: 104,
    alignItems: 'center',
    zIndex: 40,
  },
  playButtonPin: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  playButtonNeutral: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderBottomWidth: 3.5,
    borderBottomColor: '#64748B',
  },
  playButtonArrow: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '900',
  },
  playButtonLabel: {
    color: '#0F172A',
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  playButtonPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#64748B',
    alignSelf: 'center',
    marginTop: -1,
  },

  // =========================================================================
  // Level Platform System (Clean Neutral Level Buttons Without Level Colors)
  // =========================================================================
  nodeAbsoluteSlot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  platformWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  levelButton: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 2,
    borderBottomWidth: 4,
    shadowColor: '#0F172A',
    shadowOpacity: 0.28,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  levelButtonUnlocked: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderColor: '#FFFFFF',
    borderBottomColor: '#64748B',
  },
  levelButtonLocked: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderColor: 'rgba(255, 255, 255, 0.9)',
    borderBottomColor: '#94A3B8',
  },
  levelGlossBevel: {
    position: 'absolute',
    top: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  levelNumberText: {
    fontWeight: '900',
    textAlign: 'center',
    includeFontPadding: false,
  },
  levelNumberTextUnlocked: {
    color: '#0F172A',
  },
  levelNumberTextLocked: {
    color: '#1E293B',
  },
  lockBadgeCorner: {
    position: 'absolute',
    top: -6,
    right: -6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderRadius: 9,
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    zIndex: 12,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 4,
  },
  lockBadgeEmoji: {
    fontSize: 9.5,
    lineHeight: 11.5,
  },
  hotspotPressed: {
    transform: [{ scale: 0.92 }],
    opacity: 0.85,
  },
  platformStarRatingPill: {
    position: 'absolute',
    bottom: -14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.32)',
    gap: 2,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 4,
  },
  starIconText: {
    fontSize: 10,
    lineHeight: 12,
    textAlign: 'center',
  },
  starIconTextCompact: {
    fontSize: 8.5,
    lineHeight: 10,
  },
  starIconFilled: {
    color: '#FFD700',
    textShadowColor: 'rgba(255, 160, 0, 0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  starIconEmpty: {
    color: '#94A3B8',
    opacity: 0.9,
  },
  comingSoonWrap: {
    position: 'absolute',
    left: -36,
    right: -36,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 14,
  },
  comingSoonPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.42)',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 4,
  },
  comingSoonText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  comingSoonTextCompact: {
    fontSize: 7.5,
  },

  // =========================================================================
  // Easter Egg Modals
  // =========================================================================
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '90%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFE082',
    borderBottomWidth: 6,
    borderBottomColor: '#FFB300',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 4,
  },
  modalMessage: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 14,
  },
  modalRewardRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  modalRewardItem: {
    alignItems: 'center',
    gap: 2,
  },
  modalRewardVal: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
  },
  luckySpinWheelGraphic: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#FEF08A',
    borderWidth: 4,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  modalClaimBtn: {
    backgroundColor: '#FF2A85',
    paddingVertical: 10,
    paddingHorizontal: 26,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderBottomWidth: 4,
    borderBottomColor: '#C2185B',
  },
  modalClaimBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});