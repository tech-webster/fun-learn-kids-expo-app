/**
 * FunLearn Kids — friendly top bar for the child screens.
 *
 * Contains:
 * - The child's star counter in a cheerful, bouncing badge.
 * - Independent music and sound-effect toggles (mute / unmute).
 * - A "Grown-ups" button protected by an easy math challenge gate, which keeps
 *   curious toddlers out of the settings screen.
 * - Safe-area padding for the iOS notch / Dynamic Island and the Android
 *   status bar, driven by `react-native-safe-area-context`.
 *
 * Interaction safety rules for ages 3-6:
 * - Every touch target is at least 48x48dp.
 * - All taps give a visible pressed state (opacity) so the child sees feedback.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrightnessOverlay } from '@/components/BrightnessOverlay';
import { Spacing } from '@/constants/theme';
import { playSound, unlockAudioContext } from '@/utils/audio';
import { BRIGHTNESS_STEPS, useAppBrightness } from '@/utils/brightnessState';
import { useAppTheme } from '@/utils/themeState';

export type CategoryTabItem = {
  id: string;
  label: string;
  icon: string;
  color: string;
  lightBg: string;
  borderColor: string;
  shadowColor: string;
};

export type HeaderProps = {
  /** Screen title (optional). */
  title?: string;
  /** The child's total star count (optional). */
  starCount?: number;
  /** Whether background music is on (optional). */
  musicEnabled?: boolean;
  /** Whether sound effects are on (optional). */
  soundEnabled?: boolean;
  /** Whether tactile vibration / haptics are on (optional). */
  vibrationEnabled?: boolean;
  /** Current theme mode (optional). */
  theme?: 'light' | 'dark' | 'system';
  /** Screen brightness preference from 0.25 to 1.0 (optional). */
  brightness?: number;
  /** Called when switching theme mode (optional). */
  onToggleTheme?: (theme: 'light' | 'dark') => void;
  /** Called when screen brightness changes (optional). */
  onChangeBrightness?: (brightness: number) => void;
  /** Called with the next music state after the music toggle is tapped (optional). */
  onToggleMusic?: (musicEnabled: boolean) => void;
  /** Called with the next sound state after the sound toggle is tapped (optional). */
  onToggleSound?: (soundEnabled: boolean) => void;
  /** Called with the next vibration state after the vibration toggle is tapped (optional). */
  onToggleVibration?: (vibrationEnabled: boolean) => void;
  /** Called after the parent gate is solved and settings should open. */
  onParentGate?: () => void;
  /** Called when the game logo on the left is tapped. */
  onPressLogo?: () => void;
  /** Category navigation tabs displayed in the header row 2 */
  categories?: CategoryTabItem[];
  selectedCategory?: string;
  onSelectCategory?: (id: string) => void;
};

/* -------------------------------------------------------------------------- */
/*                                  Component                                 */
/* -------------------------------------------------------------------------- */

