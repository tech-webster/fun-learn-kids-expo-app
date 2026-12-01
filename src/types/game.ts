/**
 * Core domain types for FunLearn Kids.
 *
 * These types are shared by the learning data, persistence layer, audio helpers
 * and (eventually) every screen in the app. They are intentionally serialisable:
 * everything here can be stored in AsyncStorage as JSON without conversion.
 */

/* -------------------------------------------------------------------------- */
/*                                Primitives                                  */
/* -------------------------------------------------------------------------- */

/** Top-level areas of the app. */
export type LearningCategory =
  | 'alphabet'
  | 'numbers'
  | 'vocabulary'
  | 'body-parts'
  | 'rhymes';

/** Mini-games / interactions a level can contain. */
export type ActivityType =
  | 'flashcards'
  | 'listen'
  | 'trace'
  | 'match'
  | 'quiz'
  | 'count'
  | 'spell'
  | 'sing';

/** Relative difficulty of a level. */
export type Difficulty = 'easy' | 'medium' | 'hard';

/** A level awards between zero and three stars. */
export type StarCount = 0 | 1 | 2 | 3;

/** Theme preference for the parent settings screen. */
export type ThemePreference = 'system' | 'light' | 'dark';

/** Where a rhyme comes from / how it is best used. */
export type RhymeType = 'classic' | 'counting' | 'action' | 'alphabet';

/** Vocabulary groups available in the app. */
export type VocabularyCategoryId =
  | 'vegetables'
  | 'fruits'
  | 'flowers'
  | 'animals'
  | 'birds'
  | 'colors'
  | 'everyday-objects';

/* -------------------------------------------------------------------------- */
/*                                  Levels                                    */
/* -------------------------------------------------------------------------- */

/** Static presentation metadata for a top-level learning category. */
export interface LearningCategoryMeta {
  id: LearningCategory;
  title: string;
  subtitle: string;
  description: string;
  emoji: string;
  color: string;
  accentColor: string;
}

/**
 * A single playable level. Levels are static content (see `learningData.ts`);
 * per-child state lives in {@link LevelProgress}.
 */
export interface GameLevel {
  /** Stable identifier, e.g. `alphabet-a-f`. Never reuse or rename. */
  id: string;
  category: LearningCategory;
  /** Short label shown on cards, e.g. "Letters A–F". */
  title: string;
  /** One-line teaser shown under the title. */
  subtitle: string;
  /** Longer description used on the level intro screen. */
  description: string;
  /** Emoji used as the level artwork. */
  icon: string;
  /** Primary brand colour (hex). */
  color: string;
  /** Secondary colour used for gradients / accents (hex). */
  accentColor: string;
  difficulty: Difficulty;
  /** Inclusive age range in years. */
  ageRange: [number, number];
  /** Ordering inside its category; lower comes first. */
  order: number;
  /** Explicit level number (1-10) for UI badges and level progression. */
  levelNumber?: number;
  activities: ActivityType[];
  /** How many learning items the level contains. */
  itemCount: number;
  /** Rough play time, in minutes. */
  estimatedMinutes: number;
  /**
   * Level that must be completed before this one unlocks. `undefined` means the
   * level is available from the start (or is unlocked by its category).
   */
  prerequisiteLevelId?: string;
  /**
   * Key into the learning datasets, e.g. `alphabet:a-f`, `numbers:1-10`,
   * `vocabulary:fruits`, `body-parts:face`, `rhymes:counting`.
   */
  contentKey: string;
  /** Bonus levels do not block progression. */
  isBonus?: boolean;
}

/**
 * A child's progress on a single level. Stars and best score are best-of, not
 * cumulative, so replaying a level can only improve the record.
 */
export interface LevelProgress {
  levelId: string;
  /** Best star rating achieved (0–3). */
  stars: StarCount;
  /** Best score as a percentage (0–100). */
  bestScore: number;
  /** Number of times the level was played. */
  attempts: number;
  /** Total correct answers across all attempts. */
  correctAnswers: number;
  /** Total questions answered across all attempts. */
  totalQuestions: number;
  /** True once the child has finished the level at least once. */
  completed: boolean;
  /** Whether the level is available to play. */
  unlocked: boolean;
  /** ISO timestamp of the most recent play, or `null` if never played. */
  lastPlayedAt: string | null;
  /** ISO timestamp of the first completion, or `null`. */
  completedAt: string | null;
}

