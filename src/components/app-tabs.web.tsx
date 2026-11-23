/**
 * FunLearn Kids — Animated Child-Friendly Bottom Tabs.
 *
 * Features:
 * - Floating Candy Dock capsule centered above the Android soft navigation bar & iOS home bar.
 * - Smooth scroll hiding: automatically glides down and disappears while scrolling,
 *   reappearing with a playful spring bounce when scrolling ceases.
 * - Clean two-tab presentation: only Adventure and Learning Hub.
 * - Smooth Sliding Pill Indicator that glides and springs between Adventure & Learning Hub.
 * - Playful bouncing icon animations and sparkle badges for the active tab.
 * - Warm, colorful themes: Sunny Orange for Adventure, Magic Violet for Learning Hub.
 * - Audio & haptic feedback on every tab press.
 * - Elevated safely above device system navigation bars using useSafeAreaInsets.
 */

import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { usePathname } from 'expo-router';
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
  type TabListProps,
} from 'expo-router/ui';

import { playSound, stopSpeaking, triggerVibration } from '@/utils/audio';
import { subscribeScrollState } from '@/utils/scrollState';
import { isIntroActive, subscribeIntroState } from '@/utils/introState';
import { isLevelModalActive, subscribeLevelModalState } from '@/utils/levelState';
import { useAppTheme } from '@/utils/themeState';

const TAB_WIDTH = 148;
const TAB_HEIGHT = 44;
const TRACK_PADDING = 4;

