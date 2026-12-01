/**
 * Persistence for FunLearn Kids.
 *
 * A single versioned document is stored in AsyncStorage. Reads are cached in
 * memory and all writes are serialised through a promise chain so rapid taps
 * can never interleave and corrupt state. Corrupt or partially-written data is
 * normalised back to a valid shape instead of crashing the app.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type {
  BadgeAward,
  ChildProfile,
  LearningCategory,
  LevelCompletion,
  LevelProgress,
  LevelResult,
  ParentSettings,
  PlayStreak,
  StarCount,
  StarRecord,
} from '@/types/game';

/* -------------------------------------------------------------------------- */
/*                                  Constants                                 */
/* -------------------------------------------------------------------------- */

const SCHEMA_VERSION = 3;
const STORAGE_KEY = `@funlearnkids/v${SCHEMA_VERSION}/app-state`;
const MAX_STAR_HISTORY = 500;
const DEFAULT_AVATAR = '🦊';
const DEFAULT_CHILD_NAME = 'Little Learner';
const DEFAULT_CHILD_AGE = 4;

/** Exposed for debugging / tests. */
export const STORAGE_KEYS = {
  appState: STORAGE_KEY,
  schemaVersion: SCHEMA_VERSION,
} as const;

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

/** The complete persisted document. */
export interface PersistedAppState {
  version: number;
  profile: ChildProfile;
  settings: ParentSettings;
  /** ISO timestamp of the last write. */
  updatedAt: string;
}

/** Optional seed values when creating the very first profile. */
export interface ProfileSeed {
  name?: string;
  avatar?: string;
  age?: number;
}

/** Fields a parent/child may edit on the profile. */
export type ChildProfilePatch = Partial<
  Pick<ChildProfile, 'name' | 'avatar' | 'age' | 'favoriteCategory'>
>;

/** Options for `syncLevels`. */
export interface SyncLevelsOptions {
  /** Unlock the first level in the list. Defaults to `true`. */
  unlockFirst?: boolean;
  /** Unlock every supplied level. Defaults to `false`. */
  unlockAll?: boolean;
  /** Specific level ids that should be unlocked (in addition to the above). */
  unlockIds?: string[];
}

/** Minimal level shape needed to initialise progress records. */
export interface LevelSeed {
  id: string;
  prerequisiteLevelId?: string;
}

/** High-level numbers for home/dashboard screens. */
export interface ProgressSummary {
  totalStars: number;
  completedLevels: number;
  perfectLevels: number;
  totalAttempts: number;
  currentStreak: number;
  bestStreak: number;
  badgeCount: number;
}

/* -------------------------------------------------------------------------- */
/*                                  Defaults                                  */
/* -------------------------------------------------------------------------- */

/** Default parent settings, also used when stored settings are corrupt. */
export function createDefaultSettings(): ParentSettings {
  return {
    soundEnabled: true,
    musicEnabled: true,
    speechEnabled: true,
    speechRate: 0.96,
    speechPitch: 1.05,
    speechVolume: 1,
    hapticsEnabled: true,
    dailyLimitMinutes: 0,
    parentPin: null,
    showHints: true,
    autoAdvance: true,
    theme: 'system',
    brightness: 1,
    reducedMotion: false,
    language: 'en-IN',
    updatedAt: new Date().toISOString(),
  };
}

/** Create a fresh child profile, optionally seeded with a name/avatar/age. */
export function createDefaultProfile(seed: ProfileSeed = {}): ChildProfile {
  const timestamp = new Date().toISOString();
  return {
    id: generateId('child'),
    name: seed.name?.trim() || DEFAULT_CHILD_NAME,
    avatar: seed.avatar || DEFAULT_AVATAR,
    age: Math.min(12, Math.max(1, Math.round(seed.age ?? DEFAULT_CHILD_AGE))),
    createdAt: timestamp,
    lastActiveAt: timestamp,
    totalStars: 0,
    levelProgress: {},
    starHistory: [],
    badges: [],
    streak: { current: 0, best: 0, lastActiveDate: null },
    favoriteCategory: null,
  };
}