export default function Header({
  musicEnabled = true,
  soundEnabled = true,
  vibrationEnabled = true,
  theme = 'light',
  brightness,
  onToggleTheme,
  onChangeBrightness,
  onToggleMusic,
  onToggleSound,
  onToggleVibration,
  onParentGate,
  onPressLogo,
  categories,
  selectedCategory,
  onSelectCategory,
}: HeaderProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const isSmallScreen = windowWidth < 360;
  const isDesktop = windowWidth >= 768;
  const [settingsCardVisible, setSettingsCardVisible] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const isDark = theme === 'dark';
  const { brightness: globalBrightness, setAppBrightness } = useAppBrightness();
  const activeBrightness = brightness ?? globalBrightness;
  const brightnessPercent = Math.round(activeBrightness * 100);
  const brightnessLabel =
    brightnessPercent >= 90
      ? 'Max'
      : brightnessPercent >= 70
        ? 'High'
        : brightnessPercent >= 45
          ? 'Soft'
          : 'Night';

  const applyBrightness = (next: number) => {
    void playSound('tap');
    if (onChangeBrightness) {
      onChangeBrightness(next);
    } else {
      void setAppBrightness(next);
    }
  };

  const handleCycleBrightness = () => {
    const descending = [1, 0.75, 0.5, 0.25];
    const currentIdx = descending.findIndex((s) => Math.abs(s - activeBrightness) < 0.08);
    const next = descending[(currentIdx + 1) % descending.length];
    applyBrightness(next);
  };

  const handleStepBrightness = (direction: -1 | 1) => {
    const steps: number[] = [...BRIGHTNESS_STEPS];
    let nearestIdx = 0;
    let minDiff = Infinity;
    steps.forEach((step, idx) => {
      const diff = Math.abs(step - activeBrightness);
      if (diff < minDiff) {
        minDiff = diff;
        nearestIdx = idx;
      }
    });
    const nextIdx = Math.min(steps.length - 1, Math.max(0, nearestIdx + direction));
    applyBrightness(steps[nextIdx]);
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 8),
          paddingHorizontal: isSmallScreen ? 10 : 16,
        },
      ]}
    >
      {/* Row 1: Logo (Left) and Settings (Right) */}
      <View style={styles.row}>
        {/* Left Side: Attractive, Colorful Game Logo */}
        <Pressable
          onPress={() => {
            if (onPressLogo) {
              onPressLogo();
            } else {
              void playSound('pop');
            }
          }}
          style={({ pressed }) => [
            styles.logoButton,
            isSmallScreen && styles.logoButtonSmall,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="FunLearn Kids Game Logo"
          hitSlop={8}
        >
          {/* Cute 3D Candy Emblem with Sparkle Badge */}
          <View style={[styles.logoBadge, isSmallScreen && styles.logoBadgeSmall]}>
            <Image
              source={require('@/assets/images/icon.png')}
              style={[styles.logoImage, isSmallScreen && styles.logoImageSmall]}
              resizeMode="cover"
            />
            <View style={styles.sparkleBadge}>
              <Text style={styles.sparkleIcon}>✨</Text>
            </View>
          </View>

          {/* Cheerful Candy Branding */}
          <View style={styles.logoTextCol}>
            <View style={styles.logoTitleRow}>
              <Text style={[styles.logoFun, isSmallScreen && styles.logoTextSmall]}>Fun</Text>
              <Text style={[styles.logoLearn, isSmallScreen && styles.logoTextSmall]}>Learn</Text>
              <Text style={[styles.logoStar, isSmallScreen && { fontSize: 13 }]}>⭐</Text>
            </View>
            <View style={styles.logoSubBadge}>
              <Text style={[styles.logoSubText, isSmallScreen && { fontSize: 7.5 }]}>
                ✨ KIDS ADVENTURE ✨
              </Text>
            </View>
          </View>
        </Pressable>

        {/* Right Side: Candy Gem Settings Button with Gear Icon */}
        <Pressable
          onPress={() => {
            void playSound('tap');
            setSettingsCardVisible(true);
          }}
          style={({ pressed }) => [
            styles.settingsButton,
            isSmallScreen && styles.settingsButtonSmall,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          hitSlop={8}
        >
          <View style={[styles.gearIconWrap, isSmallScreen && styles.gearIconWrapSmall]}>
            <Text style={[styles.settingsIcon, isSmallScreen && { fontSize: 13 }]}>⚙️</Text>
          </View>
          <Text style={[styles.settingsText, isSmallScreen && { fontSize: 12 }]}>Settings</Text>
        </Pressable>
      </View>

      {/* Row 2: Category Navigation Tabs (All 10 Levels, Alphabet A-Z, Words & Fun, etc.) */}
      {categories && categories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.navTabsScroll,
            isDesktop && styles.navTabsScrollDesktop,
          ]}
          style={styles.navTabsContainer}
          bounces
        >
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => {
                  onSelectCategory?.(cat.id);
                }}
                style={({ pressed }) => [
                  styles.navTabPill,
                  {
                    backgroundColor: isActive
                      ? cat.color
                      : isDark
                        ? '#221B3E'
                        : cat.lightBg,
                    borderColor: isActive
                      ? '#FFFFFF'
                      : isDark
                        ? '#3C3063'
                        : cat.borderColor,
                    borderBottomColor: isActive
                      ? cat.shadowColor
                      : isDark
                        ? '#16122C'
                        : cat.borderColor,
                  },
                  pressed && styles.pressed,
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
              >
                <View
                  style={[
                    styles.navTabIconWrap,
                    {
                      backgroundColor: isActive
                        ? 'rgba(255,255,255,0.28)'
                        : isDark
                          ? '#2D2354'
                          : '#FFFFFF',
                    },
                  ]}
                >
                  <Text style={styles.navTabIcon}>{cat.icon}</Text>
                </View>
                <Text
                  style={[
                    styles.navTabLabel,
                    {
                      color: isActive
                        ? '#FFFFFF'
                        : isDark
                          ? '#DDD7F5'
                          : cat.shadowColor,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* Centered Card-Style Settings Popup */}
      <Modal
        visible={settingsCardVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          void playSound('tap');
          setSettingsCardVisible(false);
        }}
      >
        <View style={styles.popupOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              void playSound('tap');
              setSettingsCardVisible(false);
            }}
            accessibilityRole="none"
          />
          <View
            style={[styles.popupCard, isDark && styles.popupCardDark]}
            accessibilityViewIsModal
          >
            {/* Card Header with Title and Close (X) button */}
            <View style={[styles.popupHeader, isDark && styles.popupHeaderDark]}>
              <Text style={[styles.popupTitle, isDark && styles.textDark]}>⚙️ Settings</Text>
              <Pressable
                onPress={() => {
                  void playSound('tap');
                  setSettingsCardVisible(false);
                }}
                style={({ pressed }) => [styles.popupCloseBtn, isDark && styles.popupCloseBtnDark, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Close Settings"
                hitSlop={8}
              >
                <Text style={[styles.popupCloseBtnText, isDark && styles.popupCloseBtnTextDark]}>✕</Text>
              </Pressable>
            </View>

            {/* Options list: Sound, Music/BGM, Vibration, Theme Mode, More Settings */}
            <View style={styles.popupOptionsList}>
              {/* Option 1: Sound Toggle */}
              <Pressable
                style={[styles.optionRow, isDark && styles.optionRowDark]}
                onPress={() => {
                  unlockAudioContext();
                  const next = !soundEnabled;
                  onToggleSound?.(next);
                }}
                accessibilityRole="switch"
                accessibilityLabel="Sound Toggle"
                accessibilityState={{ checked: soundEnabled }}
              >
                <View style={styles.optionLeft}>
                  <View style={[styles.optionIconContainer, { backgroundColor: isDark ? '#1E3A5F' : '#E3F2FD' }]}>
                    <Text style={styles.optionIconText}>{soundEnabled ? '🔊' : '🔇'}</Text>
                  </View>
                  <Text style={[styles.optionLabel, isDark && styles.textDark]}>Sound</Text>
                </View>

                <View style={styles.optionRight} pointerEvents="none">
                  <Text
                    style={[
                      styles.toggleStatusBadge,
                      soundEnabled ? styles.toggleStatusOn : styles.toggleStatusOff,
                    ]}
                  >
                    {soundEnabled ? 'ON' : 'OFF'}
                  </Text>
                  <Switch
                    value={soundEnabled}
                    trackColor={{ false: '#D1D5DB', true: '#4CAF50' }}
                    thumbColor="#FFFFFF"
                    ios_backgroundColor="#D1D5DB"
                  />
                </View>
              </Pressable>

              {/* Option 2: Music/BGM Toggle */}
              <Pressable
                style={[styles.optionRow, isDark && styles.optionRowDark]}
                onPress={() => {
                  unlockAudioContext();
                  const next = !musicEnabled;
                  onToggleMusic?.(next);
                }}
                accessibilityRole="switch"
                accessibilityLabel="Music/BGM Toggle"
                accessibilityState={{ checked: musicEnabled }}
              >
                <View style={styles.optionLeft}>
                  <View style={[styles.optionIconContainer, { backgroundColor: isDark ? '#3D2266' : '#F3E5F5' }]}>
                    <Text style={styles.optionIconText}>🎵</Text>
                  </View>
                  <Text style={[styles.optionLabel, isDark && styles.textDark]}>Music/BGM</Text>
                </View>

                <View style={styles.optionRight} pointerEvents="none">
                  <Text
                    style={[
                      styles.toggleStatusBadge,
                      musicEnabled ? styles.toggleStatusOn : styles.toggleStatusOff,
                    ]}
                  >
                    {musicEnabled ? 'ON' : 'OFF'}
                  </Text>
                  <Switch
                    value={musicEnabled}
                    trackColor={{ false: '#D1D5DB', true: '#8F5CF7' }}
                    thumbColor="#FFFFFF"
                    ios_backgroundColor="#D1D5DB"
                  />
                </View>
              </Pressable>

              {/* Option 3: Vibration Toggle */}
              <Pressable
                style={[styles.optionRow, isDark && styles.optionRowDark]}
                onPress={() => {
                  const next = !vibrationEnabled;
                  onToggleVibration?.(next);
                }}
                accessibilityRole="switch"
                accessibilityLabel="Vibration Toggle"
                accessibilityState={{ checked: vibrationEnabled }}
              >
                <View style={styles.optionLeft}>
                  <View style={[styles.optionIconContainer, { backgroundColor: isDark ? '#1C432A' : '#E8F5E9' }]}>
                    <Text style={styles.optionIconText}>📳</Text>
                  </View>
                  <Text style={[styles.optionLabel, isDark && styles.textDark]}>Vibration</Text>
                </View>

                <View style={styles.optionRight} pointerEvents="none">
                  <Text
                    style={[
                      styles.toggleStatusBadge,
                      vibrationEnabled ? styles.toggleStatusOn : styles.toggleStatusOff,
                    ]}
                  >
                    {vibrationEnabled ? 'ON' : 'OFF'}
                  </Text>
                  <Switch
                    value={vibrationEnabled}
                    trackColor={{ false: '#D1D5DB', true: '#43A047' }}
                    thumbColor="#FFFFFF"
                    ios_backgroundColor="#D1D5DB"
                  />
                </View>
              </Pressable>

              {/* Option 4: Theme Mode (Default vs Dark Mode) */}
              <View
                style={[styles.optionRow, isDark && styles.optionRowDark]}
                accessibilityRole="radiogroup"
                accessibilityLabel="Theme Mode"
              >
                <View style={styles.optionLeft}>
                  <View
                    style={[
                      styles.optionIconContainer,
                      { backgroundColor: isDark ? '#3D316B' : '#FFF9C4' },
                    ]}
                  >
                    <Text style={styles.optionIconText}>{isDark ? '🌙' : '☀️'}</Text>
                  </View>
                  <View style={styles.optionTextCol}>
                    <Text style={[styles.optionLabel, isDark && styles.textDark]}>Theme</Text>
                    <Text style={[styles.optionSubLabel, isDark && styles.textSubDark]}>
                      {isDark ? 'Dark Mode 🌙' : 'Default Mode ☀️'}
                    </Text>
                  </View>
                </View>

                <View style={[styles.themePillSelector, isDark && styles.themePillSelectorDark]}>
                  {/* Default Mode Choice */}
                  <Pressable
                    onPress={() => {
                      if (isDark) {
                        void playSound('tap');
                        onToggleTheme?.('light');
                      }
                    }}
                    style={({ pressed }) => [
                      styles.themeChoiceBtn,
                      !isDark && styles.themeChoiceBtnActiveDefault,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: !isDark }}
                    accessibilityLabel="Default Mode"
                  >
                    <Text style={styles.themeChoiceIcon}>☀️</Text>
                    <Text
                      style={[
                        styles.themeChoiceText,
                        !isDark && styles.themeChoiceTextActiveDefault,
                      ]}
                    >
                      Default
                    </Text>
                  </Pressable>

                  {/* Dark Mode Choice */}
                  <Pressable
                    onPress={() => {
                      if (!isDark) {
                        void playSound('tap');
                        onToggleTheme?.('dark');
                      }
                    }}
                    style={({ pressed }) => [
                      styles.themeChoiceBtn,
                      isDark && styles.themeChoiceBtnActiveDark,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isDark }}
                    accessibilityLabel="Dark Mode"
                  >
                    <Text style={styles.themeChoiceIcon}>🌙</Text>
                    <Text
                      style={[
                        styles.themeChoiceText,
                        isDark && styles.themeChoiceTextActiveDark,
                      ]}
                    >
                      Dark
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* Option 5: Screen Brightness Button */}
              <View
                style={[styles.optionRow, isDark && styles.optionRowDark]}
                accessibilityLabel="Brightness"
              >
                <View style={styles.optionLeft}>
                  <View
                    style={[
                      styles.optionIconContainer,
                      { backgroundColor: isDark ? '#3B3014' : '#FFFDE7' },
                    ]}
                  >
                    <Text style={styles.optionIconText}>🔆</Text>
                  </View>
                  <View style={styles.optionTextCol}>
                    <Text style={[styles.optionLabel, isDark && styles.textDark]}>Brightness</Text>
                    <Text style={[styles.optionSubLabel, isDark && styles.textSubDark]}>
                      {brightnessPercent}% • {brightnessLabel}
                    </Text>
                  </View>
                </View>

                <View style={[styles.themePillSelector, isDark && styles.themePillSelectorDark]}>
                  <Pressable
                    onPress={() => handleStepBrightness(-1)}
                    disabled={activeBrightness <= 0.26}
                    style={({ pressed }) => [
                      styles.brightnessStepBtn,
                      isDark && styles.brightnessStepBtnDark,
                      activeBrightness <= 0.26 && styles.brightnessStepBtnDisabled,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Decrease brightness"
                    hitSlop={6}
                  >
                    <Text style={[styles.brightnessStepText, isDark && styles.textDark]}>−</Text>
                  </Pressable>

                  <Pressable
                    onPress={handleCycleBrightness}
                    style={({ pressed }) => [
                      styles.brightnessValueBtn,
                      isDark && styles.brightnessValueBtnDark,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Brightness ${brightnessPercent} percent, tap to cycle`}
                  >
                    <Text style={styles.brightnessValueIcon}>☀️</Text>
                    <Text style={styles.brightnessValueText}>{brightnessPercent}%</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleStepBrightness(1)}
                    disabled={activeBrightness >= 0.99}
                    style={({ pressed }) => [
                      styles.brightnessStepBtn,
                      isDark && styles.brightnessStepBtnDark,
                      activeBrightness >= 0.99 && styles.brightnessStepBtnDisabled,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Increase brightness"
                    hitSlop={6}
                  >
                    <Text style={[styles.brightnessStepText, isDark && styles.textDark]}>+</Text>
                  </Pressable>
                </View>
              </View>

              {/* Option 6: More Settings (Below Sound, Music, Vibration, Theme, Brightness) */}
              <Pressable
                style={({ pressed }) => [
                  styles.moreSettingsRow,
                  isDark && styles.moreSettingsRowDark,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  void playSound('tap');
                  setSettingsCardVisible(false);
                  setGateOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="More Settings"
              >
                <View style={styles.optionLeft}>
                  <View style={[styles.optionIconContainer, { backgroundColor: isDark ? '#4A341E' : '#FFF3E0' }]}>
                    <Text style={styles.optionIconText}>🛠️</Text>
                  </View>
                  <Text style={[styles.optionLabel, isDark && styles.textDark]}>More Settings</Text>
                </View>

                <View style={[styles.moreSettingsArrow, isDark && styles.moreSettingsArrowDark]}>
                  <Text style={[styles.moreSettingsArrowText, isDark && styles.moreSettingsArrowTextDark]}>›</Text>
                </View>
              </Pressable>
            </View>
          </View>
          <BrightnessOverlay />
        </View>
      </Modal>

      {/* Parental Gate Modal for More Settings */}
      <ParentGateModal
        visible={gateOpen}
        onClose={() => setGateOpen(false)}
        onUnlock={() => {
          setGateOpen(false);
          onParentGate?.();
        }}
      />
    </View>
  );
}



/* -------------------------------------------------------------------------- */
/*                              Parent gate modal                             */
/* -------------------------------------------------------------------------- */

interface Challenge {
  a: number;
  b: number;
}

function makeChallenge(): Challenge {
  return {
    a: 1 + Math.floor(Math.random() * 9),
    b: 1 + Math.floor(Math.random() * 9),
  };
}

/**
 * Math-challenge gate shown before settings open. Questions are simple sums
 * (e.g. "3 + 4 = ?") which an adult answers with the on-screen keypad — far
 * too hard for a three-year-old to guess by mashing, but quick for a parent.
 */
export function ParentGateModal({
  visible,
  onClose,
  onUnlock,
}: {
  visible: boolean;
  onClose: () => void;
  onUnlock: () => void;
}) {
  const insets = useSafeAreaInsets();
  // Use a stable initial value to avoid SSR/client hydration mismatch.
  // Math.random() in a useState initializer produces different values on
  // server vs client, causing React to warn about hydration errors.
  const [challenge, setChallenge] = useState<Challenge>({ a: 1, b: 1 });
  const [entry, setEntry] = useState('');
  const [fails, setFails] = useState(0);
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Generate a real random challenge after mount (client-only)
  useEffect(() => {
    setChallenge(makeChallenge());
  }, []);

  const answerDigits = String(challenge.a + challenge.b);
  const clearTimer = useCallback(() => {
    if (pendingTimer.current) {
      clearTimeout(pendingTimer.current);
      pendingTimer.current = null;
    }
  }, []);

  // Reset everything as part of the user's close/unlock actions (event
  // handlers, not effects) so reopening the gate always starts fresh.
  const dismiss = useCallback(() => {
    clearTimer();
    setEntry('');
    setFails(0);
    setStatus('idle');
    setChallenge(makeChallenge());
    onClose();
  }, [clearTimer, onClose]);

  useEffect(() => clearTimer, [clearTimer]);

  const shake = useSharedValue(0);
  const checkScale = useSharedValue(1);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }, { scale: checkScale.value }],
  }));

  const succeed = useCallback(() => {
    setStatus('success');
    pendingTimer.current = setTimeout(() => {
      pendingTimer.current = null;
      setStatus('idle');
      setEntry('');
      setFails(0);
      setChallenge(makeChallenge());
      onUnlock();
    }, 420);
  }, [onUnlock]);

  const fail = useCallback(() => {
    setStatus('error');
    shakeEntry(shake);
    setEntry('');
    const next = fails + 1;
    setFails(next);
    pendingTimer.current = setTimeout(() => {
      pendingTimer.current = null;
      setStatus('idle');
      if (next >= 2) {
        setFails(0);
        setChallenge(makeChallenge());
      }
    }, 550);
  }, [fails, shake]);

  const pressDigit = (digit: string) => {
    if (status === 'success') {
      return;
    }
    const next = (entry + digit).slice(0, answerDigits.length);
    setEntry(next);
    if (next.length === answerDigits.length) {
      if (next === answerDigits) {
        playCheckTone(checkScale);
        succeed();
      } else {
        fail();
      }
    }
  };

  const keypadRows: string[][] = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['↺', '0', '⌫'],
  ];

  const { isDark } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={dismiss}
    >
      <View style={styles.gateOverlay}>
        <View
          style={[
            styles.gateSheet,
            isDark && styles.gateSheetDark,
            {
              marginTop: insets.top + Spacing.four,
              marginBottom: insets.bottom + Spacing.four,
            },
          ]}
          accessibilityViewIsModal
        >
          <Pressable
            onPress={() => dismiss()}
            style={({ pressed }) => [styles.closeButton, isDark && styles.closeButtonDark, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Cancel and close parent gate"
          >
            <Text style={[styles.closeText, isDark && styles.closeTextDark]}>✕</Text>
          </Pressable>

          <Text style={[styles.gateTitle, isDark && styles.textDark]}>Grown-ups only 👋</Text>
          <Text style={[styles.gateSubtitle, isDark && styles.textSubDark]}>Solve the puzzle to open settings</Text>

          <Text style={[styles.gateQuestion, isDark && styles.textDark]}>
            {challenge.a} + {challenge.b} = ?
          </Text>

          <Animated.View style={[styles.entryBox, isDark && styles.entryBoxDark, shakeStyle]}>
            <Text style={[styles.entryDots, isDark && styles.entryDotsDark]}>
              {entry
                .padEnd(answerDigits.length, '·')
                .split('')
                .join(' ')}
            </Text>
          </Animated.View>

          <Text
            style={[
              styles.gateFeedback,
              isDark && styles.textSubDark,
              status === 'success' && styles.feedbackGood,
              status === 'error' && styles.feedbackBad,
            ]}
          >
            {status === 'success' ? '✓ Correct!' : status === 'error' ? 'Oops! Try again 😊' : 'Type the answer'}
          </Text>

          <View style={styles.keypad}>
            {keypadRows.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.keypadRow}>
                {row.map((key) => {
                  const isBackspace = key === '⌫';
                  const isClear = key === '↺';
                  return (
                    <Pressable
                      key={key}
                      onPress={() => {
                        if (isBackspace) {
                          setEntry((e) => e.slice(0, -1));
                        } else if (isClear) {
                          setEntry('');
                        } else {
                          pressDigit(key);
                        }
                      }}
                      disabled={status === 'success' && !isBackspace && !isClear}
                      style={({ pressed }) => [
                        styles.key,
                        isDark && styles.keyDark,
                        pressed && styles.keyPressed,
                        (isBackspace || isClear) && (isDark ? styles.keyActionDark : styles.keyAction),
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isBackspace
                          ? 'Delete last digit'
                          : isClear
                            ? 'Clear answer'
                            : `Digit ${key}`
                      }
                    >
                      <Text style={[styles.keyText, isDark && styles.keyTextDark]}>{key}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Little pop shown on the entry box when an answer is accepted. */
function playCheckTone(scale: ReturnType<typeof useSharedValue<number>>) {
  scale.value = withSequence(
    withSpring(1.08, { damping: 10, stiffness: 220 }),
    withSpring(1, { damping: 14, stiffness: 200 }),
  );
}

/** Horizontal shake when the answer is wrong. */
function shakeEntry(shake: ReturnType<typeof useSharedValue<number>>) {
  shake.value = withSequence(
    withTiming(-9, { duration: 70, easing: Easing.quad }),
    withTiming(9, { duration: 70, easing: Easing.quad }),
    withTiming(-6, { duration: 70, easing: Easing.quad }),
    withTiming(0, { duration: 80, easing: Easing.quad }),
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

/* Playful fixed colours: the widgets are decorative accents that stay bright
   in both light and dark mode, while surrounding texts use the theme. */
const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignSelf: 'stretch',
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  logoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FFFFFF',
    minHeight: 44,
    paddingVertical: 5,
    paddingHorizontal: 13,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#FFE082',
    borderBottomWidth: 4,
    borderBottomColor: '#FFB300',
    shadowColor: '#FF6F00',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  logoButtonSmall: {
    paddingHorizontal: 8,
    gap: 6,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#FFF9C4',
    borderWidth: 2,
    borderColor: '#FFD54F',
    borderBottomWidth: 3,
    borderBottomColor: '#FFA000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadgeSmall: {
    width: 32,
    height: 32,
    borderRadius: 11,
  },
  logoImage: {
    width: 30,
    height: 30,
    borderRadius: 10,
  },
  logoImageSmall: {
    width: 24,
    height: 24,
    borderRadius: 8,
  },
  sparkleBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#FF1744',
    borderRadius: 9,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.8,
    borderColor: '#FFFFFF',
    shadowColor: '#FF1744',
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 2,
  },
  sparkleIcon: {
    fontSize: 9.5,
  },
  logoTextCol: {
    justifyContent: 'center',
    paddingRight: 2,
  },
  logoTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoFun: {
    fontSize: 19.5,
    fontWeight: '900',
    color: '#FF1493',
    textShadowColor: 'rgba(255, 20, 147, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  logoLearn: {
    fontSize: 19.5,
    fontWeight: '900',
    color: '#00B0FF',
    textShadowColor: 'rgba(0, 176, 255, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  logoStar: {
    fontSize: 15,
    marginLeft: 3,
  },
  logoSubBadge: {
    backgroundColor: '#FFF8E1',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    alignSelf: 'flex-start',
    borderWidth: 1.2,
    borderColor: '#FFD54F',
    marginTop: 2,
  },
  logoSubText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#E65100',
    letterSpacing: 0.8,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },

  // Settings button on far right - vibrant candy purple gem
  logoTextSmall: {
    fontSize: 16,
  },
  settingsButton: {
    minHeight: 44,
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 5,
    backgroundColor: '#7C4DFF',
    borderWidth: 2,
    borderColor: '#B388FF',
    borderBottomWidth: 4,
    borderBottomColor: '#4A148C',
    shadowColor: '#4A148C',
    shadowOpacity: 0.32,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  settingsButtonSmall: {
    paddingHorizontal: 10,
    gap: 5,
  },
  gearIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.26)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  gearIconWrapSmall: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  settingsIcon: {
    fontSize: 14,
  },
  settingsText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.4,
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  // Row 2: Category navigation tabs
  navTabsContainer: {
    width: '100%',
    height: 44,
    flexGrow: 0,
    flexShrink: 0,
    marginTop: 7,
  },
  navTabsScroll: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 8,
    alignItems: 'center',
  },
  navTabsScrollDesktop: {
    minWidth: '100%',
    justifyContent: 'center',
  },
  navTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    borderRadius: 19,
    paddingHorizontal: 11,
    borderWidth: 2,
    borderBottomWidth: 3.5,
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  navTabIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTabIcon: {
    fontSize: 13,
  },
  navTabLabel: {
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },

  // Centered Card-Style Settings Popup
  popupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 14, 34, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  popupCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 3,
    borderColor: '#EDE7F6',
    borderBottomWidth: 6,
    borderBottomColor: '#D1C4E9',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 22,
    shadowColor: '#4A2F8F',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  popupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1.5,
    borderBottomColor: '#F3E8FF',
    marginBottom: 6,
  },
  popupTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#33265E',
  },
  popupCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1EDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupCloseBtnText: {
    color: '#4A2F8F',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 18,
  },
  popupOptionsList: {
    gap: 12,
    marginTop: 6,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF8FC',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#EFEBF6',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  moreSettingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF8FC',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#EFEBF6',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginTop: 2,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconText: {
    fontSize: 20,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: '#33265E',
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toggleStatusBadge: {
    fontSize: 12,
    fontWeight: '900',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  toggleStatusOn: {
    backgroundColor: '#E8F5E9',
    color: '#2E7D32',
  },
  toggleStatusOff: {
    backgroundColor: '#EEEEEE',
    color: '#757575',
  },
  moreSettingsArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EDE7F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreSettingsArrowText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#5E35B1',
    lineHeight: 22,
    marginLeft: 2,
  },

  // Dark mode variants for settings modal
  popupCardDark: {
    backgroundColor: '#1E1838',
    borderColor: '#3D316B',
    shadowColor: '#000000',
  },
  popupHeaderDark: {
    borderBottomColor: '#2F2652',
  },
  popupCloseBtnDark: {
    backgroundColor: '#2E2750',
  },
  popupCloseBtnTextDark: {
    color: '#D1C8F5',
  },
  optionRowDark: {
    backgroundColor: '#272045',
    borderColor: '#382F60',
  },
  moreSettingsRowDark: {
    backgroundColor: '#272045',
    borderColor: '#382F60',
  },
  moreSettingsArrowDark: {
    backgroundColor: '#372D5D',
  },
  moreSettingsArrowTextDark: {
    color: '#C7BBF5',
  },
  textDark: {
    color: '#F5F3FF',
  },
  textSubDark: {
    color: '#B5A9DE',
  },
  optionTextCol: {
    justifyContent: 'center',
  },
  optionSubLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7E729C',
    marginTop: 1,
  },

  // Theme selector pill switch (Default vs Dark)
  themePillSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDE7F6',
    borderRadius: 20,
    padding: 3,
    borderWidth: 1.5,
    borderColor: '#D1C4E9',
    gap: 2,
  },
  themePillSelectorDark: {
    backgroundColor: '#18132F',
    borderColor: '#3D3368',
  },
  themeChoiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 16,
  },
  themeChoiceBtnActiveDefault: {
    backgroundColor: '#FFB300',
    shadowColor: '#E65100',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  themeChoiceBtnActiveDark: {
    backgroundColor: '#7C4DFF',
    shadowColor: '#5319D4',
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  themeChoiceIcon: {
    fontSize: 13,
  },
  themeChoiceText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#655787',
  },
  themeChoiceTextActiveDefault: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  themeChoiceTextActiveDark: {
    color: '#FFFFFF',
    fontWeight: '900',
  },

  // Brightness stepper + cycle pill button
  brightnessStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brightnessStepBtnDark: {
    backgroundColor: '#2B234D',
  },
  brightnessStepBtnDisabled: {
    opacity: 0.38,
  },
  brightnessStepText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#4A2F8F',
    lineHeight: 18,
  },
  brightnessValueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 16,
    backgroundColor: '#FFB300',
    shadowColor: '#E65100',
    shadowOpacity: 0.22,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    minWidth: 62,
  },
  brightnessValueBtnDark: {
    backgroundColor: '#F59E0B',
  },
  brightnessValueIcon: {
    fontSize: 12,
  },
  brightnessValueText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  // Legacy parent gate button style fallback
  parentGate: {
    minHeight: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    backgroundColor: '#E8E0FC',
    borderWidth: 2,
    borderColor: '#B29AF6',
  },
  parentGateText: {
    color: '#4A2F8F',
    fontSize: 13,
    fontWeight: '800',
  },

  // Parent gate modal
  gateOverlay: {
    flex: 1,
    backgroundColor: 'rgba(24, 20, 43, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  gateSheet: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FDFBFF',
    borderRadius: 28,
    borderWidth: 3,
    borderColor: '#D9CBF8',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.four,
  },
  closeButton: {
    position: 'absolute',
    right: 14,
    top: 14,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1EDFA',
  },
  closeText: { color: '#4A2F8F', fontSize: 20, fontWeight: '800' },
  gateTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#33265E',
  },
  gateSubtitle: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '600',
    color: '#6E6394',
    textAlign: 'center',
  },
  gateQuestion: {
    marginTop: Spacing.three,
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '900',
    color: '#33265E',
  },
  entryBox: {
    marginTop: Spacing.two,
    minWidth: 140,
    paddingVertical: 8,
    paddingHorizontal: Spacing.three,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#D9CBF8',
    alignItems: 'center',
  },
  entryDots: {
    fontSize: 26,
    fontWeight: '800',
    color: '#4A2F8F',
    letterSpacing: 4,
    minHeight: 30,
  },
  gateFeedback: {
    height: 28,
    marginTop: 4,
    fontSize: 16,
    fontWeight: '700',
    color: '#8F87A8',
    textAlign: 'center',
  },
  feedbackGood: { color: '#1D9A44' },
  feedbackBad: { color: '#D8434E' },
  keypad: { marginTop: Spacing.two, gap: Spacing.two },
  keypadRow: { flexDirection: 'row', gap: Spacing.two },
  key: {
    width: 64,
    height: 58,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1EEFB',
  },
  keyAction: { backgroundColor: '#EAF6EF' },
  keyPressed: { backgroundColor: '#DFD8F8', opacity: 0.9 },
  keyText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#4A2F8F',
  },
  gateSheetDark: {
    backgroundColor: '#1E1838',
    borderColor: '#3D316B',
  },
  closeButtonDark: {
    backgroundColor: '#2E2750',
  },
  closeTextDark: {
    color: '#D1C8F5',
  },
  entryBoxDark: {
    backgroundColor: '#272045',
    borderColor: '#3D316B',
  },
  entryDotsDark: {
    color: '#E0D8FF',
  },
  keyDark: {
    backgroundColor: '#2A224D',
  },
  keyActionDark: {
    backgroundColor: '#1D3B2D',
  },
  keyTextDark: {
    color: '#FFFFFF',
  },
});