export default function AppTabs({ hideTabs = false }: { hideTabs?: boolean }) {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      {!hideTabs && (
        <TabList asChild>
          <CustomTabList>
            <TabTrigger name="home" href="/" asChild>
              <TabButton
                tabKey="home"
                icon="🏝️"
                sparkle="⭐"
                activeColor="#FF8F00"
                label="Adventure"
              />
            </TabTrigger>

            <TabTrigger name="explore" href="/explore" asChild>
              <TabButton
                tabKey="explore"
                icon="🎒"
                sparkle="✨"
                activeColor="#7C3AED"
                label="Learning Hub"
              />
            </TabTrigger>
          </CustomTabList>
        </TabList>
      )}
    </Tabs>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Tab Button                                   */
/* -------------------------------------------------------------------------- */

type TabButtonProps = TabTriggerSlotProps & {
  tabKey: 'home' | 'explore';
  icon: string;
  sparkle: string;
  activeColor: string;
  label: string;
};

export function TabButton({
  tabKey,
  icon,
  sparkle,
  label,
  isFocused,
  onPress,
  ...rest
}: TabButtonProps) {
  const pathname = usePathname();
  const routeActive =
    tabKey === 'home'
      ? pathname === '/' || pathname === ''
      : pathname === '/explore' || pathname.startsWith('/explore');
  const active = isFocused ?? routeActive;
  const { isDark } = useAppTheme();

  // Icon bounce & scale animation when becoming active
  const iconScale = useSharedValue(active ? 1.18 : 1.0);
  const iconTranslateY = useSharedValue(active ? -2 : 0);

  useEffect(() => {
    if (active) {
      iconScale.value = withSequence(
        withTiming(1.3, { duration: 140 }),
        withSpring(1.18, { damping: 10, stiffness: 180 }),
      );
      iconTranslateY.value = withSpring(-2, { damping: 12, stiffness: 200 });
    } else {
      iconScale.value = withTiming(1.0, { duration: 180 });
      iconTranslateY.value = withTiming(0, { duration: 180 });
    }
  }, [active, iconScale, iconTranslateY]);

  const animatedIconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: iconScale.value },
      { translateY: iconTranslateY.value },
    ],
  }));

  const handlePress = (e: any) => {
    void stopSpeaking();
    void playSound('pop');
    triggerVibration('light');
    onPress?.(e);
  };

  return (
    <Pressable
      {...(rest as any)}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.tabButton,
        pressed && styles.tabButtonPressed,
      ]}
      accessibilityRole="tab"
      accessibilityState={{ selected: !!active }}
      accessibilityLabel={`${label} Tab`}
    >
      <View style={styles.tabContentRow}>
        {/* Animated Icon with playful bounce */}
        <Animated.View style={[styles.tabIconWrap, animatedIconStyle]}>
          <Text style={styles.tabIconText}>{icon}</Text>
        </Animated.View>

        {/* Tab Label */}
        <Text
          style={[
            styles.tabLabelText,
            active ? styles.tabLabelActive : isDark ? styles.tabLabelInactiveDark : styles.tabLabelInactive,
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>

        {/* Cheerful Sparkle Badge on active tab */}
        {active && (
          <View style={styles.sparkleBadge}>
            <Text style={styles.sparkleBadgeText}>{sparkle}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Custom Tab List Bar                             */
/* -------------------------------------------------------------------------- */

export function CustomTabList(props: TabListProps) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const isExplore = pathname === '/explore' || pathname.startsWith('/explore');
  const targetIndex = isExplore ? 1 : 0;
  const { isDark } = useAppTheme();

  // Intro & Level Modal active states (hide tabs completely while intro or game level is active)
  const [introActive, setIntroActive] = useState(isIntroActive);
  const [levelModalActive, setLevelModalActive] = useState(isLevelModalActive);

  useEffect(() => {
    const unsubIntro = subscribeIntroState((active) => {
      setIntroActive(active);
    });
    const unsubLevel = subscribeLevelModalState((active) => {
      setLevelModalActive(active);
    });
    return () => {
      unsubIntro();
      unsubLevel();
    };
  }, []);

  // Smooth sliding shared value (0 = Adventure, 1 = Learning Hub)
  const sliderProgress = useSharedValue(targetIndex);

  // Scroll hide/show animation values (works on Android, iOS, and Web)
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);
  const [isScrolling, setIsScrolling] = useState(false);
  const containerRef = useRef<any>(null);

  useEffect(() => {
    return subscribeScrollState((scrolling) => {
      setIsScrolling(scrolling);
      if (scrolling) {
        // Smoothly glide down and disappear
        translateY.value = withTiming(140, {
          duration: 190,
          easing: Easing.out(Easing.ease),
        });
        opacity.value = withTiming(0, { duration: 150 });
      } else {
        // Smoothly spring back into view with friendly bounce
        translateY.value = withSpring(0, {
          damping: 14,
          stiffness: 160,
          mass: 0.75,
        });
        opacity.value = withTiming(1, { duration: 220 });
      }

      // Direct Web DOM styles for instantaneous response
      if (Platform.OS === 'web' && containerRef.current) {
        const domEl = containerRef.current as unknown as HTMLElement;
        if (domEl && domEl.style) {
          domEl.style.transform = scrolling ? 'translateY(140px)' : 'translateY(0px)';
          domEl.style.opacity = scrolling ? '0' : '1';
          domEl.style.pointerEvents = scrolling ? 'none' : 'auto';
        }
      }
    });
  }, [translateY, opacity]);

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  useEffect(() => {
    sliderProgress.value = withSpring(targetIndex, {
      damping: 15,
      stiffness: 170,
      mass: 0.75,
    });
  }, [targetIndex, sliderProgress]);

  // Animated sliding indicator pill style
  const animatedPillStyle = useAnimatedStyle(() => {
    const translateX = sliderProgress.value * TAB_WIDTH;
    const backgroundColor = interpolateColor(
      sliderProgress.value,
      [0, 1],
      ['#FF8F00', '#7C3AED'],
    );
    const borderColor = interpolateColor(
      sliderProgress.value,
      [0, 1],
      ['#FFA000', '#8B5CF6'],
    );

    return {
      transform: [{ translateX }],
      backgroundColor,
      borderColor,
    };
  });

  // Elevated bottom position: completely clears Android virtual navigation keys (recents/home/back)
  // as well as iOS home indicator
  const bottomOffset = Math.max(insets.bottom, 22) + 12;

  if (introActive || levelModalActive) {
    return null;
  }

  return (
    <View
      {...props}
      style={[styles.tabListContainer, { bottom: bottomOffset }]}
      pointerEvents="box-none"
    >
      <Animated.View
        ref={containerRef}
        style={[
          styles.dockCapsule,
          isDark && styles.dockCapsuleDark,
          animatedContainerStyle,
          isScrolling && styles.dockCapsuleHidden,
        ]}
        pointerEvents={isScrolling ? 'none' : 'auto'}
      >
        <View style={[styles.navTrack, isDark && styles.navTrackDark]}>
          {/* Smooth Sliding Highlight Pill */}
          <Animated.View
            style={[styles.slidingPill, animatedPillStyle]}
            pointerEvents="none"
          />

          {/* Only Adventure and Learning Hub Tabs */}
          {props.children}
        </View>
      </Animated.View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  dockCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: 36,
    borderWidth: 2.5,
    borderColor: '#FFD54F',
    padding: 4,
    shadowColor: '#4A2A00',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    ...(Platform.OS === 'web'
      ? ({
          transition: 'transform 0.26s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.18s ease-out',
        } as any)
      : {}),
  },
  dockCapsuleHidden: {
    transform: [{ translateY: 140 }],
    opacity: 0,
    pointerEvents: 'none',
  },
  navTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4ECE0',
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: '#E8DBC5',
    padding: TRACK_PADDING,
    position: 'relative',
    height: TAB_HEIGHT + TRACK_PADDING * 2,
    width: TAB_WIDTH * 2 + TRACK_PADDING * 2,
  },
  slidingPill: {
    position: 'absolute',
    top: TRACK_PADDING,
    left: TRACK_PADDING,
    width: TAB_WIDTH,
    height: TAB_HEIGHT,
    borderRadius: 24,
    borderWidth: 2,
    shadowColor: '#331F00',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    zIndex: 1,
  },
  tabButton: {
    width: TAB_WIDTH,
    height: TAB_HEIGHT,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  tabButtonPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  tabContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    position: 'relative',
    paddingHorizontal: 8,
  },
  tabIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconText: {
    fontSize: 18,
  },
  tabLabelText: {
    fontSize: 13.5,
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    color: '#FFFFFF',
    fontWeight: '900',
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 3,
  },
  tabLabelInactive: {
    color: '#7C6752',
    fontWeight: '800',
  },
  sparkleBadge: {
    position: 'absolute',
    top: -8,
    right: -4,
  },
  sparkleBadgeText: {
    fontSize: 11,
  },
  dockCapsuleDark: {
    backgroundColor: 'rgba(22, 17, 44, 0.96)',
    borderColor: '#7C4DFF',
    shadowColor: '#000000',
  },
  navTrackDark: {
    backgroundColor: '#120D26',
    borderColor: '#2F2454',
  },
  tabLabelInactiveDark: {
    color: '#9C90B8',
    fontWeight: '800',
  },
});