/** Create a fresh document with optional profile seed values. */
export function createDefaultState(seed: ProfileSeed = {}): PersistedAppState {
  return {
    version: SCHEMA_VERSION,
    profile: createDefaultProfile(seed),
    settings: createDefaultSettings(),
    updatedAt: new Date().toISOString(),
  };
}

/** Default progress record for a level. */
export function createLevelProgress(levelId: string, unlocked = false): LevelProgress {
  return {
    levelId,
    stars: 0,
    bestScore: 0,
    attempts: 0,
    correctAnswers: 0,
    totalQuestions: 0,
    completed: false,
    unlocked,
    lastPlayedAt: null,
    completedAt: null,
  };
}

/* -------------------------------------------------------------------------- */
/*                              Small utilities                               */
/* -------------------------------------------------------------------------- */

function nowIso(): string {
  return new Date().toISOString();
}

function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

function clampInteger(value: unknown, min: number, max: number, fallback: number): number {
  return Math.round(clampNumber(value, min, max, fallback));
}

function normalizeStarCount(value: unknown): StarCount {
  const stars = clampInteger(value, 0, 3, 0);
  return stars as StarCount;
}

function normalizeScore(value: unknown): number {
  return clampNumber(value, 0, 100, 0);
}

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isoOr(value: unknown, fallback: string): string {
  return isIsoDate(value) ? value : fallback;
}

function isoOrNull(value: unknown): string | null {
  return isIsoDate(value) ? value : null;
}

function isLearningCategory(value: unknown): value is LearningCategory {
  return (
    value === 'alphabet' ||
    value === 'numbers' ||
    value === 'vocabulary' ||
    value === 'body-parts' ||
    value === 'rhymes'
  );
}

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function sumStars(progress: Record<string, LevelProgress>): number {
  return Object.values(progress).reduce((total, entry) => total + entry.stars, 0);
}

function warn(context: string, error: unknown): void {
  if (__DEV__) {
    console.warn(`[funlearnkids/storage] ${context}`, error);
  }
}

/* -------------------------------------------------------------------------- */
/*                                Normalisation                               */
/* -------------------------------------------------------------------------- */

function normalizeLevelProgress(value: unknown, levelId: string): LevelProgress | null {
  if (!isRecord(value)) {
    return null;
  }
  const stars = normalizeStarCount(value.stars);
  const completed = value.completed === true || stars > 0;
  return {
    levelId: typeof value.levelId === 'string' && value.levelId ? value.levelId : levelId,
    stars,
    bestScore: normalizeScore(value.bestScore),
    attempts: clampInteger(value.attempts, 0, 100_000, 0),
    correctAnswers: clampInteger(value.correctAnswers, 0, 1_000_000, 0),
    totalQuestions: clampInteger(value.totalQuestions, 0, 1_000_000, 0),
    completed,
    unlocked: levelId === 'level-1' ? true : (completed ? true : value.unlocked === true),
    lastPlayedAt: isoOrNull(value.lastPlayedAt),
    completedAt: isoOrNull(value.completedAt),
  };
}

function normalizeStarRecord(value: unknown): StarRecord | null {
  if (!isRecord(value) || typeof value.levelId !== 'string') {
    return null;
  }
  return {
    id: typeof value.id === 'string' && value.id ? value.id : generateId('star'),
    levelId: value.levelId,
    stars: normalizeStarCount(value.stars),
    score: normalizeScore(value.score),
    earnedAt: isoOr(value.earnedAt, nowIso()),
    source:
      value.source === 'quiz' || value.source === 'bonus' || value.source === 'level'
        ? value.source
        : 'level',
  };
}

function normalizeBadgeAward(value: unknown): BadgeAward | null {
  if (!isRecord(value) || typeof value.badgeId !== 'string' || !value.badgeId) {
    return null;
  }
  return {
    badgeId: value.badgeId,
    earnedAt: isoOr(value.earnedAt, nowIso()),
  };
}