/* -------------------------------------------------------------------------- */
/*                                  Stars                                     */
/* -------------------------------------------------------------------------- */

/** Why a star record was created. */
export type StarSource = 'level' | 'quiz' | 'bonus';

/**
 * An immutable ledger entry recording stars earned in one session. The child
 * profile's `starHistory` is an append-only list of these records.
 */
export interface StarRecord {
  /** Unique id for this ledger entry. */
  id: string;
  levelId: string;
  /** Stars earned in this session (0–3). */
  stars: StarCount;
  /** Score achieved in this session (0–100). */
  score: number;
  /** ISO timestamp. */
  earnedAt: string;
  source: StarSource;
}

/* -------------------------------------------------------------------------- */
/*                                  Badges                                    */
/* -------------------------------------------------------------------------- */

/** Machine-checkable condition for awarding a badge. */
export type BadgeRequirement =
  | { type: 'stars'; count: number }
  | { type: 'levels'; count: number }
  | { type: 'perfect-levels'; count: number }
  | { type: 'category'; category: LearningCategory; count: number }
  | { type: 'streak'; days: number };

/** Static definition of an achievement. */
export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  /** `bronze`, `silver` or `gold` — used for styling. */
  tier: 'bronze' | 'silver' | 'gold';
  requirement: BadgeRequirement;
}

/** A badge the child has actually earned. */
export interface BadgeAward {
  badgeId: string;
  /** ISO timestamp. */
  earnedAt: string;
}

/* -------------------------------------------------------------------------- */
/*                                 Profiles                                   */
/* -------------------------------------------------------------------------- */

/** Consecutive-day play streak. */
export interface PlayStreak {
  /** Current consecutive days played. */
  current: number;
  /** Best streak ever achieved. */
  best: number;
  /** `YYYY-MM-DD` of the last day the child played, or `null`. */
  lastActiveDate: string | null;
}

/**
 * Everything the app knows about one child. A future version may support
 * multiple profiles; for now the storage layer keeps a single active profile.
 */
export interface ChildProfile {
  id: string;
  name: string;
  /** Emoji avatar. */
  avatar: string;
  /** Age in years. */
  age: number;
  /** ISO timestamps. */
  createdAt: string;
  lastActiveAt: string;
  /** Sum of best stars across all levels. */
  totalStars: number;
  /** Progress keyed by level id. */
  levelProgress: Record<string, LevelProgress>;
  /** Append-only star ledger, newest last. */
  starHistory: StarRecord[];
  badges: BadgeAward[];
  streak: PlayStreak;
  /** Category the child plays most, or `null` before any play. */
  favoriteCategory: LearningCategory | null;
}

/* -------------------------------------------------------------------------- */
/*                                  Settings                                  */
/* -------------------------------------------------------------------------- */

/**
 * Parent-controlled settings. Persisted independently of progress so a reset
 * of progress does not wipe accessibility / audio preferences.
 */
