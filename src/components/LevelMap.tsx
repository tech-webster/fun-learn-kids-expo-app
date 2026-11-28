/**
 * FunLearn Kids — Realistic Tropical Island Adventure Map.
 *
 * Implements a high-end mobile casual game level map:
 * - High-resolution realistic 3D island artwork:
 *     * Turquoise ocean with realistic sun caustics, wave wakes, and shoreline surf.
 *     * Lush tropical coconut palm trees 🌴, sandy islets, and vibrant island flora.
 *     * Majestic rocky mountain summit with carved cartoon animal face and crystal cascading waterfall.
 *     * Seaplane docked in the calm tropical lagoon.
 * - Continuous, smooth winding water trail connecting all 10 levels from the bottom sandy islet to the mountain peak.
 * - 10 Highly Creative & Engaging 3D Level Pedestals:
 *     1. Level 1: 🔤 Alphabet Beach (Active & Playable! Pulsing emerald beacon & bouncing Sparky mascot pin)
 *     2. Level 2: 🔢 Number Coral (Sapphire puck with topic badge & audio feedback)
 *     3. Level 3: 🎨 Color Lagoon (Amethyst puck with topic badge)
 *     4. Level 4: 🔷 Shape Shore (Aquamarine puck with topic badge)
 *     5. Level 5: 🦁 Animal Jungle (Emerald jungle puck with topic badge)
 *     6. Level 6: 👑 Treasure Milestone (Royal Crimson Red Milestone with Gold Crown)
 *     7. Level 7: 🦕 Dino Canyon (Amber puck with topic badge)
 *     8. Level 8: 🚀 Sky Lookout (Cosmic Violet puck with topic badge)
 *     9. Level 9: 🎵 Melody Ridge (Rose Pink puck with topic badge)
 *     10. Level 10: 🏆 Summit Champion (Grand Gold Finish Point Trophy at the mountain peak!)
 * - Full Interactive HUD:
 *     * Top: Lives ❤️ 5/5 +, Gold Coins 🟡 12,345 +
 *     * Side boosters: Island Mail ✉️ (with unread badge), Daily Gift Box 🎁, Lucky Spin 🎡
 *     * Bottom dock: Quick settings (Sound, Music, Power) and Store cart 🛒
 */