function normalizeStreak(value: unknown): PlayStreak {
  if (!isRecord(value)) {
    return { current: 0, best: 0, lastActiveDate: null };
  }
  const current = clampInteger(value.current, 0, 100_000, 0);
  const best = clampInteger(value.best, 0, 100_000, current);
  const lastActiveDate =
    typeof value.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.lastActiveDate)
      ? value.lastActiveDate
      : null;
  return { current, best: Math.max(best, current), lastActiveDate };
}

function normalizeProfile(value: unknown): ChildProfile {
  const fallback = createDefaultProfile();
  if (!isRecord(value)) {
    return fallback;
  }

  const levelProgress: Record<string, LevelProgress> = {};
  if (isRecord(value.levelProgress)) {
    for (const [levelId, raw] of Object.entries(value.levelProgress)) {
      const progress = normalizeLevelProgress(raw, levelId);
      if (progress) {
        levelProgress[levelId] = progress;
      }
    }
  }

  const starHistory = Array.isArray(value.starHistory)
    ? value.starHistory
        .map(normalizeStarRecord)
        .filter(isDefined)
        .slice(-MAX_STAR_HISTORY)
    : [];

  const badges = Array.isArray(value.badges)
    ? value.badges.map(normalizeBadgeAward).filter(isDefined)
    : [];

  return {
    id: typeof value.id === 'string' && value.id ? value.id : fallback.id,
    name:
      typeof value.name === 'string' && value.name.trim()
        ? value.name.trim().slice(0, 40)
        : fallback.name,
    avatar:
      typeof value.avatar === 'string' && value.avatar.trim()
        ? value.avatar.trim().slice(0, 8)
        : fallback.avatar,
    age: clampInteger(value.age, 1, 12, fallback.age),
    createdAt: isoOr(value.createdAt, fallback.createdAt),
    lastActiveAt: isoOr(value.lastActiveAt, fallback.lastActiveAt),
    // Progress is the source of truth for the star total.
    totalStars: sumStars(levelProgress),
    levelProgress,
    starHistory,
    badges,
    streak: normalizeStreak(value.streak),
    favoriteCategory: isLearningCategory(value.favoriteCategory)
      ? value.favoriteCategory
      : null,
  };
}

function normalizeSettings(value: unknown): ParentSettings {
  const fallback = createDefaultSettings();
  if (!isRecord(value)) {
    return fallback;
  }
  const theme =
    value.theme === 'light' || value.theme === 'dark' || value.theme === 'system'
      ? value.theme
      : fallback.theme;
  const parentPin =
    typeof value.parentPin === 'string' && /^\d{4}$/.test(value.parentPin)
      ? value.parentPin
      : null;

  return {
    soundEnabled:
      typeof value.soundEnabled === 'boolean' ? value.soundEnabled : fallback.soundEnabled,
    musicEnabled:
      typeof value.musicEnabled === 'boolean' ? value.musicEnabled : fallback.musicEnabled,
    speechEnabled:
      typeof value.speechEnabled === 'boolean' ? value.speechEnabled : fallback.speechEnabled,
    speechRate: clampNumber(value.speechRate, 0.5, 2, fallback.speechRate),
    speechPitch: clampNumber(value.speechPitch, 0.5, 2, fallback.speechPitch),
    speechVolume: clampNumber(value.speechVolume, 0, 1, fallback.speechVolume),
    hapticsEnabled:
      typeof value.hapticsEnabled === 'boolean'
        ? value.hapticsEnabled
        : fallback.hapticsEnabled,
    dailyLimitMinutes: clampInteger(value.dailyLimitMinutes, 0, 240, 0),
    parentPin,
    showHints: typeof value.showHints === 'boolean' ? value.showHints : fallback.showHints,
    autoAdvance:
      typeof value.autoAdvance === 'boolean' ? value.autoAdvance : fallback.autoAdvance,
    theme,
    brightness: clampNumber(value.brightness, 0.25, 1, fallback.brightness),
    reducedMotion:
      typeof value.reducedMotion === 'boolean'
        ? value.reducedMotion
        : fallback.reducedMotion,
    language: 'en',
    updatedAt: isoOr(value.updatedAt, fallback.updatedAt),
  };
}

