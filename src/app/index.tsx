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
  ScrollView,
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
import { notifyScrollActivity } from "@/utils/scrollState";
import {
  createDefaultSettings,
  loadAppState,
  recordLevelResult,
  resetProgress,
  syncGameLevels,
  touchDailyStreak,
  updateSettings,
} from "@/utils/storage";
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

  // Track if home welcome has played on open
  const hasPlayedWelcomeRef = useRef(false);

  const triggerHomeWelcome = useCallback(() => {
    if (hasPlayedWelcomeRef.current) return;
    hasPlayedWelcomeRef.current = true;
    unlockAudioContext();
    startBackgroundMusic();
    setMascotMood("cheering");
    void playWelcomeAdventureGreeting();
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
      triggerHomeWelcome();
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

    // If splash is already finished on mount
    if (!isSplashActive() && !isIntroActive()) {
      startHomeExperience();
    }

    // Attach one-time global user-gesture listeners on web to guarantee immediate playback
    // on the very first touch/click by the child on the home page if browser autoplay policy blocked mount attempt
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      typeof window.addEventListener === "function"
    ) {
      const onFirstTouch = () => {
        unlockAudioContext();
        startBackgroundMusic();
        if (!isSplashActive() && !isIntroActive()) {
          triggerHomeWelcome();
          cleanupListeners();
        }
      };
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
      window.addEventListener("pointerdown", onFirstTouch, {
        once: true,
        passive: true,
      });
      window.addEventListener("touchstart", onFirstTouch, {
        once: true,
        passive: true,
      });
      window.addEventListener("click", onFirstTouch, {
        once: true,
        passive: true,
      });
      window.addEventListener("keydown", onFirstTouch, {
        once: true,
        passive: true,
      });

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

    // Launch scope: Only Level 1 is playable for now; Level 2+ are Coming Soon
    const isLevel1 =
      level.id === "level-1" ||
      level.order === 1 ||
      level.levelNumber === 1;

    if (!isLevel1) {
      void playSound("tap");
      const currentLvl = level.order || level.levelNumber || 2;
      void speak(
        `Level ${currentLvl} is coming soon in the next update! Play Level 1 now!`,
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

    // Launch scope: Only Level 1 is playable for now; remaining levels remain locked & Coming Soon
    const completion = await recordLevelResult({
      levelId: level.id,
      stars,
      score,
      correctAnswers: Math.round((score / 100) * 10),
      totalQuestions: 10,
      nextLevelId: undefined,
    });

    // Update local state without unlocking Level 2
    setLevelProgress(
      completion.progress
        ? {
            ...levelProgress,
            [level.id]: completion.progress,
          }
        : levelProgress,
    );

    if (profile) {
      setProfile({
        ...profile,
        totalStars: completion.totalStars,
      });
    }

    // Mascot cheers!
    setMascotMood(stars >= 2 ? "cheering" : "excited");

    // Show celebration modal
    setCelebrationVisible(true);
  };

  const handleNextLevel = () => {
    setCelebrationVisible(false);
    // Only Level 1 is playable in this release; Level 2 is Coming Soon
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
      {/* Mascot Card */}
      <View style={[styles.mascotCard, isDark && styles.mascotCardDark]}>
        <View style={styles.mascotWrap}>
          <View style={styles.mascotRainbowGlow} />
          <View style={styles.mascotRingBackdrop} />
          <Mascot
            expression={mascotMood}
            size={92}
            onTap={() => {
              setMascotMood("cheering");
              void playWelcomeAdventureGreeting();
            }}
          />
        </View>

        <View style={styles.mascotTextColumn}>
          <View style={styles.mascotHeaderBadge}>
            <Text style={styles.mascotHeaderBadgeText}>🌟 SPARKY STAR</Text>
          </View>
          <Text
            style={[styles.mascotGreeting, isDark && styles.mascotGreetingDark]}
          >
            Let's Play & Learn! 🌈✨
          </Text>
          <Text style={[styles.mascotSub, isDark && styles.mascotSubDark]}>
            Tap any level below to start your journey!
          </Text>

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
            <Text style={styles.welcomeVoiceText}>Hear Sparky! ⭐</Text>
          </Pressable>

          {/* Quick Stats in Hero: 3 Chunky 3D Badges */}
          <View style={styles.miniStatsRow}>
            <View
              style={[
                styles.miniStat,
                styles.miniStatStars,
                isDark && styles.miniStatDark,
              ]}
            >
              <Text style={styles.miniStatVal}>⭐ {profile.totalStars}</Text>
              <Text style={[styles.miniStatLbl, { color: "#E65100" }]}>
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
              <Text style={styles.miniStatVal}>🏆 {totalCompletedLevels}</Text>
              <Text style={[styles.miniStatLbl, { color: "#1B5E20" }]}>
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
              <Text style={styles.miniStatVal}>🎯 {GAME_LEVELS.length}</Text>
              <Text style={[styles.miniStatLbl, { color: "#01579B" }]}>
                Total
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Category selector pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
        onScroll={notifyScrollActivity}
        scrollEventThrottle={16}
        onScrollBeginDrag={notifyScrollActivity}
        onScrollEndDrag={notifyScrollActivity}
        onMomentumScrollBegin={notifyScrollActivity}
        onMomentumScrollEnd={notifyScrollActivity}
      >
        {CATEGORY_TABS.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => {
                setSelectedCategory(cat.id);
                void playSound("pop");
                const catSpeech: Record<string, string> = {
                  all: "All 10 Learning Levels!",
                  alphabet: "Alphabet Levels! Learn letters A to Z!",
                  vocabulary: "Words and Vocabulary! Discover new words!",
                  numbers: "Numbers Fun! Count and learn numbers!",
                  rhymes: "Sing-Along Rhymes! Enjoy musical rhymes!",
                  "body-parts": "My Body! Learn about body parts!",
                };
                if (catSpeech[cat.id]) {
                  void speak(catSpeech[cat.id], {
                    interrupt: true,
                    language: "en-IN",
                  });
                }
              }}
              style={({ pressed }) => [
                styles.catPill,
                {
                  backgroundColor: isActive
                    ? cat.color
                    : isDark
                      ? "#221B3E"
                      : cat.lightBg,
                  borderColor: isActive
                    ? "#FFFFFF"
                    : isDark
                      ? "#3C3063"
                      : cat.borderColor,
                  borderBottomColor: isActive
                    ? cat.shadowColor
                    : isDark
                      ? "#16122C"
                      : cat.borderColor,
                },
                pressed && styles.btnPressed,
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              <View
                style={[
                  styles.catIconWrap,
                  {
                    backgroundColor: isActive
                      ? "rgba(255,255,255,0.28)"
                      : isDark
                        ? "#2D2354"
                        : "#FFFFFF",
                  },
                ]}
              >
                <Text style={styles.catIcon}>{cat.icon}</Text>
              </View>
              <Text
                style={[
                  styles.catLabel,
                  {
                    color: isActive
                      ? "#FFFFFF"
                      : isDark
                        ? "#DDD7F5"
                        : cat.shadowColor,
                  },
                ]}
              >
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, isDark && styles.containerDark]}
      edges={["top", "left", "right"]}
    >
      {/* Beautiful Sky-Themed Design with Moon, Moving Twinkling Stars & Dreamy Soft Blur */}
      <MagicalSkyBackground isDark={isDark} />

      {/* Persistent cheerful Top Bar */}
      <Header
        title="FunLearn Kids"
        starCount={profile.totalStars}
        musicEnabled={settings.musicEnabled}
        soundEnabled={settings.soundEnabled}
        vibrationEnabled={settings.hapticsEnabled ?? true}
        theme={appTheme}
        onToggleTheme={handleToggleTheme}
        onToggleMusic={handleToggleMusic}
        onToggleSound={handleToggleSound}
        onToggleVibration={handleToggleVibration}
        onParentGate={() => setSettingsOpen(true)}
        onPressLogo={() => {
          setMascotMood("cheering");
          unlockAudioContext();
          void playWelcomeAdventureGreeting();
        }}
      />

      {/* Interactive Level Map with winding trail */}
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
    backgroundColor: "#2BA1EB", // Island horizon sky (seamless transition)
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
    paddingTop: 6,
    paddingBottom: 0,
    gap: 8,
  },
  greetingRow: {
    width: "92%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  childPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#F2D7B3",
    shadowColor: "#4A3421",
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1.5 },
    elevation: 2,
  },
  childAvatar: {
    fontSize: 16,
  },
  childName: {
    fontSize: 13,
    fontWeight: "900",
    color: "#4A3421",
    maxWidth: 120,
  },
  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#FFF2D9",
    borderColor: "#FFA726",
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  streakFire: {
    fontSize: 14,
  },
  streakText: {
    fontSize: 12.5,
    fontWeight: "900",
    color: "#E65100",
  },

  // Welcome Island Banner - Balanced 92% width
  welcomeBanner: {
    width: "92%",
    maxWidth: 680,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FF2A85",
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: "#FF80AB",
    borderBottomWidth: 4.5,
    borderBottomColor: "#C2185B",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
    shadowColor: "#C2185B",
    shadowOpacity: 0.32,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  welcomeBannerIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.32)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.7)",
  },
  welcomeBannerEmoji: {
    fontSize: 20,
  },
  welcomeBannerTextWrap: {
    flex: 1,
    gap: 1.5,
  },
  welcomeTagRow: {
    backgroundColor: "rgba(255,255,255,0.32)",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.6)",
  },
  welcomeTagText: {
    fontSize: 8.5,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  welcomeBannerTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
    textShadowColor: "rgba(0,0,0,0.25)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  welcomeBannerSub: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "rgba(255,255,255,0.95)",
  },
  welcomeBannerBadge: {
    backgroundColor: "#FFD600",
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    borderBottomWidth: 3.5,
    borderBottomColor: "#FF9100",
    shadowColor: "#FF9100",
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
  },
  welcomeBannerBadgeIcon: {
    fontSize: 15,
  },

  // Mascot Explorer Card - Balanced 92% width
  mascotCard: {
    width: "92%",
    maxWidth: 680,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: "#FFE082",
    borderBottomWidth: 5,
    borderBottomColor: "#FFB300",
    paddingVertical: 10,
    paddingHorizontal: 12,
    shadowColor: "#FF8F00",
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  mascotWrap: {
    width: 98,
    height: 98,
    alignItems: "center",
    justifyContent: "center",
  },
  mascotRainbowGlow: {
    position: "absolute",
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#FF6EC7",
    opacity: 0.22,
  },
  mascotRingBackdrop: {
    position: "absolute",
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "#FFF8E1",
    borderWidth: 2.5,
    borderColor: "#FF4081",
    borderStyle: "dashed",
  },
  mascotTextColumn: {
    flex: 1,
    paddingLeft: 6,
    gap: 2,
  },
  mascotHeaderBadge: {
    backgroundColor: "#F3E5F5",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    alignSelf: "flex-start",
    borderWidth: 1.2,
    borderColor: "#BA68C8",
  },
  mascotHeaderBadgeText: {
    fontSize: 8.5,
    fontWeight: "900",
    color: "#6A1B9A",
    letterSpacing: 0.5,
  },
  mascotGreeting: {
    fontSize: 15.5,
    fontWeight: "900",
    color: "#4A148C",
  },
  mascotSub: {
    fontSize: 11,
    fontWeight: "700",
    color: "#5D4037",
    lineHeight: 14.5,
  },
  welcomeVoiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: "#E040FB",
    borderColor: "#F8BBD0",
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderBottomColor: "#8E24AA",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 3,
    shadowColor: "#8E24AA",
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  welcomeVoiceIcon: {
    fontSize: 12,
  },
  welcomeVoiceText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  btnPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  miniStatsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 4,
  },
  miniStat: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    alignItems: "center",
    borderWidth: 1.5,
    borderBottomWidth: 3,
    minWidth: 48,
  },
  miniStatStars: {
    backgroundColor: "#FFF8E1",
    borderColor: "#FFE082",
    borderBottomColor: "#FFA000",
  },
  miniStatDone: {
    backgroundColor: "#E8F5E9",
    borderColor: "#A5D6A7",
    borderBottomColor: "#43A047",
  },
  miniStatTotal: {
    backgroundColor: "#E1F5FE",
    borderColor: "#81D4FA",
    borderBottomColor: "#0288D1",
  },
  miniStatVal: {
    fontSize: 12,
    fontWeight: "900",
    color: "#212121",
  },
  miniStatLbl: {
    fontSize: 8.5,
    fontWeight: "900",
    letterSpacing: 0.3,
  },

  // Category Filter Scroll - Balanced & Clean
  categoryScroll: {
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 2,
    gap: 7,
  },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 2,
    borderBottomWidth: 3.5,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 6,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  catIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  catIcon: {
    fontSize: 12.5,
  },
  catLabel: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.2,
  },
  catLabelActive: {
    color: "#FFFFFF",
  },

  // Dark Mode Overrides
  containerDark: {
    backgroundColor: "#061838",
  },
  welcomeBannerDark: {
    backgroundColor: "#1E1538",
    borderColor: "#48357A",
    borderBottomColor: "#170E30",
    shadowColor: "#000000",
  },
  welcomeBannerTitleDark: {
    color: "#FFFFFF",
  },
  mascotCardDark: {
    backgroundColor: "#1A1434",
    borderColor: "#48357A",
    borderBottomColor: "#170E30",
    shadowColor: "#000000",
  },
  mascotGreetingDark: {
    color: "#E9E4FC",
  },
  mascotSubDark: {
    color: "#B6ACDF",
  },
  miniStatDark: {
    backgroundColor: "#261D47",
    borderColor: "#3E316B",
    borderBottomColor: "#1A1336",
  },
});
