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

    // Listen for when intro screen closes and user enters Home Page
    const unsubscribeIntro = subscribeIntroState((introActive) => {
      if (!introActive) {
        setTimeout(() => {
          triggerHomeWelcome();
        }, 1100);
      }
    });

    // If intro screen is not active on mount, attempt home page greeting
    let timer: any = null;
    if (!isIntroActive()) {
      timer = setTimeout(() => {
        triggerHomeWelcome();
      }, 400);
    }

    // Attach one-time global user-gesture listeners on web to guarantee immediate playback
    // on the very first touch/click by the child on the home page if browser autoplay policy blocked mount attempt
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      typeof window.addEventListener === "function"
    ) {
      const onFirstTouch = () => {
        if (!isIntroActive()) {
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
        if (timer) clearTimeout(timer);
        unsubscribeIntro();
        cleanupListeners();
      };
    }

    return () => {
      if (timer) clearTimeout(timer);
      unsubscribeIntro();
    };
  }, [loading, profile, triggerHomeWelcome]);

  /* -------------------------------------------------------------------------- */
  /*                               Level Handling                               */
  /* -------------------------------------------------------------------------- */
  const handleLevelPress = (level: GameLevel) => {
    // Stop any home page greeting speech before entering game level
    void stopSpeaking();

    // Verify level is actually unlocked before launching
    const isLevel1 = level.id === "level-1" || !level.prerequisiteLevelId;
    const prereq = level.prerequisiteLevelId
      ? levelProgress[level.prerequisiteLevelId]
      : null;
    const isPrereqDone =
      !level.prerequisiteLevelId ||
      (!!prereq && (prereq.completed === true || (prereq.stars ?? 0) > 0));
    const isUnlocked = isLevel1 || isPrereqDone;

    if (!isUnlocked) {
      void playSound("tap");
      const currentLvl = level.order || level.levelNumber || 1;
      const prevLvl = currentLvl - 1;
      void speak(
        `Level ${currentLvl} is locked! Complete Level ${prevLvl} to unlock.`,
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

    // Find next level in sequence
    const currentIndex = GAME_LEVELS.findIndex((l) => l.id === level.id);
    const nextLevel =
      currentIndex >= 0 && currentIndex < GAME_LEVELS.length - 1
        ? GAME_LEVELS[currentIndex + 1]
        : undefined;

    // Every level follows the same progression rule: completing the previous level unlocks the next
    const shouldUnlockNext = stars > 0;

    // Record attempt & unlocks in storage
    const completion = await recordLevelResult({
      levelId: level.id,
      stars,
      score,
      correctAnswers: Math.round((score / 100) * 10),
      totalQuestions: 10,
      nextLevelId: shouldUnlockNext ? nextLevel?.id : undefined,
    });

    // Update local state
    setLevelProgress(
      completion.progress
        ? {
            ...levelProgress,
            [level.id]: completion.progress,
            ...(shouldUnlockNext &&
              nextLevel && {
                [nextLevel.id]: {
                  ...(levelProgress[nextLevel.id] || {
                    levelId: nextLevel.id,
                    stars: 0,
                    bestScore: 0,
                    attempts: 0,
                    correctAnswers: 0,
                    totalQuestions: 0,
                    completed: false,
                    lastPlayedAt: null,
                    completedAt: null,
                  }),
                  unlocked: true,
                },
              }),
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
    if (!lastFinishedLevel) return;

    const currentIndex = GAME_LEVELS.findIndex(
      (l) => l.id === lastFinishedLevel.id,
    );
    if (currentIndex >= 0 && currentIndex < GAME_LEVELS.length - 1) {
      const nextLevel = GAME_LEVELS[currentIndex + 1];
      if (nextLevel) {
        setActiveLevel(nextLevel);
        setPlayerVisible(true);
      }
    }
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
      {/* Cheerful Home Page Welcome Adventure Banner */}
      <Pressable
        style={({ pressed }) => [
          styles.welcomeBanner,
          isDark && styles.welcomeBannerDark,
          pressed && styles.btnPressed,
        ]}
        onPress={() => {
          setMascotMood("cheering");
          unlockAudioContext();
          void playWelcomeAdventureGreeting();
        }}
        accessibilityRole="button"
        accessibilityLabel="Welcome banner, tap to hear greeting"
      >
        <View style={styles.welcomeBannerIconWrap}>
          <Text style={styles.welcomeBannerEmoji}>🌈</Text>
        </View>
        <View style={styles.welcomeBannerTextWrap}>
          <View style={styles.welcomeTagRow}>
            <Text style={styles.welcomeTagText}>⭐ ADVENTURE ISLAND ⭐</Text>
          </View>
          <Text
            style={[
              styles.welcomeBannerTitle,
              isDark && styles.welcomeBannerTitleDark,
            ]}
          >
            Kids Learning Quest! 🎉
          </Text>
          <Text style={styles.welcomeBannerSub}>
            Play fun levels, learn ABCs & 123s, and collect stars!
          </Text>
        </View>
        <View style={styles.welcomeBannerBadge}>
          <Text style={styles.welcomeBannerBadgeIcon}>🔊</Text>
        </View>
      </Pressable>

      {/* Mascot Card */}
      <View style={[styles.mascotCard, isDark && styles.mascotCardDark]}>
        <View style={styles.mascotWrap}>
          <View style={styles.mascotRainbowGlow} />
          <View style={styles.mascotRingBackdrop} />
          <Mascot
            expression={mascotMood}
            size={138}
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
        hasNext={
          !!lastFinishedLevel &&
          GAME_LEVELS.findIndex((l) => l.id === lastFinishedLevel.id) <
            GAME_LEVELS.length - 1
        }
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
    backgroundColor: "#7B2FFF", // Deep vibrant electric purple for ultra-kid-friendly feel
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#7B2FFF",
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
    paddingBottom: 12,
    gap: 12,
  },
  greetingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  childPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#F2D7B3",
    shadowColor: "#4A3421",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  childAvatar: {
    fontSize: 20,
  },
  childName: {
    fontSize: 15,
    fontWeight: "900",
    color: "#4A3421",
    maxWidth: 130,
  },
  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFF2D9",
    borderColor: "#FFA726",
    borderWidth: 2,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  streakFire: {
    fontSize: 16,
  },
  streakText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#E65100",
  },

  // Welcome Island Banner
  welcomeBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FF6EC7",
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: "#FF80AB",
    borderBottomWidth: 4.5,
    borderBottomColor: "#E040FB",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    shadowColor: "#E040FB",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  welcomeBannerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.6)",
  },
  welcomeBannerEmoji: {
    fontSize: 24,
  },
  welcomeBannerTextWrap: {
    flex: 1,
    gap: 2,
  },
  welcomeTagRow: {
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
  },
  welcomeTagText: {
    fontSize: 8.5,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.8,
  },
  welcomeBannerTitle: {
    fontSize: 15.5,
    fontWeight: "900",
    color: "#FFFFFF",
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  welcomeBannerSub: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "rgba(255,255,255,0.9)",
  },
  welcomeBannerBadge: {
    backgroundColor: "#FFD600",
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    borderBottomWidth: 3.5,
    borderBottomColor: "#FF9100",
    shadowColor: "#FF9100",
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  welcomeBannerBadgeIcon: {
    fontSize: 18,
  },

  // Mascot Explorer Card
  mascotCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 26,
    borderWidth: 3.5,
    borderColor: "#FF6EC7",
    borderBottomWidth: 5,
    borderBottomColor: "#E040FB",
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: "#E040FB",
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 7,
  },
  mascotWrap: {
    width: 128,
    height: 128,
    alignItems: "center",
    justifyContent: "center",
  },
  mascotRainbowGlow: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#FF6EC7",
    opacity: 0.18,
  },
  mascotRingBackdrop: {
    position: "absolute",
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: "#FFF8E1",
    borderWidth: 3,
    borderColor: "#FF6EC7",
    borderStyle: "dashed",
  },
  mascotTextColumn: {
    flex: 1,
    paddingLeft: 8,
    gap: 3,
  },
  mascotHeaderBadge: {
    backgroundColor: "#F3E5F5",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    alignSelf: "flex-start",
    borderWidth: 1.5,
    borderColor: "#E040FB",
  },
  mascotHeaderBadgeText: {
    fontSize: 9,
    fontWeight: "900",
    color: "#7B2FFF",
    letterSpacing: 0.6,
  },
  mascotGreeting: {
    fontSize: 17,
    fontWeight: "900",
    color: "#7B2FFF",
  },
  mascotSub: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6D4C41",
    lineHeight: 16,
  },
  welcomeVoiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: "#E040FB",
    borderColor: "#F8BBD0",
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderBottomColor: "#7B2FFF",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 4,
    shadowColor: "#7B2FFF",
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  welcomeVoiceIcon: {
    fontSize: 13,
  },
  welcomeVoiceText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  btnPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  miniStatsRow: {
    flexDirection: "row",
    gap: 7,
    marginTop: 6,
  },
  miniStat: {
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 5,
    alignItems: "center",
    borderWidth: 2,
    borderBottomWidth: 3.5,
    minWidth: 54,
  },
  miniStatStars: {
    backgroundColor: "#FFFDE7",
    borderColor: "#FFF176",
    borderBottomColor: "#FBC02D",
  },
  miniStatDone: {
    backgroundColor: "#E8F8F5",
    borderColor: "#A7F3D0",
    borderBottomColor: "#34D399",
  },
  miniStatTotal: {
    backgroundColor: "#E1F5FE",
    borderColor: "#81D4FA",
    borderBottomColor: "#29B6F6",
  },
  miniStatVal: {
    fontSize: 13.5,
    fontWeight: "900",
    color: "#212121",
  },
  miniStatLbl: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.4,
  },

  // Category Filter Scroll
  categoryScroll: {
    paddingHorizontal: 4,
    paddingVertical: 6,
    gap: 8,
  },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingVertical: 7,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  catIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  catIcon: {
    fontSize: 14,
  },
  catLabel: {
    fontSize: 13.5,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
  catLabelActive: {
    color: "#FFFFFF",
  },

  // Dark Mode Overrides
  containerDark: {
    backgroundColor: "#0D0A1C",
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