function normalizeState(value: unknown): PersistedAppState {
  if (!isRecord(value)) {
    return createDefaultState();
  }
  return {
    version: SCHEMA_VERSION,
    profile: normalizeProfile(value.profile),
    settings: normalizeSettings(value.settings),
    updatedAt: isoOr(value.updatedAt, nowIso()),
  };
}

function cloneState(state: PersistedAppState): PersistedAppState {
  return JSON.parse(JSON.stringify(state)) as PersistedAppState;
}

/* -------------------------------------------------------------------------- */
/*                              Storage plumbing                              */
/* -------------------------------------------------------------------------- */

let cachedState: PersistedAppState | null = null;
let inFlightLoad: Promise<PersistedAppState> | null = null;
let writeChain: Promise<void> = Promise.resolve();
let mutationChain: Promise<unknown> = Promise.resolve();
const memoryFallback = new Map<string, string>();

/** Serialise read-modify-write operations so concurrent updates cannot race. */
function enqueueMutation<T>(task: () => Promise<T>): Promise<T> {
  const run = mutationChain.then(task, task);
  mutationChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function readRaw(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(STORAGE_KEY);
  } catch (error) {
    warn('Failed to read from AsyncStorage; using in-memory fallback.', error);
    return memoryFallback.get(STORAGE_KEY) ?? null;
  }
}

function writeRaw(payload: string): Promise<void> {
  // Always keep the latest payload in memory so the current session keeps
  // working even if the device storage is unavailable.
  memoryFallback.set(STORAGE_KEY, payload);
  const write = writeChain.then(async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, payload);
    } catch (error) {
      warn('Failed to persist app state to AsyncStorage.', error);
    }
  });
  writeChain = write;
  return write;
}