export interface ParentSettings {
  /** Master switch for sound effects. */
  soundEnabled: boolean;
  /** Background music switch. */
  musicEnabled: boolean;
  /** Text-to-speech switch. */
  speechEnabled: boolean;
  /** TTS rate, 0.5–2.0 (1 is platform default). */
  speechRate: number;
  /** TTS pitch, 0.5–2.0 (1 is platform default). */
  speechPitch: number;
  /** TTS volume, 0–1. */
  speechVolume: number;
  /** Whether to vibrate on interactions (where supported). */
  hapticsEnabled: boolean;
  /** Daily play limit in minutes; `0` means unlimited. */
  dailyLimitMinutes: number;
  /** Optional 4-digit parent gate PIN. */
  parentPin: string | null;
  /** Show helpful hints during activities. */
  showHints: boolean;
  /** Automatically move to the next item after a correct answer. */
  autoAdvance: boolean;
  theme: ThemePreference;
  /** Screen brightness preference from 0.25 (dim) to 1.0 (full brightness). */
  brightness: number;
  /** Honour the OS reduced-motion setting / disable big animations. */
  reducedMotion: boolean;
  /** Content language (only English ships today; supports en-IN). */
  language: 'en' | 'en-IN';
  /** ISO timestamp of the last settings change. */
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/*                              Learning content                              */
/* -------------------------------------------------------------------------- */

/** One letter of the alphabet with its phonics word and artwork. */
export interface AlphabetEntry {
  id: string;
  /** Uppercase letter, e.g. `A`. */
  letter: string;
  /** Lowercase letter, e.g. `a`. */
  lowercase: string;
  /** Phonics word, e.g. `Apple`. */
  word: string;
  /** Emoji artwork for the word. */
  emoji: string;
  /** Spoken letter sound, e.g. `ah`. */
  sound: string;
  /** Simplified phonetic spelling, e.g. `AY`. */
  phonetic: string;
  /** Read-aloud sentence, e.g. `A is for Apple.` */
  sentence: string;
}

/** One number from 1 to 100, with its English name and counting visual. */
export interface NumberEntry {
  id: string;
  value: number;
  /** English word, e.g. `twenty-one`. */
  word: string;
  /** English ordinal, e.g. `twenty-first`. */
  ordinal: string;
  /** Emoji representing the number as a group (or `💯` for 100). */
  emoji: string;
  /** Visual counting aid, e.g. `🍎🍎🍎`. */
  countingEmoji: string;
  /** Child-friendly description of the grouping, e.g. `2 tens and 1 one`. */
  groupDescription: string;
}

/** One vocabulary word. */
export interface VocabularyItem {
  id: string;
  name: string;
  emoji: string;
  category: VocabularyCategoryId;
  /** Uppercase letters for spelling activities, e.g. `['C','A','T']`. */
  spelling: string[];
  /** Read-aloud fun fact shown on the detail card. */
  funFact: string;
  /** Hex colour for colour words; omitted for other categories. */
  colorHex?: string;
  /** Optional onomatopoeia, e.g. `Moo!` for a cow. */
  sound?: string;
}

/** Static metadata for a vocabulary group. */
export interface VocabularyCategory {
  id: VocabularyCategoryId;
  name: string;
  emoji: string;
  description: string;
  color: string;
  itemIds: string[];
}

/** One body part with a child-friendly definition. */
export interface BodyPartEntry {
  id: string;
  name: string;
  emoji: string;
  /** Uppercase letters for spelling activities. */
  spelling: string[];
  /** Simple explanation a four-year-old can understand. */
  definition: string;
  /** Read-aloud fun fact. */
  funFact: string;
}

/** One nursery rhyme or counting song. */
export interface RhymeEntry {
  id: string;
  title: string;
  emoji: string;
  type: RhymeType;
  /** Full lyrics, one line per array item. */
  lines: string[];
  /** Suggested actions for grown-ups, one per line or general notes. */
  actions: string[];
  /** Approximate sing-along duration in seconds. */
  durationSeconds: number;
}

/* -------------------------------------------------------------------------- */
/*                              Runtime helpers                               */
/* -------------------------------------------------------------------------- */

/** Input accepted by `recordLevelResult` in the storage layer. */
export interface LevelResult {
  levelId: string;
  stars: StarCount;
  /** Score for this attempt, 0–100. */
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  /** Defaults to `true` when at least one star was earned. */
  completed?: boolean;
  /** Level to unlock when this attempt is completed. */
  nextLevelId?: string;
  source?: StarSource;
}

/** Summary returned after recording a level attempt. */
export interface LevelCompletion {
  progress: LevelProgress;
  previousStars: StarCount;
  /** Stars added to the child's total (best-of, so often `0`). */
  starsGained: StarCount;
  totalStars: number;
  isNewBest: boolean;
  /** Levels that became available as a result of this attempt. */
  unlockedLevelIds: string[];
  completedAt: string;
}