import React, { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, {
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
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

// 10 Creative Level Themes matching the island terrain
export interface LevelThemeConfig {
  xRatio: number;
  yRatio: number;
  name: string;
  subtitle: string;
  icon: string;
  accentColor: string;
  speechText: string;
}

const LEVEL_THEMES: LevelThemeConfig[] = [
  {
    xRatio: 0.520,
    yRatio: 0.880,
    name: 'Alphabet Beach',
    subtitle: 'ABC Quest',
    icon: '🔤',
    accentColor: '#00E676',
    speechText: 'Welcome to Alphabet Beach! Tap to play Level 1!',
  },
  {
    xRatio: 0.695,
    yRatio: 0.772,
    name: 'Number Coral',
    subtitle: '123 Count',
    icon: '🔢',
    accentColor: '#00B0FF',
    speechText: 'Level 2: Number Coral is coming soon! Keep practicing Level 1 to earn all stars!',
  },
  {
    xRatio: 0.590,
    yRatio: 0.672,
    name: 'Color Lagoon',
    subtitle: 'Rainbow Bay',
    icon: '🎨',
    accentColor: '#7C4DFF',
    speechText: 'Level 3: Color Lagoon is coming soon! Paint the tropical island with rainbow colors!',
  },
  {
    xRatio: 0.405,
    yRatio: 0.575,
    name: 'Shape Shore',
    subtitle: 'Bridge Cross',
    icon: '🔷',
    accentColor: '#00E5FF',
    speechText: 'Level 4: Shape Shore is coming soon! Discover magic shapes hidden along the bridge!',
  },
  {
    xRatio: 0.355,
    yRatio: 0.475,
    name: 'Animal Jungle',
    subtitle: 'Jungle Grove',
    icon: '🦁',
    accentColor: '#10B981',
    speechText: 'Level 5: Animal Jungle is coming soon! Meet friendly safari friends in the palm forest!',
  },
  {
    xRatio: 0.575,
    yRatio: 0.400,
    name: 'Treasure Milestone',
    subtitle: 'Gold Crown',
    icon: '👑',
    accentColor: '#FF1744',
    speechText: 'Treasure Island Milestone! Reach Level 6 to unlock the secret pirate treasure chest!',
  },
  {
    xRatio: 0.670,
    yRatio: 0.322,
    name: 'Dino Canyon',
    subtitle: 'Waterfall Tier',
    icon: '🦕',
    accentColor: '#F59E0B',
    speechText: 'Level 7: Dino Canyon is coming soon! Splash past the waterfall to discover dinosaur fossils!',
  },
  {
    xRatio: 0.550,
    yRatio: 0.240,
    name: 'Sky Lookout',
    subtitle: 'High Plateau',
    icon: '🚀',
    accentColor: '#8B5CF6',
    speechText: 'Level 8: Sky Lookout is coming soon! Journey high above the clouds on the mountain ridge!',
  },
  {
    xRatio: 0.440,
    yRatio: 0.165,
    name: 'Melody Ridge',
    subtitle: 'Cliffside Harmony',
    icon: '🎵',
    accentColor: '#EC4899',
    speechText: 'Level 9: Melody Ridge is coming soon! Play cheerful songs right under the mountain summit!',
  },
  {
    xRatio: 0.535,
    yRatio: 0.085,
    name: 'Summit Champion',
    subtitle: 'Boss Peak',
    icon: '🏆',
    accentColor: '#FFD600',
    speechText: 'Mount Summit Grand Finale! The finish point of the island quest with the Grand Champion Trophy!',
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

  // Responsive frame: adapts smoothly across phone, tablet, and laptop screens
  const mapWidth = Math.min(windowWidth, 680);
  // Artwork aspect ratio is 1376 / 768 (~1.7917)
  const mapHeight = Math.round(mapWidth * (1376 / 768));
  const nodeSize = Math.min(68, Math.max(52, Math.round(mapWidth * 0.15)));
  const nodeRadius = nodeSize / 2;

  // Easter Egg Modals
  const [giftModalVisible, setGiftModalVisible] = useState(false);
  const [spinModalVisible, setSpinModalVisible] = useState(false);
  const [mailModalVisible, setMailModalVisible] = useState(false);

  const stars =
    totalStars ??
    Object.values(progress).reduce((sum, p) => sum + (p?.stars ?? 0), 0);

  /* ------------------------------------------------------------------ */
  /* Resolve Per-Level State                                            */
  /* ------------------------------------------------------------------ */
  const statuses = useMemo(() => {
    return levels.map((level, idx) => {
      const p = progress[level.id];
      const isCompleted = !!p && (p.completed === true || (p.stars ?? 0) > 0);
      // Launch scope: Level 1 is unlocked & playable; Levels 2-10 are Coming Soon
      const isLevel1 =
        level.id === 'level-1' || level.order === 1 || level.levelNumber === 1 || idx === 0;
      const isComingSoon = !isLevel1;
      const isUnlocked = isLevel1;
      const isMilestone = idx === 5;
      const isSummit = idx === 9;
      const theme = LEVEL_THEMES[idx] ?? LEVEL_THEMES[0];

      return {
        level,
        unlocked: isUnlocked,
        isComingSoon,
        isMilestone,
        isSummit,
        stars: (p?.stars ?? 0) as 0 | 1 | 2 | 3,
        completed: isCompleted,
        theme,
      };
    });
  }, [levels, progress]);

  const activeLevelIndex = statuses.findIndex((s) => s.unlocked && !s.completed);
  const nextIdx = activeLevelIndex >= 0 ? activeLevelIndex : 0;

  /* ------------------------------------------------------------------ */
  /* Map Point Coordinates (Aligning to Pedestals in Artwork)          */
  /* ------------------------------------------------------------------ */
  const nodePoints = useMemo(() => {
    return statuses.map((_, i) => {
      const theme = LEVEL_THEMES[i] ?? LEVEL_THEMES[0];
      const x = mapWidth * theme.xRatio;
      const y = mapHeight * theme.yRatio;
      return { x, y };
    });
  }, [statuses, mapWidth, mapHeight]);

  /** Smooth continuous cubic Bezier path connecting every single level */
  const continuousWaterPath = useMemo(() => {
    if (nodePoints.length === 0) return '';
    let d = `M ${nodePoints[0].x.toFixed(1)} ${nodePoints[0].y.toFixed(1)}`;
    for (let i = 0; i < nodePoints.length - 1; i++) {
      const p0 = nodePoints[i];
      const p1 = nodePoints[i + 1];
      const midY = (p0.y + p1.y) / 2;
      d += ` C ${p0.x.toFixed(1)} ${midY.toFixed(1)}, ${p1.x.toFixed(1)} ${midY.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  }, [nodePoints]);

  /* ------------------------------------------------------------------ */
  /* Auto-scroll to active level on mount                                */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    // Keep at top on initial load so user sees the redesigned header, mascot, and categories
    if (nextIdx === 0) return;
    const targetPoint = nodePoints[nextIdx];
    if (!targetPoint) return;
    const t = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, targetPoint.y - 280),
        animated: true,
      });
    }, 320);
    return () => clearTimeout(t);
  }, [nextIdx, nodePoints]);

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

  return (
    <View style={styles.outerContainer}>
      {/* ============================================================ */}
      {/* FLOATING SIDE ACTION BUTTONS                                 */}
      {/* ============================================================ */}
      {/* Top-Left Mail Envelope */}
      <View
        style={[
          styles.floatingTopLeftDock,
          { left: Math.max(12, (windowWidth - mapWidth) / 2 + 12) },
        ]}
        pointerEvents="box-none"
      >
        <Pressable
          onPress={handleOpenMail}
          style={({ pressed }) => [styles.roundSideBtn, styles.mailBtn, pressed && styles.btnPressed]}
          accessibilityRole="button"
          accessibilityLabel="Mail messages"
        >
          <Text style={{ fontSize: 22 }}>✉️</Text>
          <View style={styles.sideBadgeRed}><Text style={styles.sideBadgeText}>4</Text></View>
        </Pressable>
      </View>

      {/* Top-Right Gift & Lucky Spin Wheel */}
      <View
        style={[
          styles.floatingTopRightDock,
          { right: Math.max(12, (windowWidth - mapWidth) / 2 + 12) },
        ]}
        pointerEvents="box-none"
      >
        {/* Golden Gift Box */}
        <Pressable
          onPress={handleOpenGift}
          style={({ pressed }) => [styles.roundSideBtn, styles.giftBoxBtn, pressed && styles.btnPressed]}
          accessibilityRole="button"
          accessibilityLabel="Daily Gift Box"
        >
          <Text style={{ fontSize: 24 }}>🎁</Text>
          <View style={styles.sideBadgeRed}><Text style={styles.sideBadgeText}>!</Text></View>
        </Pressable>

        {/* Lucky Spin Wheel */}
        <Pressable
          onPress={handleOpenSpin}
          style={({ pressed }) => [styles.roundSideBtn, styles.spinWheelBtn, pressed && styles.btnPressed]}
          accessibilityRole="button"
          accessibilityLabel="Lucky Spin Wheel"
        >
          <Text style={{ fontSize: 22 }}>🎡</Text>
          <View style={styles.spinTimerPill}><Text style={styles.spinTimerText}>16h 45m</Text></View>
        </Pressable>
      </View>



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
        {headerComponent}



        {/* ============================================================ */}
        {/* REALISTIC 3D TROPICAL ISLAND WORLD CANVAS                    */}
        {/* ============================================================ */}
        <View style={[styles.mapCanvas, { width: mapWidth, height: mapHeight }]}>
          {/* 1. High-Resolution Realistic Island Game Artwork */}
          <Image
            source={require('@/assets/images/tropical_island_map.jpg')}
            style={[styles.mapBackgroundImage, { width: mapWidth, height: mapHeight }]}
            resizeMode="stretch"
          />

          {/* Seamless sky blend overlay at the top edge of the map canvas */}
          <LinearGradient
            colors={['#2BA1EB', 'rgba(43, 161, 235, 0.65)', 'rgba(43, 161, 235, 0)']}
            style={styles.topSkySeamlessBlend}
            pointerEvents="none"
          />

          {/* 2. Realistic Water & Island Sparkle Highlights */}
          <WaterGlint x={mapWidth * 0.25} y={mapHeight * 0.82} delay={0} />
          <WaterGlint x={mapWidth * 0.72} y={mapHeight * 0.88} delay={600} />
          <WaterGlint x={mapWidth * 0.76} y={mapHeight * 0.62} delay={1200} />
          <WaterGlint x={mapWidth * 0.16} y={mapHeight * 0.44} delay={400} />
          <WaterGlint x={mapWidth * 0.52} y={mapHeight * 0.12} delay={900} />

          {/* ========================================================== */}
          {/* SVG CONTINUOUS WATER WAKE TRAIL (Physical Connection)      */}
          {/* ========================================================== */}
          <Svg width={mapWidth} height={mapHeight} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <SvgGradient id="waterTrailGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#FFE082" />
                <Stop offset="30%" stopColor="#80D8FF" />
                <Stop offset="70%" stopColor="#00E5FF" />
                <Stop offset="100%" stopColor="#00E676" />
              </SvgGradient>
              <SvgGradient id="wakeGlowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="rgba(255, 255, 255, 0.95)" />
                <Stop offset="100%" stopColor="rgba(255, 255, 255, 0.7)" />
              </SvgGradient>
            </Defs>

            {/* Glowing Water Splash Wake underneath the path */}
            <Path
              d={continuousWaterPath}
              stroke="url(#wakeGlowGrad)"
              strokeWidth="22"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Vibrant Turquoise Stream connecting the nodes */}
            <Path
              d={continuousWaterPath}
              stroke="url(#waterTrailGrad)"
              strokeWidth="12"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Luminous Golden Stepping Dots along the trail */}
            <Path
              d={continuousWaterPath}
              stroke="#FFFFFF"
              strokeWidth="4.5"
              fill="none"
              strokeDasharray="4, 13"
              strokeLinecap="round"
            />
          </Svg>

          {/* ========================================================== */}
          {/* CREATIVE 3D STEPPING STONE BUTTONS (Levels 1 to 10)        */}
          {/* ========================================================== */}
          {statuses.map((s, idx) => {
            const pt = nodePoints[idx] ?? { x: mapWidth / 2, y: 800 };
            const isNext = idx === nextIdx;

            return (
              <View
                key={s.level.id}
                style={[
                  styles.nodeAbsoluteSlot,
                  {
                    width: nodeSize,
                    height: nodeSize,
                    left: pt.x - nodeRadius,
                    top: pt.y - nodeRadius,
                  },
                ]}
              >
                <CreativeIslandPedestal
                  level={s.level}
                  index={idx}
                  theme={s.theme}
                  unlocked={s.unlocked}
                  isComingSoon={s.isComingSoon}
                  isMilestone={s.isMilestone}
                  isSummit={s.isSummit}
                  completed={s.completed}
                  stars={s.stars}
                  isNext={isNext}
                  isDark={isDark}
                  nodeSize={nodeSize}
                  nodeRadius={nodeRadius}
                  onPress={() => {
                    if (s.unlocked) {
                      void playSound('tap');
                      onLevelPress?.(s.level);
                    }
                  }}
                />
              </View>
            );
          })}

          {/* Seamless bottom ocean extension to match bottom ocean color */}
          <View style={[styles.bottomOceanExtension, { width: mapWidth }]} pointerEvents="none" />
        </View>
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
            <Text style={styles.modalMessage}>"Keep practicing Level 1! You are doing fantastic, Little Explorer!" — Sparky ⭐</Text>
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
    withTiming(-9, { duration: 70 }),
    withTiming(9, { duration: 70 }),
    withTiming(-6, { duration: 70 }),
    withTiming(6, { duration: 70 }),
    withTiming(0, { duration: 80 }),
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
/*         Creative 3D Stepping Stone Button                                  */
/* -------------------------------------------------------------------------- */

function CreativeIslandPedestal({
  level,
  index,
  theme,
  unlocked,
  isComingSoon = false,
  isMilestone = false,
  isSummit = false,
  completed,
  stars,
  isNext,
  isDark = false,
  nodeSize,
  nodeRadius,
  onPress,
}: {
  level: GameLevel;
  index: number;
  theme: LevelThemeConfig;
  unlocked: boolean;
  isComingSoon?: boolean;
  isMilestone?: boolean;
  isSummit?: boolean;
  completed: boolean;
  stars: 0 | 1 | 2 | 3;
  isNext: boolean;
  isDark?: boolean;
  nodeSize: number;
  nodeRadius: number;
  onPress: () => void;
}) {
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  // Player Mascot Pin Bouncing Animation
  const pinBounce = useSharedValue(0);
  useEffect(() => {
    if (isNext && unlocked) {
      pinBounce.value = withRepeat(
        withSequence(
          withTiming(-8, { duration: 420 }),
          withTiming(0, { duration: 420 }),
        ),
        -1,
        true,
      );
    }
  }, [isNext, unlocked, pinBounce]);

  const pinAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pinBounce.value }],
  }));

  // Pulsing Halo for Active Level
  const haloScale = useSharedValue(1);
  useEffect(() => {
    if (isNext && unlocked) {
      haloScale.value = withRepeat(
        withSequence(
          withTiming(1.18, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.0, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      );
    }
  }, [isNext, unlocked, haloScale]);

  const haloAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: haloScale.value }],
  }));

  const isCompleted = completed || stars > 0;
  const currentLvl = level.order || level.levelNumber || index + 1;

  const handlePress = () => {
    if (unlocked) {
      onPress();
      return;
    }
    wigglePedestal(shake);
    void playSound('tap');
    void speak(theme.speechText, { interrupt: true });
  };

  return (
    <Animated.View style={[styles.pedestalWrapper, shakeStyle]}>
      {/* Active Level Pulsing Halo Ring */}
      {isNext && unlocked && (
        <Animated.View
          style={[
            styles.activePulsingHalo,
            {
              width: nodeSize + 24,
              height: nodeSize + 24,
              borderRadius: (nodeSize + 24) / 2,
            },
            haloAnimatedStyle,
          ]}
          pointerEvents="none"
        />
      )}

      {/* Active Player Character Avatar Pin */}
      {isNext && unlocked && (
        <Animated.View style={[styles.playerAvatarPin, pinAnimatedStyle]} pointerEvents="none">
          <View style={styles.playerAvatarBubble}>
            <Text style={styles.playerAvatarBubbleText}>PLAY! 🚀</Text>
          </View>
          <View style={styles.playerAvatarFrame}>
            <Text style={styles.playerAvatarEmoji}>🌟</Text>
          </View>
          <View style={styles.playerAvatarArrow} />
        </Animated.View>
      )}

      {/* 3D Stepping Stone Interactive Button */}
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          styles.pedestalButton,
          isSummit
            ? styles.puckSummitGold
            : isMilestone
              ? styles.puckMilestoneRed
              : unlocked
                ? styles.puckActiveGreen
                : isCompleted
                  ? styles.puckCompletedBlue
                  : index === 1
                    ? styles.puckOceanRock
                    : styles.puckLockedSilver,
          {
            width: nodeSize,
            height: nodeSize,
            borderRadius: nodeRadius,
          },
          isNext && unlocked && styles.pedestalButtonActiveGlow,
          pressed && styles.pedestalButtonPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${theme.name} Level ${currentLvl}`}
      >
        {/* Top Gloss Reflection Bevel */}
        <View style={styles.pedestalGlossBevel} pointerEvents="none" />

        {/* Center Content */}
        {isSummit ? (
          <Text style={{ fontSize: 24 }}>🏆</Text>
        ) : isMilestone ? (
          <Text style={{ fontSize: 22 }}>👑</Text>
        ) : unlocked ? (
          <View style={styles.pedestalCenterActive}>
            <Text style={styles.pedestalNumberText}>{currentLvl}</Text>
          </View>
        ) : (
          <View style={styles.pedestalCenterLocked}>
            <View style={styles.lockedNumberRow}>
              <Text
                style={
                  index === 1
                    ? styles.pedestalNumberTextOcean
                    : styles.pedestalNumberTextLocked
                }
              >
                {currentLvl}
              </Text>
              <Text style={styles.pedestalLockSmallEmoji}>🔒</Text>
            </View>
          </View>
        )}
      </Pressable>

      {/* Level Label Pill */}
      <View
        style={[
          styles.levelLabelPill,
          unlocked && styles.levelLabelPillActive,
          isMilestone && styles.levelLabelPillMilestone,
          isSummit && styles.levelLabelPillSummit,
          index === 1 && styles.levelLabelPillOcean,
        ]}
        pointerEvents="none"
      >
        <Text
          style={[
            styles.levelLabelText,
            (unlocked || isMilestone || isSummit) && styles.levelLabelTextLight,
            index === 1 && styles.levelLabelTextOcean,
          ]}
        >
          {isSummit ? '🏆 FINISH' : isMilestone ? '👑 TREASURE' : `LVL ${currentLvl}`}
        </Text>
      </View>

      {/* Engaging Topic Subtitle Badge */}
      <View style={styles.topicSubtitleBadge} pointerEvents="none">
        <Text style={styles.topicSubtitleText}>{theme.name}</Text>
      </View>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: 40,
  },

  // =========================================================================
  // Top HUD Bar (Lives ❤️ 5/5 + and Coins 🟡 123456 +)
  // =========================================================================
  topHudContainer: {
    width: '94%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 6,
    zIndex: 10,
  },
  hudCapsuleLives: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#BAE6FD',
    borderBottomWidth: 4,
    borderBottomColor: '#38BDF8',
    paddingVertical: 5,
    paddingHorizontal: 9,
    gap: 7,
    shadowColor: '#0284C7',
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4,
  },
  hudHeartEmoji: { fontSize: 19 },
  hudHeartsBar: { flexDirection: 'row', alignItems: 'center' },
  hudGreenPlusBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#00E676',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00C853',
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 2,
  },
  hudGreenPlusText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '900',
    lineHeight: 15,
  },
  hudIslandTitlePill: {
    backgroundColor: 'rgba(0, 52, 77, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FFE082',
    borderBottomWidth: 3,
    borderBottomColor: '#FFB300',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  hudIslandTitleText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.4,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  hudCapsuleCoins: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#BAE6FD',
    borderBottomWidth: 4,
    borderBottomColor: '#38BDF8',
    paddingVertical: 5,
    paddingHorizontal: 11,
    gap: 7,
    shadowColor: '#0284C7',
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4,
  },
  hudCoinEmoji: { fontSize: 17 },
  hudCoinValueText: {
    color: '#0284C7',
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // =========================================================================
  // Floating Action Docks (Top-Left, Top-Right, Bottom-Left, Bottom-Right)
  // =========================================================================
  floatingTopLeftDock: {
    position: 'absolute',
    top: 240,
    left: 12,
    zIndex: 99,
  },
  roundSideBtn: {
    width: 48,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderBottomWidth: 4.5,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 6,
    position: 'relative',
  },
  mailBtn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderBottomColor: '#94A3B8',
  },
  sideBadgeRed: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FF1744',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF1744',
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 3,
  },
  sideBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },

  floatingTopRightDock: {
    position: 'absolute',
    top: 240,
    right: 12,
    zIndex: 99,
    gap: 12,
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
    bottom: -9,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    borderRadius: 7,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  spinTimerText: {
    color: '#FFFFFF',
    fontSize: 7.5,
    fontWeight: '900',
  },

  // Bottom-Left Quick Settings Dock (Power, Music, Sound, Gear)
  floatingBottomLeftDock: {
    position: 'absolute',
    bottom: 25,
    left: 12,
    zIndex: 99,
  },
  quickSettingsCapsule: {
    backgroundColor: '#00ACC1',
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: '#80DEEA',
    borderBottomWidth: 4.5,
    borderBottomColor: '#006064',
    paddingVertical: 7,
    paddingHorizontal: 7,
    alignItems: 'center',
    gap: 9,
    shadowColor: '#006064',
    shadowOpacity: 0.38,
    shadowRadius: 8,
    elevation: 7,
  },
  quickSettingItem: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickSettingGearItem: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#00E5FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#00B0FF',
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },

  // Bottom-Right Pink Shop Button
  floatingBottomRightDock: {
    position: 'absolute',
    bottom: 30,
    right: 14,
    zIndex: 99,
  },
  shopBtnPink: {
    width: 56,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FF2A85',
    borderColor: '#FF80AB',
    borderWidth: 2.5,
    borderBottomWidth: 5,
    borderBottomColor: '#C2185B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C2185B',
    shadowOpacity: 0.38,
    shadowRadius: 8,
    elevation: 7,
  },

  btnPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.92,
  },

  // =========================================================================
  // Map Canvas & High-Resolution Background Artwork
  // =========================================================================
  mapCanvas: {
    position: 'relative',
    overflow: 'hidden',
    marginTop: -4,
  },
  topSkySeamlessBlend: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 48,
    zIndex: 2,
  },
  bottomOceanExtension: {
    position: 'absolute',
    bottom: -60,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: '#1781BD',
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
    fontSize: 20,
    color: '#FFFFFF',
    textShadowColor: '#00E5FF',
    textShadowRadius: 8,
  },

  // =========================================================================
  // Level Node Positioning & 3D Buttons
  // =========================================================================
  nodeAbsoluteSlot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pedestalWrapper: {
    alignItems: 'center',
    position: 'relative',
  },

  // Pulsing Halo for Active Level
  activePulsingHalo: {
    position: 'absolute',
    borderWidth: 3.5,
    borderColor: '#FFEB3B',
    backgroundColor: 'rgba(255, 235, 59, 0.25)',
    top: -12,
  },

  // Active Player Character Pin hovering over Active Level
  playerAvatarPin: {
    position: 'absolute',
    top: -64,
    alignItems: 'center',
    zIndex: 10,
  },
  playerAvatarBubble: {
    backgroundColor: '#00E676',
    borderColor: '#FFFFFF',
    borderWidth: 2,
    borderBottomWidth: 3,
    borderBottomColor: '#00A344',
    borderRadius: 10,
    paddingVertical: 2,
    paddingHorizontal: 6,
    marginBottom: 2,
    shadowColor: '#00A344',
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  playerAvatarBubbleText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  playerAvatarFrame: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FF80AB',
    borderColor: '#FFFFFF',
    borderWidth: 2,
    borderBottomWidth: 3,
    borderBottomColor: '#C2185B',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  playerAvatarEmoji: { fontSize: 18 },
  playerAvatarArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#C2185B',
    marginTop: -2,
  },

  // Cylindrical 3D Buttons & Interactive Hotspots
  pedestalButton: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  puckActiveGreen: {
    backgroundColor: '#00E676',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderBottomWidth: 5.5,
    borderBottomColor: '#007E33',
    shadowColor: '#00E676',
    shadowOpacity: 0.55,
    shadowRadius: 10,
    elevation: 6,
  },
  puckCompletedBlue: {
    backgroundColor: '#00B0FF',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderBottomWidth: 5.5,
    borderBottomColor: '#0277BD',
    shadowColor: '#00B0FF',
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 5,
  },
  puckOceanRock: {
    backgroundColor: '#E0F2FE',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderBottomWidth: 5.5,
    borderBottomColor: '#0284C7',
    shadowColor: '#0284C7',
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 5,
  },
  puckMilestoneRed: {
    backgroundColor: '#FF1744',
    borderWidth: 3.5,
    borderColor: '#FFE082',
    borderBottomWidth: 6,
    borderBottomColor: '#B71C1C',
    shadowColor: '#FF1744',
    shadowOpacity: 0.55,
    shadowRadius: 10,
    elevation: 6,
  },
  puckSummitGold: {
    backgroundColor: '#FFD600',
    borderWidth: 3.5,
    borderColor: '#FFFDE7',
    borderBottomWidth: 6,
    borderBottomColor: '#FF6F00',
    shadowColor: '#FFD600',
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 7,
  },
  puckLockedSilver: {
    backgroundColor: '#F0F9FF',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderBottomWidth: 5,
    borderBottomColor: '#78909C',
    shadowColor: '#37474F',
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  lockedNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pedestalNumberTextOcean: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0284C7',
    textShadowColor: 'rgba(255, 255, 255, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  pedestalNumberTextLocked: {
    fontSize: 19,
    fontWeight: '900',
    color: '#0369A1',
    textShadowColor: 'rgba(255, 255, 255, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  pedestalLockSmallEmoji: {
    fontSize: 11,
    marginTop: 1,
  },
  levelLabelPillOcean: {
    backgroundColor: '#E0F2FE',
    borderColor: '#38BDF8',
  },
  levelLabelTextOcean: {
    color: '#0284C7',
  },
  pedestalButtonActiveGlow: {
    backgroundColor: 'rgba(0, 230, 118, 0.12)',
    borderWidth: 2.5,
    borderColor: 'rgba(255, 235, 59, 0.85)',
    shadowColor: '#FFEB3B',
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 4,
  },
  pedestalButtonPressed: {
    transform: [{ scale: 0.90 }],
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  pedestalActiveCenterDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  pedestalGlossBevel: {
    position: 'absolute',
    top: 4,
    left: 12,
    right: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },

  // Button Center Elements
  pedestalCenterActive: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pedestalNumberText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 2,
  },
  pedestalActiveSubIcon: {
    fontSize: 14,
    marginTop: -2,
  },
  pedestalCenterLocked: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pedestalThemeIcon: {
    fontSize: 20,
    opacity: 0.85,
  },
  lockBadgeWrap: {
    position: 'absolute',
    bottom: -6,
    right: -10,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 2,
    borderWidth: 1,
    borderColor: '#B0BEC5',
  },
  pedestalLockEmoji: { fontSize: 11 },
  pedestalCenterMilestone: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Star Rating Hanging Beneath Node
  starHangerPill: {
    position: 'absolute',
    bottom: -14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0288D1',
    borderColor: '#E1F5FE',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 1,
    gap: 1,
    zIndex: 5,
  },
  starHangerEmoji: { fontSize: 11 },
  starLit: { opacity: 1 },
  starDim: { opacity: 0.35 },

  levelLabelPill: {
    position: 'absolute',
    bottom: -12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: '#BAE6FD',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
    zIndex: 4,
  },
  levelLabelPillActive: {
    backgroundColor: '#00C853',
    borderColor: '#B9F6CA',
  },
  levelLabelPillMilestone: {
    backgroundColor: '#D50000',
    borderColor: '#FF8A80',
  },
  levelLabelPillSummit: {
    backgroundColor: '#FF6F00',
    borderColor: '#FFE082',
  },
  levelLabelText: {
    color: '#0284C7',
    fontSize: 8.5,
    fontWeight: '900',
  },
  levelLabelTextLight: {
    color: '#FFFFFF',
  },

  // Topic Subtitle Badge
  topicSubtitleBadge: {
    position: 'absolute',
    bottom: -28,
    backgroundColor: 'rgba(0, 36, 48, 0.78)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    zIndex: 3,
  },
  topicSubtitleText: {
    color: '#E0F7FA',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.2,
  },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 3,
    borderColor: '#FDE68A',
    borderBottomWidth: 7,
    borderBottomColor: '#F59E0B',
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#B45309',
    letterSpacing: 0.5,
    textAlign: 'center',
    marginBottom: 6,
  },
  modalMessage: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  modalRewardRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 20,
  },
  modalRewardItem: {
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FDE68A',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalRewardVal: {
    fontSize: 13,
    fontWeight: '900',
    color: '#B45309',
    marginTop: 2,
  },
  luckySpinWheelGraphic: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#FFF8E1',
    borderColor: '#FFC107',
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  modalClaimBtn: {
    width: '100%',
    backgroundColor: '#FF6D00',
    borderColor: '#FFD180',
    borderWidth: 2,
    borderBottomWidth: 4.5,
    borderBottomColor: '#DD2C00',
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
    shadowColor: '#DD2C00',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  modalClaimBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});