function safeParse(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch (error) {
    warn('Stored state is not valid JSON; starting from defaults.', error);
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/*                              Public API: state                             */
/* -------------------------------------------------------------------------- */

/** Load (and cache) the persisted document, creating defaults on first run. */
export async function loadAppState(): Promise<PersistedAppState> {
  if (cachedState) {
    return cachedState;
  }
  if (inFlightLoad) {
    return inFlightLoad;
  }

  const promise = (async () => {
    const raw = await readRaw();
    const parsed = raw ? safeParse(raw) : null;
    const state = normalizeState(parsed);
    cachedState = state;
    return state;
  })();

  inFlightLoad = promise;
  try {
    return await promise;
  } finally {
    if (inFlightLoad === promise) {
      inFlightLoad = null;
    }
  }
}

/**
 * Initialise storage. Safe to call multiple times (for example from a root
 * layout) — it simply resolves the cached state.
 */
export async function initializeStorage(): Promise<PersistedAppState> {
  return loadAppState();
}

/** Replace the whole document. Intended for migrations/tests. */
export async function saveAppState(state: PersistedAppState): Promise<PersistedAppState> {
  return enqueueMutation(async () => {
    const next = normalizeState({ ...state, updatedAt: nowIso() });
    cachedState = next;
    await writeRaw(JSON.stringify(next));
    return next;
  });
}

/** Apply a mutation atomically and persist the result. */
async function updateState(
  mutate: (draft: PersistedAppState) => void,
): Promise<PersistedAppState> {
  return enqueueMutation(async () => {
    const current = await loadAppState();
    const draft = cloneState(current);
    mutate(draft);
    draft.version = SCHEMA_VERSION;
    draft.updatedAt = nowIso();
    // Re-normalise so mutations cannot introduce invalid values.
    const next = normalizeState(draft);
    next.profile.totalStars = sumStars(next.profile.levelProgress);
    cachedState = next;
    await writeRaw(JSON.stringify(next));
    return next;
  });
}

/* -------------------------------------------------------------------------- */
/*                              Public API: profile                           */
/* -------------------------------------------------------------------------- */

export async function getChildProfile(): Promise<ChildProfile> {
  const state = await loadAppState();
  return state.profile;
}

/** Replace the profile, preserving a valid shape. */
export async function saveChildProfile(profile: ChildProfile): Promise<ChildProfile> {
  const state = await updateState((draft) => {
    draft.profile = profile;
  });
  return state.profile;
}

/** Update editable profile fields. */
export async function updateChildProfile(patch: ChildProfilePatch): Promise<ChildProfile> {
  const state = await updateState((draft) => {
    draft.profile = { ...draft.profile, ...patch };
    draft.profile.lastActiveAt = nowIso();
  });
  return state.profile;
}

/** Mark the profile as active today and advance the play streak. */
export async function touchDailyStreak(): Promise<PlayStreak> {
  let streak: PlayStreak | null = null;
  await updateState((draft) => {
    draft.profile.streak = advanceStreak(draft.profile.streak, new Date());
    draft.profile.lastActiveAt = nowIso();
    streak = draft.profile.streak;
  });
  return streak ?? (await getChildProfile()).streak;
}

function advanceStreak(streak: PlayStreak, now: Date): PlayStreak {
  const today = localDateKey(now);
  if (streak.lastActiveDate === today) {
    return streak;
  }
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = localDateKey(yesterdayDate);
  const current = streak.lastActiveDate === yesterday ? streak.current + 1 : 1;
  return {
    current,
    best: Math.max(streak.best, current),
    lastActiveDate: today,
  };
}

/* -------------------------------------------------------------------------- */
/*                              Public API: levels                            */
/* -------------------------------------------------------------------------- */

/** Create missing progress records for the supplied levels. */
export async function syncLevels(
  levelIds: string[],
  options: SyncLevelsOptions = {},
): Promise<Record<string, LevelProgress>> {
  const { unlockFirst = true, unlockAll = false, unlockIds = [] } = options;
  const explicitUnlocks = new Set(unlockIds);
  let progress: Record<string, LevelProgress> = {};
  await updateState((draft) => {
    levelIds.forEach((levelId, index) => {
      const shouldUnlock =
        unlockAll || explicitUnlocks.has(levelId) || (unlockFirst && index === 0);
      const existing = draft.profile.levelProgress[levelId];
      if (!existing) {
        draft.profile.levelProgress[levelId] = createLevelProgress(levelId, shouldUnlock);
      } else if (shouldUnlock && !existing.unlocked) {
        draft.profile.levelProgress[levelId] = { ...existing, unlocked: true };
      }
    });
    progress = draft.profile.levelProgress;
  });
  return progress;
}

/**
 * Initialise progress for the full level map, unlocking the first level of each
 * category (levels without a prerequisite) and leaving the rest locked.
 *
 * This is the recommended way to bootstrap the app:
 * `await syncGameLevels(GAME_LEVELS);`
 */
export async function syncGameLevels(
  levels: LevelSeed[],
): Promise<Record<string, LevelProgress>> {
  let progress: Record<string, LevelProgress> = {};
  await updateState((draft) => {
    for (let i = 0; i < levels.length; i++) {
      const level = levels[i];
      const existing = draft.profile.levelProgress[level.id];
      let shouldUnlock = false;

      if (i === 0 || !level.prerequisiteLevelId || level.id === 'level-1') {
        // Level 1: always unlocked by default
        shouldUnlock = true;
      } else {
        // Next level unlocks only after completing the previous level
        const prereqId = level.prerequisiteLevelId || levels[i - 1]?.id;
        const prereq = prereqId ? draft.profile.levelProgress[prereqId] : null;
        shouldUnlock = !!prereq && (prereq.completed === true || (prereq.stars ?? 0) > 0);
      }

      const isCompleted = !!existing && (existing.completed === true || (existing.stars ?? 0) > 0);
      const isUnlocked = shouldUnlock || isCompleted;

      if (!existing) {
        draft.profile.levelProgress[level.id] = createLevelProgress(level.id, isUnlocked);
      } else {
        draft.profile.levelProgress[level.id] = {
          ...existing,
          completed: isCompleted,
          unlocked: isUnlocked,
          stars: isCompleted ? existing.stars : 0,
        };
      }
    }
    progress = draft.profile.levelProgress;
  });
  return progress;
}

/** Ids of every level that is currently unlocked. */
export async function getUnlockedLevelIds(): Promise<string[]> {
  const profile = await getChildProfile();
  return Object.values(profile.levelProgress)
    .filter((entry) => entry.unlocked)
    .map((entry) => entry.levelId);
}

export async function getLevelProgress(levelId: string): Promise<LevelProgress | null> {
  const profile = await getChildProfile();
  return profile.levelProgress[levelId] ?? null;
}

/** Unlock a level if it is not already available. */
export async function unlockLevel(levelId: string): Promise<LevelProgress> {
  let progress: LevelProgress | null = null;
  await updateState((draft) => {
    const existing = draft.profile.levelProgress[levelId];
    const next = existing
      ? { ...existing, unlocked: true }
      : createLevelProgress(levelId, true);
    draft.profile.levelProgress[levelId] = next;
    progress = next;
  });
  return progress ?? createLevelProgress(levelId, true);
}

export async function isLevelUnlocked(levelId: string): Promise<boolean> {
  const progress = await getLevelProgress(levelId);
  return progress?.unlocked ?? false;
}

/**
 * Record the outcome of one level attempt.
 *
 * Stars and best score are best-of; attempts and answer counts accumulate.
 * Earning stars appends to the ledger, and completing a level can unlock the
 * next one.
 */
export async function recordLevelResult(result: LevelResult): Promise<LevelCompletion> {
  const stars = normalizeStarCount(result.stars);
  const score = normalizeScore(result.score);
  let completion: LevelCompletion | null = null;

  await updateState((draft) => {
    const profile = draft.profile;
    const previous = profile.levelProgress[result.levelId] ?? createLevelProgress(result.levelId, true);
    const previousStars = previous.stars;
    const isNewBest = stars > previousStars;
    const completed = result.completed ?? stars > 0;
    const completedAt = nowIso();

    const nextProgress: LevelProgress = {
      ...previous,
      stars: isNewBest ? stars : previousStars,
      bestScore: Math.max(previous.bestScore, score),
      attempts: previous.attempts + 1,
      correctAnswers: previous.correctAnswers + Math.max(0, result.correctAnswers),
      totalQuestions: previous.totalQuestions + Math.max(0, result.totalQuestions),
      completed: previous.completed || completed,
      unlocked: true,
      lastPlayedAt: completedAt,
      completedAt: previous.completedAt ?? (completed ? completedAt : null),
    };
    profile.levelProgress[result.levelId] = nextProgress;

    const starsGained = (nextProgress.stars - previousStars) as StarCount;

    if (starsGained > 0) {
      profile.starHistory = [
        ...profile.starHistory,
        {
          id: generateId('star'),
          levelId: result.levelId,
          stars: starsGained,
          score,
          earnedAt: completedAt,
          source: result.source ?? 'level',
        },
      ].slice(-MAX_STAR_HISTORY);
    }

    profile.streak = advanceStreak(profile.streak, new Date(completedAt));
    profile.lastActiveAt = completedAt;
    profile.totalStars = sumStars(profile.levelProgress);

    const unlockedLevelIds: string[] = [];
    if (completed && result.nextLevelId) {
      const nextExisting = profile.levelProgress[result.nextLevelId];
      if (!nextExisting || !nextExisting.unlocked) {
        profile.levelProgress[result.nextLevelId] = nextExisting
          ? { ...nextExisting, unlocked: true }
          : createLevelProgress(result.nextLevelId, true);
        unlockedLevelIds.push(result.nextLevelId);
      }
    }

    completion = {
      progress: nextProgress,
      previousStars,
      starsGained,
      totalStars: sumStars(profile.levelProgress),
      isNewBest,
      unlockedLevelIds,
      completedAt,
    };
  });

  if (!completion) {
    throw new Error(`Failed to record result for level "${result.levelId}".`);
  }
  return completion;
}

/* -------------------------------------------------------------------------- */
/*                              Public API: settings                          */
/* -------------------------------------------------------------------------- */

export async function getSettings(): Promise<ParentSettings> {
  const state = await loadAppState();
  return state.settings;
}

export async function updateSettings(
  patch: Partial<ParentSettings>,
): Promise<ParentSettings> {
  const state = await updateState((draft) => {
    draft.settings = { ...draft.settings, ...patch, updatedAt: nowIso() };
  });
  return state.settings;
}

/** Restore the default parent settings, keeping progress untouched. */
export async function resetSettings(): Promise<ParentSettings> {
  const state = await updateState((draft) => {
    draft.settings = createDefaultSettings();
  });
  return state.settings;
}

/* -------------------------------------------------------------------------- */
/*                              Public API: badges                            */
/* -------------------------------------------------------------------------- */

export async function getBadges(): Promise<BadgeAward[]> {
  const profile = await getChildProfile();
  return profile.badges;
}

/** Award a badge once. Returns the new award, or `null` if already earned. */
export async function awardBadge(badgeId: string): Promise<BadgeAward | null> {
  let award: BadgeAward | null = null;
  await updateState((draft) => {
    if (draft.profile.badges.some((entry) => entry.badgeId === badgeId)) {
      return;
    }
    award = { badgeId, earnedAt: nowIso() };
    draft.profile.badges = [...draft.profile.badges, award];
  });
  return award;
}

export async function hasBadge(badgeId: string): Promise<boolean> {
  const profile = await getChildProfile();
  return profile.badges.some((entry) => entry.badgeId === badgeId);
}

/* -------------------------------------------------------------------------- */
/*                            Public API: summaries                           */
/* -------------------------------------------------------------------------- */

export async function getTotalStars(): Promise<number> {
  const profile = await getChildProfile();
  return sumStars(profile.levelProgress);
}

export async function getProgressSummary(): Promise<ProgressSummary> {
  const profile = await getChildProfile();
  const progress = Object.values(profile.levelProgress);
  return {
    totalStars: sumStars(profile.levelProgress),
    completedLevels: progress.filter((entry) => entry.completed).length,
    perfectLevels: progress.filter((entry) => entry.stars === 3).length,
    totalAttempts: progress.reduce((total, entry) => total + entry.attempts, 0),
    currentStreak: profile.streak.current,
    bestStreak: profile.streak.best,
    badgeCount: profile.badges.length,
  };
}

/* -------------------------------------------------------------------------- */
/*                              Public API: reset                            */
/* -------------------------------------------------------------------------- */

/** Clear progress, stars, badges and streak while keeping profile + settings. */
export async function resetProgress(): Promise<ChildProfile> {
  const state = await updateState((draft) => {
    draft.profile = {
      ...draft.profile,
      totalStars: 0,
      levelProgress: {},
      starHistory: [],
      badges: [],
      streak: { current: 0, best: 0, lastActiveDate: null },
      favoriteCategory: null,
      lastActiveAt: nowIso(),
    };
  });
  return state.profile;
}

/** Delete everything and return a fresh document. */
export async function resetAll(seed: ProfileSeed = {}): Promise<PersistedAppState> {
  return enqueueMutation(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      warn('Failed to remove stored state.', error);
    }
    memoryFallback.delete(STORAGE_KEY);
    const fresh = createDefaultState(seed);
    cachedState = fresh;
    await writeRaw(JSON.stringify(fresh));
    return fresh;
  });
}

/**
 * Drop the in-memory cache. The next read comes from AsyncStorage. Useful for
 * tests or when the app returns from a long background period.
 */
export function clearStorageCache(): void {
  cachedState = null;
  inFlightLoad = null;
}
