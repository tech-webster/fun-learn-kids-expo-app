/**
 * FunLearn Kids — Home Screen & Adventure Island.
 *
 * The primary interactive hub of the app:
 * - Cheerful header with bouncing star counter and audio controls.
 * - Interactive Barnaby Bear mascot that hops, waves, and speaks.
 * - Category filter bar for targeted practice (Alphabet, Numbers, Words, etc.).
 * - Adventure Island winding level trail with locked/unlocked stages and stars.
 * - Full mini-game launcher modal (Levels 1–10).
 * - Full-screen celebration with confetti and star pops on level completion.
 * - Parental settings with PIN math gate.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import CelebrationModal from "@/components/CelebrationModal";
import Header from "@/components/Header";
import LevelMap from "@/components/LevelMap";
import LevelPlayerModal from "@/components/LevelPlayerModal";
import { MagicalSkyBackground } from "@/components/MagicalSkyBackground";
import Mascot, { type MascotExpression } from "@/components/Mascot";
import ParentSettingsModal from "@/components/ParentSettingsModal";
import { GAME_LEVELS } from "@/data/learningData";
import type {
  ChildProfile,
  GameLevel,
  LearningCategory,
  LevelProgress,
  ParentSettings,
  StarCount,
} from "@/types/game";
import {
  applyParentSettings,
  configureAudio,
  playSound,
  playWelcomeAdventureGreeting,
  speak,
  startBackgroundMusic,
  stopBackgroundMusic,
  stopLevelAudio,
  stopSpeaking,
  triggerVibration,
  unlockAudioContext,
} from "@/utils/audio";
import { isIntroActive, subscribeIntroState } from "@/utils/introState";
import { isSplashActive, subscribeSplashState } from "@/utils/splashState";
import {
  createDefaultSettings,
  loadAppState,
  recordLevelResult,
  resetProgress,
  syncGameLevels,
  touchDailyStreak,
  updateSettings,
} from "@/utils/storage";
import { useAppBrightness } from "@/utils/brightnessState";
import { useAppTheme } from "@/utils/themeState";

type CategoryFilter = "all" | LearningCategory;

const CATEGORY_TABS: {
  id: CategoryFilter;
  label: string;
  icon: string;
  color: string;
  lightBg: string;
  borderColor: string;
  shadowColor: string;
}[] = [
  {
    id: "all",
    label: "All 10 Levels",
    icon: "🗺️",
    color: "#00B0FF",
    lightBg: "#E1F5FE",
    borderColor: "#0288D1",
    shadowColor: "#01579B",
  },
  {
    id: "alphabet",
    label: "Alphabet (A-Z)",
    icon: "🔤",
    color: "#FF2A7A",
    lightBg: "#FCE4EC",
    borderColor: "#D81B60",
    shadowColor: "#880E4F",
  },
  {
    id: "vocabulary",
    label: "Words & Fun",
    icon: "📚",
    color: "#00C853",
    lightBg: "#E8F8F5",
    borderColor: "#00A344",
    shadowColor: "#1B5E20",
  },
  {
    id: "numbers",
    label: "123 Numbers",
    icon: "🔢",
    color: "#FF9100",
    lightBg: "#FFF3E0",
    borderColor: "#EF6C00",
    shadowColor: "#BF360C",
  },
  {
    id: "rhymes",
    label: "Sing Rhymes",
    icon: "🎵",
    color: "#7C4DFF",
    lightBg: "#EDE7F6",
    borderColor: "#651FFF",
    shadowColor: "#311B92",
  },
  {
    id: "body-parts",
    label: "My Body",
    icon: "🧑",
    color: "#00B4D8",
    lightBg: "#E0F7FA",
    borderColor: "#009688",
    shadowColor: "#004D40",
  },
];

export default function HomeScreen() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ChildProfile | null>(null);
  const [settings, setSettings] = useState<ParentSettings>(
    createDefaultSettings,
  );
  const {
    isDark,
    theme: appTheme,
    setAppTheme: updateAppTheme,
  } = useAppTheme();
  const {
    brightness: appBrightness,
    setAppBrightness: updateAppBrightness,
  } = useAppBrightness();
  const [levelProgress, setLevelProgress] = useState<
    Record<string, LevelProgress>
  >({});

  // Navigation / Modal States
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("all");
  const [activeLevel, setActiveLevel] = useState<GameLevel | null>(null);
  const [playerVisible, setPlayerVisible] = useState(false);

  // Celebration state
  const [celebrationVisible, setCelebrationVisible] = useState(false);
  const [lastFinishedLevel, setLastFinishedLevel] = useState<GameLevel | null>(
    null,
  );
  const [lastStars, setLastStars] = useState<StarCount>(0);
  const [lastScore, setLastScore] = useState<number>(0);

  // Grown-ups Settings Modal
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Mascot state
  const [mascotMood, setMascotMood] = useState<MascotExpression>("happy");

  // Track if home welcome has been attempted/started on open
  const hasAutoTriggeredWelcomeRef = useRef(false);
  const hasWelcomeVoiceStartedRef = useRef(false);
  const lastWelcomeTriggerTimeRef = useRef(0);

  const triggerHomeWelcome = useCallback((fromGesture = false) => {
    if (hasWelcomeVoiceStartedRef.current) return;
    if (!fromGesture && hasAutoTriggeredWelcomeRef.current) return;
    if (!fromGesture) {
      hasAutoTriggeredWelcomeRef.current = true;
    }
    lastWelcomeTriggerTimeRef.current = Date.now();
    unlockAudioContext();
    startBackgroundMusic();
    setMascotMood("cheering");
    if (Platform.OS !== "web") {
      hasWelcomeVoiceStartedRef.current = true;
    }
    void playWelcomeAdventureGreeting({
      onStart: () => {
        hasWelcomeVoiceStartedRef.current = true;
      },
      onError: () => {
        lastWelcomeTriggerTimeRef.current = 0;
      },
    });
  }, []);

  /* -------------------------------------------------------------------------- */
  /*                             Load initial state                             */
  /* -------------------------------------------------------------------------- */
  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        const initialProgress = await syncGameLevels(GAME_LEVELS);
        const appState = await loadAppState();
        if (!mounted) return;

        setSettings(appState.settings);
        setLevelProgress(initialProgress);
        applyParentSettings(appState.settings);

        const streak = await touchDailyStreak();
        if (!mounted) return;
        setProfile({
          ...appState.profile,
          streak,
          levelProgress: initialProgress,
        });
      } catch (err) {
        console.warn("Failed to initialise app state:", err);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      mounted = false;
    };
  }, []);

  // Play cheerful welcome message & exciting adventure fanfare on the Home Page when opening the game
  useEffect(() => {
    if (loading || !profile) return;

    const startHomeExperience = () => {
      if (isSplashActive() || isIntroActive()) return;
      triggerHomeWelcome(false);
    };

    // When splash screen finishes, launch into Home Screen and start background music!
    const unsubscribeSplash = subscribeSplashState((active) => {
      if (!active) {
        startHomeExperience();
      }
    });

    // Listen for when intro screen closes (if ever opened)
    const unsubscribeIntro = subscribeIntroState((introActive) => {
      if (!introActive && !isSplashActive()) {
        startHomeExperience();
      }
    });

    // If splash & intro are already finished on mount
    if (!isSplashActive() && !isIntroActive()) {
      startHomeExperience();
    }

    // Attach global user-gesture fallback listeners on web so that if pre-gesture autoplay
    // blocked the initial Home welcome, the very first interaction on the Home page plays it.
    // Do NOT use { once: true } so touches during splash/intro do not prematurely remove them.
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      typeof window.addEventListener === "function"
    ) {
      const cleanupListeners = () => {
        if (
          typeof window !== "undefined" &&
          typeof window.removeEventListener === "function"
        ) {
          window.removeEventListener("pointerdown", onFirstTouch);
          window.removeEventListener("touchstart", onFirstTouch);
          window.removeEventListener("click", onFirstTouch);
          window.removeEventListener("keydown", onFirstTouch);
        }
      };
      const onFirstTouch = () => {
        if (isSplashActive() || isIntroActive()) {
          return;
        }
        unlockAudioContext();
        startBackgroundMusic();
        const triggeredJustNow =
          Date.now() - lastWelcomeTriggerTimeRef.current < 350;
        if (!hasWelcomeVoiceStartedRef.current && !triggeredJustNow) {
          triggerHomeWelcome(true);
        }
        cleanupListeners();
      };
      window.addEventListener("pointerdown", onFirstTouch, { passive: true });
      window.addEventListener("touchstart", onFirstTouch, { passive: true });
      window.addEventListener("click", onFirstTouch, { passive: true });
      window.addEventListener("keydown", onFirstTouch, { passive: true });

      return () => {
        unsubscribeSplash();
        unsubscribeIntro();
        cleanupListeners();
      };
    }

    return () => {
      unsubscribeSplash();
      unsubscribeIntro();
    };
  }, [loading, profile, triggerHomeWelcome]);

  /* -------------------------------------------------------------------------- */
  /*                               Level Handling                               */
  /* -------------------------------------------------------------------------- */
  const handleLevelPress = (level: GameLevel) => {
    // Stop any home page greeting speech before entering game level
    void stopSpeaking();

    const currentLvl = level.order || level.levelNumber || 1;
    const isLevel1 = level.id === "level-1" || currentLvl === 1;

    if (!isLevel1) {
      void playSound("tap");
      void speak(
        `Level ${currentLvl} is coming soon! Play Level 1 now!`,
        { interrupt: true },
      );
      return;
    }

    setActiveLevel(level);
    setPlayerVisible(true);
  };

  const handleLevelComplete = async (
    level: GameLevel,
    stars: StarCount,
    score: number,
  ) => {
    stopLevelAudio();
    setPlayerVisible(false);
    setLastFinishedLevel(level);
    setLastStars(stars);
    setLastScore(score);

    // Launch scope: Only Level 1 is playable for now; remaining levels are Coming Soon
    const completion = await recordLevelResult({
      levelId: level.id,
      stars,
      score,
      correctAnswers: Math.round((score / 100) * 10),
      totalQuestions: 10,
      nextLevelId: undefined,
    });

    // Sync local progress without unlocking Level 2
    const updatedState = await loadAppState();
    setLevelProgress(updatedState.profile.levelProgress);

    if (profile) {
      setProfile({
        ...profile,
        totalStars: completion.totalStars,
        levelProgress: updatedState.profile.levelProgress,
      });
    }

    // Mascot cheers!
    setMascotMood(stars >= 2 ? "cheering" : "excited");

    // Show celebration modal
    setCelebrationVisible(true);
  };

  const handleNextLevel = () => {
    setCelebrationVisible(false);
    // Only Level 1 is playable in this release; Levels 2-10 are Coming Soon
  };

  const handleReplayLevel = () => {
    setCelebrationVisible(false);
    if (lastFinishedLevel) {
      setActiveLevel(lastFinishedLevel);
      setPlayerVisible(true);
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                               Audio Toggles                                */
  /* -------------------------------------------------------------------------- */
  const handleToggleMusic = (nextMusic: boolean) => {
    unlockAudioContext();
    setSettings((prev) => ({ ...prev, musicEnabled: nextMusic }));
    configureAudio({ musicEnabled: nextMusic });
    if (nextMusic) {
      startBackgroundMusic();
      void playSound("tap");
    } else {
      stopBackgroundMusic();
    }
    void updateSettings({ musicEnabled: nextMusic }).then((updated) => {
      setSettings(updated);
      applyParentSettings(updated);
    });
  };

  const handleToggleSound = (nextSound: boolean) => {
    unlockAudioContext();
    configureAudio({ soundEnabled: nextSound });
    if (nextSound) {
      void playSound("pop");
    } else {
      void stopSpeaking();
    }
    setSettings((prev) => ({ ...prev, soundEnabled: nextSound }));
    void updateSettings({ soundEnabled: nextSound }).then((updated) => {
      setSettings(updated);
      applyParentSettings(updated);
    });
  };

  const handleToggleVibration = (nextVib: boolean) => {
    configureAudio({ hapticsEnabled: nextVib });
    if (nextVib) {
      triggerVibration("medium");
    }
    void playSound("tap");
    setSettings((prev) => ({ ...prev, hapticsEnabled: nextVib }));
    void updateSettings({ hapticsEnabled: nextVib }).then((updated) => {
      setSettings(updated);
      applyParentSettings(updated);
    });
  };

  const handleToggleTheme = (nextTheme: "light" | "dark") => {
    void playSound("tap");
    setSettings((prev) => ({ ...prev, theme: nextTheme }));
    void updateAppTheme(nextTheme);
  };

  const handleChangeBrightness = (nextBrightness: number) => {
    setSettings((prev) => ({ ...prev, brightness: nextBrightness }));
    void updateAppBrightness(nextBrightness);
  };

  /* -------------------------------------------------------------------------- */
  /*                           Parent Cheat / Actions                           */
  /* -------------------------------------------------------------------------- */
  const handleUnlockAllLevels = async () => {
    const unlocked: Record<string, LevelProgress> = {};
    for (const lvl of GAME_LEVELS) {
      const existing = levelProgress[lvl.id];
      unlocked[lvl.id] = existing
        ? { ...existing, unlocked: true }
        : {
            levelId: lvl.id,
            stars: 0,
            bestScore: 0,
            attempts: 0,
            correctAnswers: 0,
            totalQuestions: 0,
            completed: false,
            unlocked: true,
            lastPlayedAt: null,
            completedAt: null,
          };
    }
    setLevelProgress(unlocked);
    void playSound("unlock");
  };

  const handleResetProgress = async () => {
    await resetProgress();
    const fresh = await syncGameLevels(GAME_LEVELS);
    setLevelProgress(fresh);
    if (profile) {
      setProfile({
        ...profile,
        totalStars: 0,
        levelProgress: fresh,
      });
    }
    void playSound("whoosh");
  };

  /* -------------------------------------------------------------------------- */
  /*                              Filtered Levels                               */
  /* -------------------------------------------------------------------------- */
  const displayedLevels = useMemo(() => {
    if (selectedCategory === "all") {
      return GAME_LEVELS;
    }
    return GAME_LEVELS.filter((l) => l.category === selectedCategory);
  }, [selectedCategory]);

  const totalCompletedLevels = useMemo(() => {
    return Object.values(levelProgress).filter((p) => p?.completed).length;
  }, [levelProgress]);

  if (loading || !profile) {
    return (
      <View style={[styles.center, isDark && styles.containerDark]}>
        <Text style={{ fontSize: 56 }}>🌈</Text>
        <ActivityIndicator size="large" color="#FF1744" />
        <Text style={styles.loadingText}>✨ Loading Kids Adventure! ✨</Text>
        <Text style={{ fontSize: 32, marginTop: 4 }}>⭐🎉🌟</Text>
      </View>
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                              Hero / Top Content                            */
  /* -------------------------------------------------------------------------- */
  const heroHeader = (
    <View style={styles.heroSection}>
      {/* Unified Top Bar inside the single scrolling island page */}
      <Header
        title="FunLearn Kids"
        starCount={profile.totalStars}
        musicEnabled={settings.musicEnabled}
        soundEnabled={settings.soundEnabled}
        vibrationEnabled={settings.hapticsEnabled ?? true}
        theme={appTheme}
        brightness={appBrightness}
        onToggleTheme={handleToggleTheme}
        onChangeBrightness={handleChangeBrightness}
        onToggleMusic={handleToggleMusic}
        onToggleSound={handleToggleSound}
        onToggleVibration={handleToggleVibration}
        onParentGate={() => setSettingsOpen(true)}
        onPressLogo={() => {
          setMascotMood("cheering");
          unlockAudioContext();
          void playWelcomeAdventureGreeting();
        }}
        categories={CATEGORY_TABS}
        selectedCategory={selectedCategory}
        onSelectCategory={(catId) => {
          setSelectedCategory(catId as CategoryFilter);
          void playSound("pop");
          const catSpeech: Record<string, string> = {
            all: "All 10 Learning Levels!",
            alphabet: "Alphabet Levels! Learn letters A to Z!",
            vocabulary: "Words and Vocabulary! Discover new words!",
            numbers: "Numbers Fun! Count and learn numbers!",
            rhymes: "Sing-Along Rhymes! Enjoy musical rhymes!",
            "body-parts": "My Body! Learn about body parts!",
          };
          if (catSpeech[catId]) {
            void speak(catSpeech[catId], {
              interrupt: true,
              language: "en-IN",
            });
          }
        }}
      />

      {/* Compact Translucent Sky Ribbon with Sparky Mascot & Quick Stats */}
      <View style={[styles.mascotCard, isDark && styles.mascotCardDark]}>
        <View style={styles.mascotWrap}>
          <View style={styles.mascotRainbowGlow} />
          <View
            style={[
              styles.mascotRingBackdrop,
              isDark && styles.mascotRingBackdropDark,
            ]}
          />
          <Mascot
            expression={mascotMood}
            size={56}
            onTap={() => {
              setMascotMood("cheering");
              void playWelcomeAdventureGreeting();
            }}
          />
        </View>

        <View style={styles.mascotTextColumn}>
          <View style={styles.mascotTopRow}>
            <View style={styles.mascotHeadlineWrap}>
              <Text
                style={[styles.mascotGreeting, isDark && styles.mascotGreetingDark]}
                numberOfLines={1}
              >
                Let&apos;s Play &amp; Learn! ✨
              </Text>
              <Text
                style={[styles.mascotSub, isDark && styles.mascotSubDark]}
                numberOfLines={1}
              >
                Tap Level 1 below to start!
              </Text>
            </View>

            {/* Interactive Welcome Audio Button */}
            <Pressable
              style={({ pressed }) => [
                styles.welcomeVoiceBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={() => {
                setMascotMood("cheering");
                void playWelcomeAdventureGreeting();
              }}
              accessibilityRole="button"
              accessibilityLabel="Hear Sparky speak"
            >
              <Text style={styles.welcomeVoiceIcon}>🔊</Text>
              <Text style={styles.welcomeVoiceText}>Hear Sparky</Text>
            </Pressable>
          </View>

          {/* Compact Inline Stats Pills */}
          <View style={styles.miniStatsRow}>
            <View
              style={[
                styles.miniStat,
                styles.miniStatStars,
                isDark && styles.miniStatDark,
              ]}
            >
              <Text style={[styles.miniStatVal, isDark && styles.miniStatValDark]}>
                ⭐ {profile.totalStars}
              </Text>
              <Text
                style={[
                  styles.miniStatLbl,
                  { color: isDark ? "#FFD54F" : "#E65100" },
                ]}
              >
                Stars
              </Text>
            </View>
            <View
              style={[
                styles.miniStat,
                styles.miniStatDone,
                isDark && styles.miniStatDark,
              ]}
            >
              <Text style={[styles.miniStatVal, isDark && styles.miniStatValDark]}>
                🏆 {totalCompletedLevels}
              </Text>
              <Text
                style={[
                  styles.miniStatLbl,
                  { color: isDark ? "#81C784" : "#1B5E20" },
                ]}
              >
                Done
              </Text>
            </View>
            <View
              style={[
                styles.miniStat,
                styles.miniStatTotal,
                isDark && styles.miniStatDark,
              ]}
            >
              <Text style={[styles.miniStatVal, isDark && styles.miniStatValDark]}>
                🎯 {GAME_LEVELS.length}
              </Text>
              <Text
                style={[
                  styles.miniStatLbl,
                  { color: isDark ? "#64B5F6" : "#01579B" },
                ]}
              >
                Levels
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, isDark && styles.containerDark]}
      edges={["left", "right"]}
    >
      {/* Continuous Sky & Ocean Background flowing seamlessly under status bar */}
      <MagicalSkyBackground isDark={isDark} />

      {/* Unified Single-Page Adventure World (Header + Sparky Ribbon + Island Map) */}
      <LevelMap
        levels={displayedLevels}
        progress={levelProgress}
        onLevelPress={handleLevelPress}
        title={
          selectedCategory === "all"
            ? "Kids Learning Adventure"
            : `${CATEGORY_TABS.find((c) => c.id === selectedCategory)?.label || ""} Quest`
        }
        totalStars={profile.totalStars}
        headerComponent={heroHeader}
        isDark={isDark}
      />

      {/* Interactive Game Level Modal (Plays Levels 1-10) */}
      <LevelPlayerModal
        level={activeLevel}
        visible={playerVisible}
        onClose={() => {
          stopLevelAudio();
          setPlayerVisible(false);
          if (settings.musicEnabled) {
            startBackgroundMusic();
          }
        }}
        onComplete={handleLevelComplete}
      />

      {/* Celebration Modal on Level Finish */}
      <CelebrationModal
        visible={celebrationVisible}
        levelTitle={lastFinishedLevel?.title || "Great Job!"}
        stars={lastStars}
        score={lastScore}
        hasNext={false}
        onReplay={handleReplayLevel}
        onNext={handleNextLevel}
        onRequestClose={() => {
          setCelebrationVisible(false);
          setPlayerVisible(false);
          setSelectedCategory("all");
          if (settings.musicEnabled) {
            startBackgroundMusic();
          }
        }}
      />

      {/* Grown-ups Settings & Profile Modal */}
      <ParentSettingsModal
        visible={settingsOpen}
        profile={profile}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onProfileUpdated={(p) => setProfile(p)}
        onSettingsUpdated={(s) => setSettings(s)}
        onResetProgress={handleResetProgress}
        onUnlockAll={handleUnlockAllLevels}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#2EA5EC", // Matches tropical_island_map.jpg top sky edge seamlessly
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0D47A1",
    gap: 12,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: "900",
    color: "#FFD600",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },

  // Hero Section
  heroSection: {
    width: "100%",
    alignItems: "center",
    paddingTop: 0,
    paddingBottom: 0,
    gap: 6,
  },

  // Compact Translucent Sparky Sky Ribbon - Blends smoothly with sky & island
  mascotCard: {
    width: "94%",
    maxWidth: 960,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.92)",
    paddingVertical: 7,
    paddingHorizontal: 10,
    shadowColor: "#0369A1",
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  mascotWrap: {
    width: 62,
    height: 62,
    alignItems: "center",
    justifyContent: "center",
  },
  mascotRainbowGlow: {
    position: "absolute",
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FF6EC7",
    opacity: 0.18,
  },
  mascotRingBackdrop: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255, 248, 225, 0.9)",
    borderWidth: 2,
    borderColor: "#FF4081",
    borderStyle: "dashed",
  },
  mascotRingBackdropDark: {
    backgroundColor: "rgba(38, 29, 71, 0.9)",
    borderColor: "#B388FF",
  },
  mascotTextColumn: {
    flex: 1,
    paddingLeft: 8,
    gap: 5,
  },
  mascotTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  mascotHeadlineWrap: {
    flex: 1,
    minWidth: 0,
  },
  mascotGreeting: {
    fontSize: 14.5,
    fontWeight: "900",
    color: "#311B92",
  },
  mascotSub: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#475569",
    lineHeight: 13.5,
  },
  welcomeVoiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#E040FB",
    borderColor: "rgba(255, 255, 255, 0.9)",
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderBottomColor: "#8E24AA",
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 5,
    shadowColor: "#8E24AA",
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  welcomeVoiceIcon: {
    fontSize: 11.5,
  },
  welcomeVoiceText: {
    fontSize: 10.5,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  btnPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  miniStatsRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    flexWrap: "wrap",
  },
  miniStat: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderWidth: 1.2,
  },
  miniStatStars: {
    backgroundColor: "rgba(255, 248, 225, 0.92)",
    borderColor: "#FFE082",
  },
  miniStatDone: {
    backgroundColor: "rgba(232, 245, 233, 0.92)",
    borderColor: "#A5D6A7",
  },
  miniStatTotal: {
    backgroundColor: "rgba(225, 245, 254, 0.92)",
    borderColor: "#81D4FA",
  },
  miniStatVal: {
    fontSize: 11.5,
    fontWeight: "900",
    color: "#1E293B",
    lineHeight: 14,
  },
  miniStatLbl: {
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.2,
    lineHeight: 13,
  },

  // Dark Mode Overrides
  containerDark: {
    backgroundColor: "#061124",
  },
  mascotCardDark: {
    backgroundColor: "rgba(18, 24, 58, 0.72)",
    borderColor: "rgba(124, 77, 255, 0.45)",
    shadowColor: "#000000",
  },
  mascotGreetingDark: {
    color: "#F3E8FF",
  },
  mascotSubDark: {
    color: "#CBD5E1",
  },
  miniStatDark: {
    backgroundColor: "rgba(32, 26, 68, 0.85)",
    borderColor: "rgba(124, 77, 255, 0.38)",
  },
  miniStatValDark: {
    color: "#F8FAFC",
  },
});
