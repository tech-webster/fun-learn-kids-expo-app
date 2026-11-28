/**
 * Audio abstraction for FunLearn Kids.
 *
 * Two independent channels are exposed:
 *
 * 1. **Speech** — every voice line goes through `expo-speech`, with a cached,
 *    child-friendly English voice, rate/pitch limits and a graceful no-op when
 *    speech is disabled or unavailable (for example on a device with no TTS
 *    engine installed).
 * 2. **Sound effects** — a tiny pluggable player registry. The app ships
 *    without bundled audio files, so the default implementation falls back to
 *    short spoken praise/feedback. When real `.mp3`/`.wav` assets are added,
 *    register an `expo-audio` player with `registerSoundPlayer` and the
 *    fallback automatically steps aside.
 *
 * Nothing in this module throws: audio must never break a learning session.
 */

import { AppState, type AppStateStatus, Platform, Vibration } from 'react-native';
import * as Speech from 'expo-speech';
import type { Voice } from 'expo-speech';

import { numberToWord } from '@/data/learningData';
import type { AlphabetEntry, ParentSettings, RhymeEntry } from '@/types/game';

/* -------------------------------------------------------------------------- */
/*                                  Settings                                  */
/* -------------------------------------------------------------------------- */

export interface AudioSettings {
  /** Master switch for sound effects. */
  soundEnabled: boolean;
  /** Master switch for background music. */
  musicEnabled: boolean;
  /** Master switch for tactile vibration/haptics. */
  hapticsEnabled: boolean;
  /** Text-to-speech switch. */
  speechEnabled: boolean;
  /** TTS rate, 0.5–2.0. */
  speechRate: number;
  /** TTS pitch, 0.5–2.0. */
  speechPitch: number;
  /** TTS volume, 0–1. */
  speechVolume: number;
  /** BCP-47 language tag. */
  language: string;
  /** Explicit voice identifier from `expo-speech`; `null` picks automatically. */
  voiceIdentifier: string | null;
}

/** Child-friendly defaults: simple Indian English, clear, energetic, and delay-free. */
export const DEFAULT_AUDIO_SETTINGS: Readonly<AudioSettings> = Object.freeze({
  soundEnabled: true,
  musicEnabled: true,
  hapticsEnabled: true,
  speechEnabled: true,
  speechRate: 0.96,
  speechPitch: 1.05,
  speechVolume: 1,
  language: 'en-IN',
  voiceIdentifier: null,
});

let currentSettings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Update audio settings. Values are clamped to safe ranges. */
export function configureAudio(patch: Partial<AudioSettings>): AudioSettings {
  const wasSpeakingEnabled = currentSettings.speechEnabled;
  const wasSoundEnabled = currentSettings.soundEnabled;
  const wasMusicEnabled = currentSettings.musicEnabled;

  const next: AudioSettings = {
    ...currentSettings,
    ...patch,
    speechRate: clamp(patch.speechRate ?? currentSettings.speechRate, 0.5, 2),
    speechPitch: clamp(patch.speechPitch ?? currentSettings.speechPitch, 0.5, 2),
    speechVolume: clamp(patch.speechVolume ?? currentSettings.speechVolume, 0, 1),
    language: patch.language?.trim() || currentSettings.language,
    voiceIdentifier:
      patch.voiceIdentifier !== undefined
        ? patch.voiceIdentifier
        : currentSettings.voiceIdentifier,
  };

  currentSettings = next;

  // Sound OFF: completely mute all voice instructions, speech, and sound effects!
  if (!next.soundEnabled || !next.speechEnabled) {
    void stopSpeaking();
  }

  // Music ON / OFF
  if (!next.musicEnabled) {
    stopBackgroundMusic();
  } else if (!wasMusicEnabled && next.musicEnabled) {
    startBackgroundMusic();
  } else if (next.musicEnabled && !bgmIsPlaying) {
    startBackgroundMusic();
  }

  return { ...next };
}

/** Copy the settings currently applied to speech and effects. */
export function getAudioSettings(): AudioSettings {
  return { ...currentSettings };
}

/** Restore the child-friendly defaults. */
export function resetAudioSettings(): AudioSettings {
  currentSettings = { ...DEFAULT_AUDIO_SETTINGS };
  if (currentSettings.musicEnabled) {
    startBackgroundMusic();
  } else {
    stopBackgroundMusic();
  }
  return getAudioSettings();
}

/**
 * Apply the relevant subset of persisted parent settings. Call this once on
 * startup and whenever the settings screen saves changes.
 */
export function applyParentSettings(
  settings: Partial<
    Pick<
      ParentSettings,
      | 'soundEnabled'
      | 'musicEnabled'
      | 'hapticsEnabled'
      | 'speechEnabled'
      | 'speechRate'
      | 'speechPitch'
      | 'speechVolume'
    >
  >,
): AudioSettings {
  return configureAudio({
    ...(settings.soundEnabled !== undefined && { soundEnabled: settings.soundEnabled }),
    ...(settings.musicEnabled !== undefined && { musicEnabled: settings.musicEnabled }),
    ...(settings.hapticsEnabled !== undefined && { hapticsEnabled: settings.hapticsEnabled }),
    ...(settings.speechEnabled !== undefined && { speechEnabled: settings.speechEnabled }),
    ...(settings.speechRate !== undefined && {
      speechRate: settings.speechRate <= 0.85 ? 0.96 : settings.speechRate,
    }),
    ...(settings.speechPitch !== undefined && { speechPitch: settings.speechPitch }),
    ...(settings.speechVolume !== undefined && { speechVolume: settings.speechVolume }),
  });
}

/* -------------------------------------------------------------------------- */
/*                                Voice cache                                 */
/* -------------------------------------------------------------------------- */

let preferredVoice: string | null = null;
let cachedWebVoice: SpeechSynthesisVoice | null = null;
let voicesResolved = false;
let voicePromise: Promise<string | null> | null = null;
let cancelTimeoutId: ReturnType<typeof setTimeout> | null = null;

/**
 * Pick the best available English voice, prioritizing fast on-device local voices
 * for zero network delay, followed by clear Indian English (en-IN), Commonwealth
 * English (en-GB), and crisp standard English.
 */
function scoreVoice(voice: Voice & { localService?: boolean; default?: boolean }): number {
  let score = 0;
  const language = (voice.language ?? '').toLowerCase().replace(/_/g, '-');
  const name = (voice.name ?? '').toLowerCase();

  // Massive priority boost for on-device local voices!
  // Remote/cloud voices stream over HTTP and introduce 1.5s - 3s latency before starting.
  // Local voices synthesize immediately in milliseconds with zero delay.
  if ((voice as any).localService === true) {
    score += 100;
  } else if ((voice as any).localService === false) {
    score -= 40;
  }

  // Strongly prioritize Indian English (en-IN)
  if (language === 'en-in' || language.startsWith('en-in')) {
    score += 45;
  } else if (language.startsWith('hi-in') || language.startsWith('hi')) {
    // Some TTS engines package Indian English under bilingual Hindi-India engines
    score += 15;
  } else if (language.startsWith('en-gb') || language.startsWith('en-uk')) {
    // British English phonetics align closely with Indian English school curriculum
    score += 20;
  } else if (language.startsWith('en-us') || language.startsWith('en')) {
    score += 15;
  }

  // Common high-quality Indian English voice names across Windows, Android, iOS, and Web:
  // Windows: Microsoft Heera, Microsoft Ravi, Microsoft Neerja, Microsoft Prabhat
  // Android / Google: en-in-x-*, Google Indian English, India
  // iOS / macOS: Rishi, Sangeeta, Veena, Lekha, Priya, Ananya
  if (
    name.includes('india') ||
    name.includes('indian') ||
    name.includes('heera') ||
    name.includes('ravi') ||
    name.includes('neerja') ||
    name.includes('prabhat') ||
    name.includes('veena') ||
    name.includes('sangeeta') ||
    name.includes('rishi') ||
    name.includes('lekha') ||
    name.includes('priya') ||
    name.includes('ananya')
  ) {
    score += 35;
  }

  if (voice.quality === Speech.VoiceQuality.Enhanced) {
    score += 10;
  }

  if ((voice as any).default === true) {
    score += 5;
  }

  return score;
}

function pickBestWebVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  const sorted = [...voices].sort((a, b) => {
    const scoreA = scoreVoice({
      identifier: a.voiceURI || a.name,
      name: a.name,
      quality: Speech.VoiceQuality.Default,
      language: a.lang,
      localService: a.localService,
      default: a.default,
    } as any);
    const scoreB = scoreVoice({
      identifier: b.voiceURI || b.name,
      name: b.name,
      quality: Speech.VoiceQuality.Default,
      language: b.lang,
      localService: b.localService,
      default: b.default,
    } as any);
    return scoreB - scoreA;
  });
  return sorted[0] ?? null;
}

async function resolveVoice(): Promise<string | null> {
  if (voicesResolved && preferredVoice) {
    return preferredVoice;
  }
  if (voicePromise) {
    return voicePromise;
  }

  voicePromise = (async () => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const webVoices = window.speechSynthesis.getVoices();
        if (webVoices && webVoices.length > 0) {
          const best = pickBestWebVoice(webVoices);
          cachedWebVoice = best;
          preferredVoice = best ? best.voiceURI || best.name : null;
          voicesResolved = true;
          return preferredVoice;
        }
      }

      const voices = await Speech.getAvailableVoicesAsync();
      if (voices.length === 0) {
        preferredVoice = null;
        return preferredVoice;
      }
      const english = voices.filter((voice) => {
        const lang = (voice.language ?? '').toLowerCase().replace(/_/g, '-');
        return lang.startsWith('en') || lang.startsWith('hi');
      });
      const pool = english.length > 0 ? english : voices;
      const best = [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
      preferredVoice = best?.identifier ?? null;
      voicesResolved = true;
    } catch (error) {
      warn('Could not load text-to-speech voices.', error);
      preferredVoice = null;
    } finally {
      voicePromise = null;
    }
    return preferredVoice;
  })();

  return voicePromise;
}

/**
 * Warm up the speech engine and cache the preferred voice. Call during app
 * startup (fire-and-forget) to avoid a delay on the first tap.
 */
export async function prepareAudio(): Promise<void> {
  await resolveVoice();
}

// Warm up voice cache in background immediately
void resolveVoice();

if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    voicesResolved = false;
    cachedWebVoice = null;
    void resolveVoice();
  };
}

/** The voice identifier that will be used, if one was found. */
export function getPreferredVoice(): string | null {
  return currentSettings.voiceIdentifier ?? preferredVoice;
}

/* -------------------------------------------------------------------------- */
/*                                   Speech                                   */
/* -------------------------------------------------------------------------- */

export interface SpeakOptions {
  /** Stop anything currently speaking first. Defaults to `false`. */
  interrupt?: boolean;
  /** Override the configured rate for this utterance. */
  rate?: number;
  /** Override the configured pitch for this utterance. */
  pitch?: number;
  /** Override the configured volume for this utterance. */
  volume?: number;
  language?: string;
  onStart?: () => void;
  onDone?: () => void;
  onError?: (error: Error) => void;
}

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu;

/** Strip emoji and control characters so the TTS engine speaks clean text. */
function sanitize(text: string): string {
  return text
    .replace(EMOJI_PATTERN, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function speechOptions(overrides: SpeakOptions = {}): Speech.SpeechOptions {
  return {
    language: overrides.language ?? currentSettings.language ?? 'en-IN',
    rate: clamp(overrides.rate ?? currentSettings.speechRate, 0.5, 1.5),
    pitch: clamp(overrides.pitch ?? currentSettings.speechPitch, 0.5, 1.5),
    volume: clamp(overrides.volume ?? currentSettings.speechVolume, 0, 1),
    voice: getPreferredVoice() ?? undefined,
    onStart: overrides.onStart,
    onDone: overrides.onDone,
    onError: overrides.onError,
  };
}

/**
 * Speak a line of text. Resolves `true` when the utterance was handed to the
 * speech engine and `false` when speech is disabled, empty or unavailable.
 *
 * Note: on iOS physical devices `expo-speech` is silent when the ringer switch
 * is off — that is an OS behaviour, not an error.
 */
export async function speak(text: string, options: SpeakOptions = {}): Promise<boolean> {
  // Sound OFF: completely mute all voice instructions and sound effects!
  if (!currentSettings.soundEnabled || !currentSettings.speechEnabled) {
    return false;
  }

  const clean = sanitize(text);
  if (!clean) {
    return false;
  }

  const configuredMax = Speech.maxSpeechInputLength;
  const maxLength =
    Number.isFinite(configuredMax) && configuredMax > 0 ? configuredMax : 1000;
  const utterance = clean.slice(0, maxLength);

  try {
    const shouldInterrupt = options.interrupt !== false;

    // Web platform: direct window.speechSynthesis gives immediate zero-delay playback
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (cancelTimeoutId) {
        clearTimeout(cancelTimeoutId);
        cancelTimeoutId = null;
      }

      // Explicitly match and bind the best fast local voice on Web
      let matchedVoice = cachedWebVoice;
      if (!matchedVoice) {
        const webVoices = window.speechSynthesis.getVoices();
        if (webVoices && webVoices.length > 0) {
          matchedVoice = pickBestWebVoice(webVoices);
          cachedWebVoice = matchedVoice;
          if (matchedVoice) {
            preferredVoice = matchedVoice.voiceURI || matchedVoice.name;
          }
        }
      }

      const synthUtterance = new SpeechSynthesisUtterance(utterance);
      synthUtterance.rate = clamp(options.rate ?? currentSettings.speechRate, 0.5, 1.5);
      synthUtterance.pitch = clamp(options.pitch ?? currentSettings.speechPitch, 0.5, 1.5);
      synthUtterance.volume = clamp(options.volume ?? currentSettings.speechVolume, 0, 1);

      if (matchedVoice) {
        synthUtterance.voice = matchedVoice;
        synthUtterance.lang = matchedVoice.lang || options.language || currentSettings.language || 'en-IN';
      } else {
        const navLang = typeof navigator !== 'undefined' ? navigator.language : 'en-US';
        synthUtterance.lang = options.language ?? (navLang && navLang.startsWith('en') ? navLang : 'en-US');
      }

      synthUtterance.onstart = () => {
        options.onStart?.();
      };

      synthUtterance.onend = () => {
        activeUtterances.delete(synthUtterance);
        options.onDone?.();
      };

      synthUtterance.onerror = (e) => {
        activeUtterances.delete(synthUtterance);
        if ((e as any)?.error !== 'canceled') {
          options.onError?.(new Error('Speech synthesis error'));
        }
      };

      // Keep strong reference in set so GC does not collect it mid-speech
      activeUtterances.add(synthUtterance);

      const executeSpeak = () => {
        try {
          // Unfreeze Chrome speech queue if paused
          window.speechSynthesis.resume();
          window.speechSynthesis.speak(synthUtterance);
        } catch (err) {
          warn('speechSynthesis.speak failed', err);
          activeUtterances.delete(synthUtterance);
        }
      };

      const isBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending;

      if (shouldInterrupt && isBusy) {
        // Only cancel if actually busy
        activeUtterances.clear();
        try {
          window.speechSynthesis.cancel();
          window.speechSynthesis.resume();
        } catch {
          // Ignore
        }
        // Small 25ms timeout allows Chromium IPC audio pipeline to process cancellation cleanly
        // preventing dropped or stalled utterances
        cancelTimeoutId = setTimeout(() => {
          cancelTimeoutId = null;
          executeSpeak();
        }, 25);
      } else {
        // Idle: play immediately with 0ms delay!
        executeSpeak();
      }

      return true;
    }

    // Native platforms: await stop before speaking so Android TTS queue does not collide
    if (shouldInterrupt) {
      try {
        await Speech.stop();
      } catch {
        // Ignore
      }
    }
    Speech.speak(utterance, speechOptions(options));
    return true;
  } catch (error) {
    warn('Speech failed.', error);
    return false;
  }
}

/** Active web speech utterances kept in global memory to prevent GC collection */
const activeUtterances = new Set<SpeechSynthesisUtterance>();

/** Stop all speech and clear the queue. */
export async function stopSpeaking(): Promise<void> {
  try {
    if (cancelTimeoutId) {
      clearTimeout(cancelTimeoutId);
      cancelTimeoutId = null;
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      activeUtterances.clear();
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
      return;
    }
    await Speech.stop();
  } catch (error) {
    warn('Could not stop speech.', error);
  }
}

/** Whether the device is currently speaking (paused counts as speaking). */
export async function isSpeaking(): Promise<boolean> {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      return window.speechSynthesis.speaking;
    }
    return await Speech.isSpeakingAsync();
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*                              Speech helpers                                */
/* -------------------------------------------------------------------------- */

/** Exact syllable counts for A–Z phonics phrases ("A for Apple", "W for Watermelon", etc.) */
const ALPHABET_SYLLABLE_MAP: Record<string, number> = {
  A: 4, // A for Ap-ple
  B: 3, // B for Ball
  C: 3, // C for Cat
  D: 3, // D for Dog
  E: 5, // E for El-e-phant
  F: 3, // F for Fish
  G: 3, // G for Grapes
  H: 6, // H for Hel-i-cop-ter
  I: 5, // I for I-gua-na
  J: 3, // J for Juice
  K: 3, // K for Kite
  L: 4, // L for Li-on
  M: 4, // M for Mon-key
  N: 3, // N for Nest
  O: 4, // O for Or-ange
  P: 4, // P for Pen-guin
  Q: 3, // Q for Queen
  R: 4, // R for Rain-bow
  S: 3, // S for Sun
  T: 3, // T for Train
  U: 5, // U for Um-brel-la
  V: 5, // V for Vi-o-lin
  W: 8, // Dou-ble-U for Wa-ter-mel-on
  X: 5, // X for Xy-lo-phone
  Y: 3, // Y for Yak
  Z: 4, // Z for Ze-bra
};

/** Fixed duration target in milliseconds for all letters (0.9s) */
export const FIXED_LETTER_DURATION_MS = 900;

/** Estimate syllables for any English text phrase */
export function estimateSyllables(text: string): number {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return 1;

  let total = 0;
  for (const word of words) {
    if (word === 'w') {
      total += 3; // "double-u"
      continue;
    }
    if (word.length <= 3) {
      total += 1;
      continue;
    }
    const cleanWord = word
      .replace(/(?:[^laeiouy]|ed|es|e)$/, '')
      .replace(/^y/, '');
    const matches = cleanWord.match(/[aeiouy]{1,2}/g);
    total += matches ? Math.max(1, matches.length) : 1;
  }
  return Math.max(1, total);
}

/**
 * Calculates a calibrated speech rate so that every letter utterance
 * finishes in a natural, consistent duration (~0.9 seconds) regardless of word length.
 */
export function getLetterConsistentRate(
  letter: string,
  word?: string,
  targetDurationSec: number = 0.9,
): number {
  const upper = letter.toUpperCase();
  const syllables =
    ALPHABET_SYLLABLE_MAP[upper] ??
    estimateSyllables(word ? `${upper} for ${word}` : upper);

  // Child-friendly conversational pacing is ~3.5 syllables per second.
  const safeDuration = clamp(targetDurationSec, 0.6, 1.2);
  const targetRate = (syllables / (3.5 * safeDuration)) * currentSettings.speechRate;
  return clamp(targetRate, 0.92, 1.05);
}

/**
 * Say a letter on its own, optionally followed by its phonics word: "A for Apple."
 * Pronounced clearly and crisply with Indian English phonetics.
 */
export function speakLetter(
  letter: string,
  word?: string,
  options?: { fixedDuration?: boolean; interrupt?: boolean; targetDurationSec?: number },
): Promise<boolean> {
  const upper = letter.toUpperCase();
  const text = word ? `${upper} for ${word}.` : `${upper}.`;
  const useFixedDuration = options?.fixedDuration !== false;
  const targetSec = options?.targetDurationSec ?? 0.9;
  const rate = useFixedDuration ? getLetterConsistentRate(upper, word, targetSec) : 0.96;
  return speak(text, { interrupt: options?.interrupt !== false, rate, language: 'en-IN' });
}

/** Say the letter, its sound and its example word: "A. ah. A is for Apple." */
export function speakAlphabetEntry(entry: AlphabetEntry): Promise<boolean> {
  return speakLetter(entry.letter, entry.word, { targetDurationSec: 0.9 });
}

/**
 * Speaks the full letter learning text: letter name and descriptive sentence.
 * E.g., "E for Elephant. Elephants have big ears!"
 * Pronounced clearly, cheerfully, and promptly.
 */
export function speakAlphabetLearn(
  entry: AlphabetEntry,
  options?: SpeakOptions,
): Promise<boolean> {
  const cleanSentence = entry.sentence.replace(/^[A-Z] is for [^.]+\.\s*/i, '').trim();
  const text = `${entry.letter} is for ${entry.word}! ${cleanSentence}`;
  return speak(text, {
    interrupt: true,
    rate: 0.96,
    language: 'en-IN',
    ...options,
  });
}

/** Say a number and its English name: "21. Twenty-one." */
export function speakNumber(value: number): Promise<boolean> {
  let word: string;
  try {
    word = numberToWord(value);
  } catch {
    word = String(value);
  }
  return speak(`${value}. ${word}.`, { interrupt: true, rate: 0.96, language: 'en-IN' });
}

/** Say a word clearly, with a short pause before it. */
export function speakWord(word: string): Promise<boolean> {
  return speak(`${word}.`, { interrupt: true, rate: 0.96, language: 'en-IN' });
}

/**
 * Spell a word out loud: "C, A, T. Cat!"
 * Useful for the spelling activity.
 */
export function speakSpelling(word: string): Promise<boolean> {
  const letters = word
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .split('');
  if (letters.length === 0) {
    return Promise.resolve(false);
  }
  return speak(`${letters.join(', ')}. ${word}!`, {
    interrupt: true,
    rate: 0.92,
    language: 'en-IN',
  });
}

/** Read a definition / fun fact clearly and naturally. */
export function speakExplanation(text: string): Promise<boolean> {
  return speak(text, {
    interrupt: true,
    rate: Math.min(currentSettings.speechRate, 1.0),
  });
}

/**
 * Read a whole rhyme. Lines are queued so the speech engine flows naturally
 * from one line to the next.
 */
export async function speakRhyme(
  rhyme: RhymeEntry,
  options: { interrupt?: boolean } = {},
): Promise<boolean> {
  if (!currentSettings.soundEnabled || !currentSettings.speechEnabled) {
    return false;
  }
  try {
    if (options.interrupt !== false) {
      await Speech.stop();
    }
    await resolveVoice();
    const utteranceOptions = speechOptions({
      rate: Math.min(currentSettings.speechRate, 0.85),
    });
    for (const line of rhyme.lines) {
      const clean = sanitize(line);
      if (clean) {
        Speech.speak(clean, utteranceOptions);
      }
    }
    return true;
  } catch (error) {
    warn('Could not read rhyme.', error);
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*                               Sound effects                                */
/* -------------------------------------------------------------------------- */

export type SoundEffect =
  | 'tap'
  | 'pop'
  | 'correct'
  | 'incorrect'
  | 'star'
  | 'unlock'
  | 'celebrate'
  | 'whoosh'
  | 'chime'
  | 'clap';

/**
 * Anything that can play a sound effect. Implement this with `expo-audio` when
 * real assets are available:
 *
 * ```ts
 * const player = createAudioPlayer(require('@/assets/sounds/correct.mp3'));
 * registerSoundPlayer({ play: () => player.seekTo(0).then(() => player.play()) });
 * ```
 */
export interface SoundPlayer {
  play(effect: SoundEffect): void | Promise<void>;
  stop?(): void | Promise<void>;
  unload?(): void | Promise<void>;
}

let soundPlayer: SoundPlayer | null = null;

/** Register (or clear, with `null`) the native sound-effect player. */
export function registerSoundPlayer(player: SoundPlayer | null): void {
  soundPlayer = player;
}

/** Remove the registered player and release its resources. */
export async function unregisterSoundPlayer(): Promise<void> {
  const player = soundPlayer;
  soundPlayer = null;
  if (player?.unload) {
    try {
      await player.unload();
    } catch (error) {
      warn('Could not unload sound player.', error);
    }
  }
}

const PRAISE_PHRASES = [
  'Great job!',
  'Well done!',
  'You did it!',
  'Fantastic!',
  'Super!',
  'Amazing work!',
] as const;

function randomPraise(): string {
  return PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)] ?? 'Great job!';
}

/** Spoken fallback used when no native sound player is registered. */
function spokenFallback(effect: SoundEffect): string | null {
  switch (effect) {
    case 'correct':
      return randomPraise();
    case 'incorrect':
      return 'Not quite. Try again!';
    case 'star':
      return 'A star for you!';
    case 'unlock':
      return 'New level unlocked!';
    case 'celebrate':
      return 'Hooray! You did it!';
    case 'tap':
    case 'pop':
    case 'whoosh':
    case 'chime':
    case 'clap':
      // These are decorative; never talk over the child's interaction.
      return null;
  }
}

/* -------------------------------------------------------------------------- */
/*                                Haptics / Vibration                         */
/* -------------------------------------------------------------------------- */

export type VibrationType =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'selection'
  | 'success'
  | 'warning'
  | 'error'
  | 'celebrate';

/**
 * Triggers a realistic, responsive tactile vibration / haptic feedback
 * matching the standard feel in popular mobile games.
 * Works seamlessly on React Native (iOS/Android) and Web mobile browsers.
 */
export function triggerVibration(type: VibrationType = 'light'): void {
  if (!currentSettings.hapticsEnabled) {
    return;
  }

  try {
    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function'
      ) {
        switch (type) {
          case 'selection':
          case 'light':
            navigator.vibrate(18);
            break;
          case 'medium':
            navigator.vibrate(32);
            break;
          case 'heavy':
            navigator.vibrate(50);
            break;
          case 'success':
            navigator.vibrate([25, 45, 35]);
            break;
          case 'warning':
            navigator.vibrate([40, 45, 40]);
            break;
          case 'error':
            navigator.vibrate([60, 50, 70]);
            break;
          case 'celebrate':
            navigator.vibrate([30, 40, 30, 40, 50, 40, 80]);
            break;
          default:
            navigator.vibrate(20);
        }
      }
    } else {
      // React Native (Android / iOS)
      switch (type) {
        case 'selection':
        case 'light':
          Vibration.vibrate(20);
          break;
        case 'medium':
          Vibration.vibrate(35);
          break;
        case 'heavy':
          Vibration.vibrate(55);
          break;
        case 'success':
          Vibration.vibrate([0, 30, 45, 40]);
          break;
        case 'warning':
          Vibration.vibrate([0, 40, 40, 40]);
          break;
        case 'error':
          Vibration.vibrate([0, 60, 50, 70]);
          break;
        case 'celebrate':
          Vibration.vibrate([0, 35, 40, 35, 40, 80]);
          break;
        default:
          Vibration.vibrate(25);
      }
    }
  } catch {
    // Fail gracefully if vibration is not supported or permission denied
  }
}

/** Map sound effects to corresponding game haptic vibration */
function triggerVibrationForEffect(effect: SoundEffect): void {
  switch (effect) {
    case 'tap':
      triggerVibration('light');
      break;
    case 'pop':
      triggerVibration('selection');
      break;
    case 'correct':
    case 'star':
      triggerVibration('success');
      break;
    case 'incorrect':
      triggerVibration('error');
      break;
    case 'unlock':
      triggerVibration('medium');
      break;
    case 'celebrate':
      triggerVibration('celebrate');
      break;
    case 'whoosh':
      triggerVibration('light');
      break;
    case 'chime':
      triggerVibration('medium');
      break;
    case 'clap':
      triggerVibration('celebrate');
      break;
  }
}

// Dynamically load expo-audio on native platforms if available
let nativeAudio: typeof import('expo-audio') | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  nativeAudio = require('expo-audio');
  if (nativeAudio?.setAudioModeAsync) {
    void nativeAudio.setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
    }).catch(() => undefined);
  }
} catch {
  // expo-audio not available in current environment
}

/* -------------------------------------------------------------------------- */
/*                         In-Memory WAV Audio Synthesizer                     */
/* -------------------------------------------------------------------------- */

function writeWavString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/** Encode raw mono PCM Float32Array into a 16-bit WAV data URI */
function encodeWav(samples: Float32Array, sampleRate: number): string {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  writeWavString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeWavString(view, 8, 'WAVE');
  writeWavString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono channel
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // 16-bit resolution
  writeWavString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  const bytes = new Uint8Array(buffer);
  return 'data:audio/wav;base64,' + toBase64(bytes);
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function toBase64(bytes: Uint8Array): string {
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;

    result += BASE64_CHARS[b0 >> 2];
    result += BASE64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    result += i + 1 < len ? BASE64_CHARS[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    result += i + 2 < len ? BASE64_CHARS[b2 & 63] : '=';
  }
  return result;
}

// ---------------------------------------------------------------------------
// 🎮 KID-FRIENDLY CARTOON SOUND SYNTHESIZERS
// Each sound has a distinct personality inspired by Nintendo / cartoon games.
// ---------------------------------------------------------------------------

/**
 * TAP — Bouncy rubber-ball "boing" blip.
 * Short pitch-down with a lively harmonic overtone so it feels bouncy.
 */
function synthesizeTap(sr = 22050): Float32Array {
  const dur = 0.09;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const p = t / dur;
    // Main tone: pitch sweeps down like a bouncing ball
    const freq = 900 * Math.pow(0.3, p * 2.5);
    // Harmonic overtone adds rubbery roundness
    const freq2 = freq * 1.5;
    const env = Math.exp(-t * 55);
    out[i] = (
      Math.sin(2 * Math.PI * freq * t) * 0.55 +
      Math.sin(2 * Math.PI * freq2 * t) * 0.22 +
      // Tiny click transient at the very start
      (i < 4 ? 0.4 : 0)
    ) * env;
  }
  return out;
}

/**
 * POP — Bubbly balloon-pop with a wobble.
 * Starts with a soft click then a pitched "bwoop" rise-and-fall.
 */
function synthesizePop(sr = 22050): Float32Array {
  const dur = 0.13;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const p = t / dur;
    // Frequency: fast rise then fall — classic cartoon bubble pop
    const freq = 180 + 1200 * Math.sin(Math.PI * p * 0.75) * Math.exp(-p * 2.0);
    // Wobble adds bubbly character
    const wobble = Math.sin(2 * Math.PI * 18 * t) * 0.12;
    const env = Math.sin(Math.PI * p) * Math.exp(-p * 3.5);
    out[i] = (
      Math.sin(2 * Math.PI * freq * t) * (1 + wobble) * 0.6 +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.18 * env
    ) * env;
  }
  return out;
}

/**
 * CORRECT — Bright 3-note ascending jingle (like getting it right in a quiz show).
 * C5 → E5 → G5 with a sparkle overtone at the top.
 */
function synthesizeCorrect(sr = 22050): Float32Array {
  const dur = 0.52;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  // Three-note ascending ding: C5, E5, G5
  const notes = [
    { freq: 523.25, freq2: 1046.5,  start: 0.00, vol: 0.38 }, // C5 + C6 shimmer
    { freq: 659.25, freq2: 1318.51, start: 0.14, vol: 0.40 }, // E5 + E6 shimmer
    { freq: 783.99, freq2: 1567.98, start: 0.28, vol: 0.45 }, // G5 + G6 sparkle
  ];
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let s = 0;
    notes.forEach((n) => {
      if (t >= n.start) {
        const lt = t - n.start;
        const env = Math.exp(-lt * 9.5);
        // Main bell tone (triangle for warmth)
        s += (Math.sin(2 * Math.PI * n.freq * lt) * 0.70 +
              Math.sin(2 * Math.PI * n.freq * 2 * lt) * 0.20 +
              Math.sin(2 * Math.PI * n.freq * 3 * lt) * 0.10) * env * n.vol;
        // Sparkle overtone
        const env2 = Math.exp(-lt * 18);
        s += Math.sin(2 * Math.PI * n.freq2 * lt) * env2 * n.vol * 0.28;
      }
    });
    out[i] = s;
  }
  return out;
}

/**
 * INCORRECT — Goofy descending "bloop" (friendly, not scary, so kids don't feel bad).
 * Two falling notes with a funny wobble — like a cartoon character tripping.
 */
function synthesizeIncorrect(sr = 22050): Float32Array {
  const dur = 0.38;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let s = 0;
    // Note 1: falling "bwah" (high to low)
    if (t < 0.20) {
      const freq = 440 * Math.pow(0.45, t / 0.20);
      const wobble = Math.sin(2 * Math.PI * 14 * t) * 0.14;
      const env = Math.exp(-t * 7);
      s += Math.sin(2 * Math.PI * freq * t) * (1 + wobble) * env * 0.42;
    }
    // Note 2: second falling "wah" slightly lower start
    if (t >= 0.14) {
      const lt = t - 0.14;
      const freq2 = 300 * Math.pow(0.4, lt / 0.24);
      const env2 = Math.exp(-lt * 9);
      s += (Math.sin(2 * Math.PI * freq2 * lt) * 0.55 +
            Math.sin(2 * Math.PI * freq2 * 1.5 * lt) * 0.18) * env2 * 0.38;
    }
    out[i] = s;
  }
  return out;
}

/**
 * STAR — Glittery sparkling arpeggio cascade (like collecting coins / stars in Mario).
 * 7 rapid rising notes with shimmering overtones and a little glitter noise.
 */
function synthesizeStar(sr = 22050): Float32Array {
  const dur = 0.60;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  // Rising pentatonic arpeggio: C5, E5, G5, A5, C6, E6, G6
  const starFreqs = [523.25, 659.25, 783.99, 880.00, 1046.5, 1318.51, 1567.98];
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let s = 0;
    starFreqs.forEach((freq, idx) => {
      const onset = idx * 0.055;
      if (t >= onset) {
        const lt = t - onset;
        const env = Math.exp(-lt * 13);
        // Bell-like tone with harmonic shimmer
        s += (Math.sin(2 * Math.PI * freq * lt) * 0.65 +
              Math.sin(2 * Math.PI * freq * 2.0 * lt) * 0.22 +
              Math.sin(2 * Math.PI * freq * 3.0 * lt) * 0.08) * env * 0.26;
        // Sparkle micro-ting at attack
        if (lt < 0.012) {
          s += Math.sin(2 * Math.PI * freq * 4 * lt) * (1 - lt / 0.012) * 0.15;
        }
      }
    });
    out[i] = s;
  }
  return out;
}

/**
 * UNLOCK — Triumphant power-up fanfare (like unlocking a new area in a kids' game).
 * Ascending 5-note melody with a final flourish chord.
 */
function synthesizeUnlock(sr = 22050): Float32Array {
  const dur = 0.72;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  const melody = [
    { freq: 392.00, start: 0.00, noteDur: 0.14, vol: 0.34 }, // G4
    { freq: 523.25, start: 0.11, noteDur: 0.14, vol: 0.36 }, // C5
    { freq: 659.25, start: 0.22, noteDur: 0.14, vol: 0.38 }, // E5
    { freq: 783.99, start: 0.33, noteDur: 0.16, vol: 0.40 }, // G5
    { freq: 1046.5, start: 0.46, noteDur: 0.26, vol: 0.44 }, // C6 — final high note
  ];
  // Chord flourish underneath the final note
  const flourishFreqs = [392.00, 523.25, 659.25];
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let s = 0;
    melody.forEach((n) => {
      if (t >= n.start) {
        const lt = t - n.start;
        const env = Math.exp(-lt * 8.5);
        s += (Math.sin(2 * Math.PI * n.freq * lt) * 0.70 +
              Math.sin(2 * Math.PI * n.freq * 2 * lt) * 0.22 +
              Math.sin(2 * Math.PI * n.freq * 3 * lt) * 0.08) * env * n.vol;
      }
    });
    // Flourish chord at the end
    if (t >= 0.46) {
      const lt = t - 0.46;
      const env = Math.exp(-lt * 10);
      flourishFreqs.forEach((freq) => {
        s += Math.sin(2 * Math.PI * freq * lt) * env * 0.14;
      });
    }
    out[i] = s;
  }
  return out;
}

/**
 * CELEBRATE — Full confetti-burst fanfare (like winning a level / getting 3 stars).
 * Layered ascending chords with a big triumphant finish — pure joy.
 */
function synthesizeCelebrate(sr = 22050): Float32Array {
  const dur = 1.10;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  // Stacked chord progression: I → IV → V → I (C → F → G → C)
  const chords = [
    { freqs: [261.63, 329.63, 392.00],           start: 0.00, vol: 0.30 }, // C major
    { freqs: [349.23, 440.00, 523.25],           start: 0.20, vol: 0.32 }, // F major
    { freqs: [392.00, 493.88, 587.33, 783.99],   start: 0.40, vol: 0.34 }, // G major + octave
    { freqs: [523.25, 659.25, 783.99, 1046.5],   start: 0.60, vol: 0.38 }, // C major high
    // Final BIG sparkle burst
    { freqs: [1046.5, 1318.51, 1567.98, 2093.0], start: 0.80, vol: 0.28 }, // C6 E6 G6 C7
  ];
  // Bright arpeggio runs over the chords
  const arpRun = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let s = 0;
    // Chord layers
    chords.forEach((c) => {
      if (t >= c.start) {
        const lt = t - c.start;
        const env = Math.exp(-lt * 6.5);
        c.freqs.forEach((freq) => {
          s += (Math.sin(2 * Math.PI * freq * lt) * 0.65 +
                Math.sin(2 * Math.PI * freq * 2 * lt) * 0.25 +
                Math.sin(2 * Math.PI * freq * 3 * lt) * 0.10) *
               env * (c.vol / c.freqs.length);
        });
      }
    });
    // Rapid arpeggio run from 0.60s
    arpRun.forEach((freq, idx) => {
      const onset = 0.60 + idx * 0.045;
      if (t >= onset) {
        const lt = t - onset;
        const env = Math.exp(-lt * 20);
        s += Math.sin(2 * Math.PI * freq * lt) * env * 0.20;
      }
    });
    out[i] = s;
  }
  return out;
}

/**
 * WHOOSH — Zippy cartoon speed-line swoosh (like a fast object flying past).
 * White-noise filtered sweep + pitch rise gives that satisfying zoom feeling.
 */
function synthesizeWhoosh(sr = 22050): Float32Array {
  const dur = 0.22;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  // Simple pseudo-random noise seed for a consistent sound
  let noiseState = 0x12345678;
  function nextNoise(): number {
    noiseState ^= noiseState << 13;
    noiseState ^= noiseState >> 17;
    noiseState ^= noiseState << 5;
    return (noiseState & 0x7fffffff) / 0x7fffffff - 0.5;
  }
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const p = t / dur;
    // Pitch-swept sine: starts low, zips up fast (the "whoosh" tone)
    const freq = 120 + 1800 * Math.pow(p, 0.6);
    const toneEnv = Math.sin(Math.PI * p) * Math.exp(-p * 2.2);
    const tone = Math.sin(2 * Math.PI * freq * t) * toneEnv * 0.45;
    // Noise layer (filtered = multiply noise with sine carrier at different freq)
    const noiseFreq = 800 + 3000 * p;
    const noiseEnv = Math.sin(Math.PI * p) * Math.exp(-p * 2.8);
    const noise = nextNoise() * Math.sin(2 * Math.PI * noiseFreq * t * 0.3) * noiseEnv * 0.30;
    out[i] = tone + noise;
  }
  return out;
}

/**
 * CHIME — Bright xylophone "ting-ting" (like a notification bell in a kids' app).
 * Two quick notes a perfect fifth apart with rich bell harmonics.
 */
function synthesizeChime(sr = 22050): Float32Array {
  const dur = 0.55;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  // Two ding notes: G5 then D6 (a perfect 5th)
  const notes = [
    { freq: 783.99, start: 0.00, vol: 0.44 }, // G5
    { freq: 1174.66, start: 0.14, vol: 0.42 }, // D6
  ];
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let s = 0;
    notes.forEach((n) => {
      if (t >= n.start) {
        const lt = t - n.start;
        // Bell tone = fundamental + 2nd + 3rd harmonic with different decay rates
        const env1 = Math.exp(-lt * 8);    // fundamental (long)
        const env2 = Math.exp(-lt * 18);   // 2nd harmonic (medium)
        const env3 = Math.exp(-lt * 40);   // 3rd harmonic (short — attack sparkle)
        s += (Math.sin(2 * Math.PI * n.freq * lt)       * env1 * 0.60 +
              Math.sin(2 * Math.PI * n.freq * 2.76 * lt) * env2 * 0.28 +   // slight inharmonicity
              Math.sin(2 * Math.PI * n.freq * 5.40 * lt) * env3 * 0.14) * n.vol;
      }
    });
    out[i] = s;
  }
  return out;
}

/**
 * CLAP — Cheerful rhythmic handclapping / applause (kids celebrating).
 * Multiple crisp, energetic hand claps with warm body thumps and realistic impact bursts.
 */
function synthesizeClap(sr = 22050): Float32Array {
  const dur = 0.70;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  // 5 joyful rhythmic hand claps in a quick cheering pattern: clap, clap, clap-clap-clap!
  const claps = [0.00, 0.12, 0.24, 0.36, 0.48];
  let noiseState = 0x5a1f2b3c;
  function nextNoise(): number {
    noiseState ^= noiseState << 13;
    noiseState ^= noiseState >>> 17;
    noiseState ^= noiseState << 5;
    return ((noiseState & 0x7fffffff) / 0x3fffffff) - 1.0;
  }

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let s = 0;
    for (let cIdx = 0; cIdx < claps.length; cIdx++) {
      const clapStart = claps[cIdx];
      if (t >= clapStart && t < clapStart + 0.11) {
        const lt = t - clapStart;
        const env = Math.exp(-lt * 45);
        const noise = nextNoise();
        const thump = Math.sin(2 * Math.PI * 350 * lt) * Math.exp(-lt * 35) * 0.45;
        s += (noise * 0.60 + thump) * env * 0.65;
      }
    }
    out[i] = s;
  }
  return out;
}

/**
 * Preschool gentle cartoon marimba & music box BGM loop in C major pentatonic.
 * Warm, cheerful, rich harmonics, completely seamless 6.4s loop.
 */
function synthesizeBgm(sr = 22050): Float32Array {
  const dur = 6.4;
  const len = Math.floor(dur * sr);
  const out = new Float32Array(len);
  const notes = [
    // Measure 1
    { f: 523.25, s: 0.0, d: 0.38, v: 0.28 }, // C5
    { f: 659.25, s: 0.4, d: 0.38, v: 0.28 }, // E5
    // Measure 2
    { f: 783.99, s: 0.8, d: 0.38, v: 0.30 }, // G5
    { f: 659.25, s: 1.2, d: 0.38, v: 0.26 }, // E5
    // Measure 3
    { f: 587.33, s: 1.6, d: 0.38, v: 0.28 }, // D5
    { f: 523.25, s: 2.0, d: 0.38, v: 0.28 }, // C5
    // Measure 4
    { f: 440.0,  s: 2.4, d: 0.38, v: 0.26 }, // A4
    { f: 523.25, s: 2.8, d: 0.38, v: 0.28 }, // C5
    // Measure 5
    { f: 659.25, s: 3.2, d: 0.38, v: 0.30 }, // E5
    { f: 783.99, s: 3.6, d: 0.38, v: 0.32 }, // G5
    // Measure 6
    { f: 880.0,  s: 4.0, d: 0.38, v: 0.30 }, // A5
    { f: 783.99, s: 4.4, d: 0.38, v: 0.28 }, // G5
    // Measure 7
    { f: 659.25, s: 4.8, d: 0.38, v: 0.28 }, // E5
    { f: 587.33, s: 5.2, d: 0.38, v: 0.28 }, // D5
    // Measure 8
    { f: 523.25, s: 5.6, d: 0.70, v: 0.30 }, // C5 (resolves)
    // Soft gentle bass foundation
    { f: 130.81, s: 0.0, d: 1.5, v: 0.12 }, // C3
    { f: 174.61, s: 1.6, d: 1.5, v: 0.12 }, // F3
    { f: 220.0,  s: 3.2, d: 1.5, v: 0.12 }, // A3
    { f: 196.0,  s: 4.8, d: 1.5, v: 0.12 }, // G3
  ];

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let s = 0;
    for (let nIdx = 0; nIdx < notes.length; nIdx++) {
      const n = notes[nIdx];
      if (t >= n.s && t < n.s + n.d) {
        const localT = t - n.s;
        const attack = Math.min(1, localT / 0.015);
        const decay = Math.exp(-localT * (3.2 / n.d));
        // Fundamental tone
        const fundamental = Math.sin(2 * Math.PI * n.f * localT);
        // Soft 2nd harmonic (octave) for warmth
        const octave = Math.sin(2 * Math.PI * (n.f * 2) * localT) * 0.24;
        // Bell-like shimmer
        const shimmer = Math.sin(2 * Math.PI * (n.f * 3) * localT) * 0.08;
        s += (fundamental + octave + shimmer) * attack * decay * n.v;
      }
    }
    out[i] = s;
  }
  return out;
}

const WAV_CACHE: Partial<Record<string, string>> = {};

export function getSfxWav(effect: SoundEffect): string {
  if (WAV_CACHE[effect]) return WAV_CACHE[effect]!;
  let samples: Float32Array;
  switch (effect) {
    case 'tap':
      samples = synthesizeTap();
      break;
    case 'pop':
      samples = synthesizePop();
      break;
    case 'correct':
      samples = synthesizeCorrect();
      break;
    case 'incorrect':
      samples = synthesizeIncorrect();
      break;
    case 'star':
      samples = synthesizeStar();
      break;
    case 'unlock':
      samples = synthesizeUnlock();
      break;
    case 'celebrate':
      samples = synthesizeCelebrate();
      break;
    case 'whoosh':
      samples = synthesizeWhoosh();
      break;
    case 'chime':
      samples = synthesizeChime();
      break;
    case 'clap':
      samples = synthesizeClap();
      break;
  }
  const uri = encodeWav(samples, 22050);
  WAV_CACHE[effect] = uri;
  return uri;
}

export function getBgmWav(): string {
  if (WAV_CACHE['bgm']) return WAV_CACHE['bgm']!;
  const samples = synthesizeBgm(22050);
  const uri = encodeWav(samples, 22050);
  WAV_CACHE['bgm'] = uri;
  return uri;
}

/* -------------------------------------------------------------------------- */
/*                        Web & Native Audio Playback Engine                  */
/* -------------------------------------------------------------------------- */

let webAudioCtx: AudioContext | null = null;
let bgmWebAudioSource: AudioBufferSourceNode | null = null;
let bgmWebAudioGain: GainNode | null = null;
let bgmWebAudioBuffer: AudioBuffer | null = null;
let bgmAudioElement: HTMLAudioElement | null = null;
let bgmNativePlayer: { play: () => void; pause: () => void } | null = null;
let bgmIsPlaying = false;
const activeHtmlAudioElements = new Set<HTMLAudioElement>();
const activeNativeAudioPlayers = new Set<{ pause?: () => void; remove?: () => void }>();

export function getOrCreateWebAudioCtx(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!webAudioCtx) {
      webAudioCtx = new AudioCtx();
    }
    if (webAudioCtx.state === 'suspended') {
      void webAudioCtx.resume().catch(() => undefined);
    }
    return webAudioCtx;
  } catch {
    return null;
  }
}

/** Play sound via standard HTML5 Audio on Web */
function playHtmlAudio(uri: string): boolean {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return false;
  try {
    const audio = new Audio(uri);
    audio.volume = 0.65;
    activeHtmlAudioElements.add(audio);
    const cleanup = () => {
      activeHtmlAudioElements.delete(audio);
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;
    const p = audio.play();
    if (p !== undefined) {
      p.catch(() => {
        cleanup();
      });
    }
    return true;
  } catch {
    return false;
  }
}

/** Play sound via expo-audio on Native (Android / iOS) */
function playNativeAudio(uri: string): boolean {
  if (!nativeAudio?.createAudioPlayer) return false;
  try {
    const player = nativeAudio.createAudioPlayer({ uri });
    activeNativeAudioPlayers.add(player);
    player.play();
    return true;
  } catch {
    return false;
  }
}

/** Synthesize Web Audio oscillator sound as an instant real-time channel */
function playSynthesizedSound(effect: SoundEffect): boolean {
  const ctx = getOrCreateWebAudioCtx();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    const now = ctx.currentTime;
    const start = Math.max(now, 0.001);

    switch (effect) {
      // 🎮 TAP — Bouncy rubber-ball "boing" blip
      case 'tap': {
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        const gain2 = ctx.createGain();
        osc.type = 'triangle';
        osc2.type = 'sine';
        // Pitch sweeps DOWN fast — bouncing ball feel
        osc.frequency.setValueAtTime(900, start);
        osc.frequency.exponentialRampToValueAtTime(200, start + 0.09);
        osc2.frequency.setValueAtTime(1350, start);
        osc2.frequency.exponentialRampToValueAtTime(300, start + 0.09);
        gain.gain.setValueAtTime(0.32, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
        gain2.gain.setValueAtTime(0.14, start);
        gain2.gain.exponentialRampToValueAtTime(0.001, start + 0.07);
        osc.connect(gain); gain.connect(ctx.destination); osc.start(start); osc.stop(start + 0.09);
        osc2.connect(gain2); gain2.connect(ctx.destination); osc2.start(start); osc2.stop(start + 0.09);
        return true;
      }

      // 🫧 POP — Bubbly balloon-pop bwoop
      case 'pop': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        // Fast rise then fall — cartoon bubble burst
        osc.frequency.setValueAtTime(180, start);
        osc.frequency.linearRampToValueAtTime(1100, start + 0.05);
        osc.frequency.exponentialRampToValueAtTime(260, start + 0.13);
        gain.gain.setValueAtTime(0.0, start);
        gain.gain.linearRampToValueAtTime(0.38, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
        osc.connect(gain); gain.connect(ctx.destination); osc.start(start); osc.stop(start + 0.14);
        // Add a second harmonic for bubbly roundness
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(360, start);
        osc2.frequency.linearRampToValueAtTime(2200, start + 0.04);
        osc2.frequency.exponentialRampToValueAtTime(400, start + 0.10);
        gain2.gain.setValueAtTime(0.0, start);
        gain2.gain.linearRampToValueAtTime(0.14, start + 0.02);
        gain2.gain.exponentialRampToValueAtTime(0.001, start + 0.10);
        osc2.connect(gain2); gain2.connect(ctx.destination); osc2.start(start); osc2.stop(start + 0.11);
        return true;
      }

      // ✅ CORRECT — Bright 3-note ascending quiz-show jingle (C5→E5→G5)
      case 'correct': {
        const noteData = [
          { f: 523.25, t: 0.00, d: 0.22, v: 0.28 }, // C5
          { f: 659.25, t: 0.14, d: 0.22, v: 0.30 }, // E5
          { f: 783.99, t: 0.28, d: 0.30, v: 0.34 }, // G5
        ];
        noteData.forEach((n) => {
          // Main tone
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(n.f, start + n.t);
          gain.gain.setValueAtTime(n.v, start + n.t);
          gain.gain.exponentialRampToValueAtTime(0.001, start + n.t + n.d);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(start + n.t); osc.stop(start + n.t + n.d);
          // Sparkle overtone at 2× freq
          const osc2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(n.f * 2, start + n.t);
          gain2.gain.setValueAtTime(n.v * 0.28, start + n.t);
          gain2.gain.exponentialRampToValueAtTime(0.001, start + n.t + n.d * 0.5);
          osc2.connect(gain2); gain2.connect(ctx.destination);
          osc2.start(start + n.t); osc2.stop(start + n.t + n.d * 0.5);
        });
        return true;
      }

      // ❌ INCORRECT — Goofy descending "bwah-wah" bloop
      case 'incorrect': {
        // Note 1: falling "bwah"
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(440, start);
        osc1.frequency.exponentialRampToValueAtTime(180, start + 0.20);
        gain1.gain.setValueAtTime(0.28, start);
        gain1.gain.exponentialRampToValueAtTime(0.001, start + 0.20);
        osc1.connect(gain1); gain1.connect(ctx.destination); osc1.start(start); osc1.stop(start + 0.21);
        // Note 2: second falling "wah" with harmonic
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(300, start + 0.14);
        osc2.frequency.exponentialRampToValueAtTime(130, start + 0.38);
        gain2.gain.setValueAtTime(0.24, start + 0.14);
        gain2.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
        osc2.connect(gain2); gain2.connect(ctx.destination); osc2.start(start + 0.14); osc2.stop(start + 0.39);
        return true;
      }

      // 👏 CLAP — Cheerful rhythmic handclapping
      case 'clap': {
        const sr = ctx.sampleRate || 22050;
        const samples = synthesizeClap(sr);
        const buf = ctx.createBuffer(1, samples.length, sr);
        buf.getChannelData(0).set(samples);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.55, start);
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(start);
        return true;
      }

      default:
        return false;
    }
  } catch {
    return false;
  }
}

/**
 * Start the gentle, looping background music (BGM).
 * Respects currentSettings.musicEnabled.
 * Uses Web Audio API as primary on Web for zero-latency, reliable looping.
 */
export function startBackgroundMusic(): void {
  if (!currentSettings.musicEnabled) return;

  bgmIsPlaying = true;

  // 1. Web: Web Audio API (primary) for 100% reliable, zero-latency looping
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const ctx = getOrCreateWebAudioCtx();
    if (ctx) {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined);
      }

      // If already playing via Web Audio, ensure volume is audible and return
      if (bgmWebAudioSource) {
        if (bgmWebAudioGain) {
          bgmWebAudioGain.gain.setValueAtTime(0.28, ctx.currentTime);
        }
        return;
      }

      try {
        if (!bgmWebAudioBuffer) {
          const sr = 22050;
          const samples = synthesizeBgm(sr);
          bgmWebAudioBuffer = ctx.createBuffer(1, samples.length, sr);
          bgmWebAudioBuffer.getChannelData(0).set(samples);
        }

        const source = ctx.createBufferSource();
        source.buffer = bgmWebAudioBuffer;
        source.loop = true;

        if (!bgmWebAudioGain) {
          bgmWebAudioGain = ctx.createGain();
          bgmWebAudioGain.connect(ctx.destination);
        }
        // Audible, cheerful volume (0.28)
        bgmWebAudioGain.gain.setValueAtTime(0.28, ctx.currentTime);

        source.connect(bgmWebAudioGain);
        source.start(0);
        bgmWebAudioSource = source;
        return;
      } catch (err) {
        warn('Web Audio BGM failed, falling back to HTML5 audio', err);
      }
    }

    // Secondary fallback: HTML5 Audio
    try {
      const bgmUri = getBgmWav();
      if (!bgmAudioElement) {
        bgmAudioElement = new Audio(bgmUri);
        bgmAudioElement.loop = true;
      }
      bgmAudioElement.volume = 0.28;
      const p = bgmAudioElement.play();
      if (p !== undefined) {
        p.catch(() => undefined);
      }
    } catch {
      // Audio element not permitted
    }
    return;
  }

  // 2. Native expo-audio BGM loop
  const bgmUri = getBgmWav();
  if (nativeAudio?.createAudioPlayer) {
    try {
      if (!bgmNativePlayer) {
        bgmNativePlayer = nativeAudio.createAudioPlayer({ uri: bgmUri });
        if ('loop' in bgmNativePlayer) {
          (bgmNativePlayer as { loop?: boolean }).loop = true;
        }
        if ('volume' in bgmNativePlayer) {
          (bgmNativePlayer as { volume?: number }).volume = 0.28;
        }
        bgmNativePlayer.play();
      } else {
        bgmNativePlayer.play();
      }
    } catch {
      // Native audio error
    }
  }
}

/**
 * Stop the background music immediately.
 */
export function stopBackgroundMusic(): void {
  bgmIsPlaying = false;

  // 1. Web Audio API
  if (bgmWebAudioSource) {
    try {
      bgmWebAudioSource.stop();
      bgmWebAudioSource.disconnect();
    } catch {
      // Ignore
    }
    bgmWebAudioSource = null;
  }

  // 2. HTML5 Audio
  if (bgmAudioElement) {
    try {
      bgmAudioElement.pause();
      bgmAudioElement.currentTime = 0;
    } catch {
      // Ignore
    }
  }

  // 3. Native expo-audio
  if (bgmNativePlayer) {
    try {
      bgmNativePlayer.pause();
    } catch {
      // Ignore
    }
  }
}

/**
 * Stops level-specific audio (speech and sound effects) WITHOUT killing background music.
 * Used when questions change, levels exit, or level modals close.
 */
export function stopLevelAudio(): void {
  // 1. Stop all speech
  void stopSpeaking();

  // 2. Stop all playing HTML5 audio sound effects
  for (const audio of activeHtmlAudioElements) {
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // Ignore
    }
  }
  activeHtmlAudioElements.clear();

  // 3. Stop all playing native audio players
  for (const player of activeNativeAudioPlayers) {
    try {
      player.pause?.();
      player.remove?.();
    } catch {
      // Ignore
    }
  }
  activeNativeAudioPlayers.clear();
}

/**
 * Stops ALL audio across all channels immediately:
 * 1. Stops all level audio (speech and sound effects).
 * 2. Stops background music unless keepBgm is true.
 * 3. Suspends Web Audio Context if stopping everything.
 */
export function stopAllAudio(options: { keepBgmStateForResume?: boolean; keepBgm?: boolean } = {}): void {
  stopLevelAudio();

  if (!options.keepBgm && !options.keepBgmStateForResume) {
    stopBackgroundMusic();
    if (Platform.OS === 'web' && webAudioCtx && webAudioCtx.state === 'running') {
      void webAudioCtx.suspend().catch(() => undefined);
    }
  } else {
    stopBackgroundMusic();
  }
}

/** Alias for stopping all sounds when exiting a level or game page */
export const stopAllGameSounds = stopLevelAudio;

/** Check whether background music is currently running. */
export function isMusicPlaying(): boolean {
  if (!currentSettings.musicEnabled) return false;
  if (Platform.OS === 'web') {
    return (
      (bgmWebAudioSource !== null && webAudioCtx !== null && webAudioCtx.state === 'running') ||
      (bgmAudioElement !== null && !bgmAudioElement.paused)
    );
  }
  return bgmIsPlaying;
}

/**
 * Play a sound effect. Uses the registered native player when available,
 * plays standard in-memory WAV audio / Web Audio API across all platforms,
 * and triggers tactile vibration.
 * Returns `true` when some audio was produced.
 */
export async function playSound(effect: SoundEffect): Promise<boolean> {
  // Always trigger responsive game haptic vibration if enabled
  triggerVibrationForEffect(effect);

  if (!currentSettings.soundEnabled) {
    return false;
  }

  // 1. Custom registered player
  if (soundPlayer) {
    try {
      await soundPlayer.play(effect);
      return true;
    } catch (error) {
      warn(`Sound player failed for "${effect}"; using fallback.`, error);
    }
  }

  const wavUri = getSfxWav(effect);

  // 2. Web platform: HTML5 Audio & Web Audio API
  if (Platform.OS === 'web') {
    unlockAudioContext();
    if (playHtmlAudio(wavUri)) {
      return true;
    }
    if (playSynthesizedSound(effect)) {
      return true;
    }
  }

  // 3. Native platform: expo-audio player
  if (playNativeAudio(wavUri)) {
    return true;
  }

  // 4. Spoken feedback fallback
  const phrase = spokenFallback(effect);
  if (!phrase) {
    return false;
  }
  return speak(phrase, { interrupt: true });
}

/** Play the correct/incorrect effect for an answer. */
export function playAnswerFeedback(isCorrect: boolean): Promise<boolean> {
  return playSound(isCorrect ? 'correct' : 'incorrect');
}

/** Celebrate a completed level or a perfect score. */
export function playCelebration(): Promise<boolean> {
  return playSound('celebrate');
}

/**
 * Play a cheerful, motivating sparkle chime to encourage children
 * at the exact moment a new letter appears.
 */
export function playEncouragementSound(): void {
  if (!currentSettings.soundEnabled) return;

  if (Platform.OS === 'web') {
    unlockAudioContext();
    const played = playHtmlAudio(getSfxWav('star'));
    if (played) return;
  }

  if (soundPlayer) {
    try {
      void soundPlayer.play('star');
      return;
    } catch {
      // Ignore audio error
    }
  }

  void playSound('star');
}

/**
 * Unlocks the Web Audio Context on first user touch/click.
 * Automatically starts background music if music is enabled.
 */
export function unlockAudioContext(): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const ctx = getOrCreateWebAudioCtx();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    // Also unlock and resume Web Speech Synthesis on user touch/gesture
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.resume();
      } catch {
        // Ignore
      }
    }
    if (!voicesResolved) {
      void resolveVoice();
    }
    // If music is enabled and not playing, start it on this gesture
    if (currentSettings.musicEnabled && !isMusicPlaying()) {
      startBackgroundMusic();
    }
  }
}

// Global user gesture listeners on Web for browser autoplay unlock
if (
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  typeof window.addEventListener === 'function'
) {
  const onUserGesture = () => {
    unlockAudioContext();
  };
  window.addEventListener('pointerdown', onUserGesture, { passive: true });
  window.addEventListener('touchstart', onUserGesture, { passive: true });
  window.addEventListener('click', onUserGesture, { passive: true });
  window.addEventListener('keydown', onUserGesture, { passive: true });
}

// App lifecycle listeners: automatically stop playing audio when the app is closed, minimized, or moved to background
let wasBgmPlayingBeforeHidden = false;

AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
  if (nextAppState === 'active') {
    if (Platform.OS === 'web') {
      unlockAudioContext();
    }
    // Resume BGM only if it was playing before entering background and music is still enabled
    if (wasBgmPlayingBeforeHidden && currentSettings.musicEnabled) {
      startBackgroundMusic();
      wasBgmPlayingBeforeHidden = false;
    }
  } else {
    // App moved to background or inactive (minimized, user switched apps, closed app)
    wasBgmPlayingBeforeHidden = bgmIsPlaying;
    stopAllAudio({ keepBgmStateForResume: true });
  }
});

if (Platform.OS === 'web') {
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        wasBgmPlayingBeforeHidden = bgmIsPlaying;
        stopAllAudio({ keepBgmStateForResume: true });
      } else {
        if (wasBgmPlayingBeforeHidden && currentSettings.musicEnabled) {
          startBackgroundMusic();
          wasBgmPlayingBeforeHidden = false;
        }
      }
    });
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', () => {
      stopAllAudio();
    });
    window.addEventListener('beforeunload', () => {
      stopAllAudio();
    });
  }
}

/**
 * Play a happy, exciting musical fanfare for Adventure Island.
 * Warm marimba & glockenspiel arpeggio chords that spark joy in young children.
 */
export function playWelcomeAdventureAudio(): void {
  if (!currentSettings.soundEnabled) return;

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const ctx = getOrCreateWebAudioCtx();
      if (ctx) {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const now = ctx.currentTime;
        // Joyful, uplifting island fanfare melody: C5 -> E5 -> G5 -> C6 -> E6
        const melody = [
          { freq: 523.25, time: 0.0, dur: 0.28, vol: 0.22 }, // C5
          { freq: 659.25, time: 0.1, dur: 0.28, vol: 0.24 }, // E5
          { freq: 783.99, time: 0.2, dur: 0.32, vol: 0.26 }, // G5
          { freq: 1046.5, time: 0.32, dur: 0.38, vol: 0.28 }, // C6
          { freq: 1318.51, time: 0.46, dur: 0.65, vol: 0.3 },  // E6 (sparkling chime)
          { freq: 261.63, time: 0.0, dur: 0.9, vol: 0.16 },  // C4 (warm anchor)
        ];
        melody.forEach((note) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(note.freq, now + note.time);
          gain.gain.setValueAtTime(note.vol, now + note.time);
          gain.gain.exponentialRampToValueAtTime(0.001, now + note.time + note.dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + note.time);
          osc.stop(now + note.time + note.dur);
        });
        return;
      }
    } catch {
      // AudioContext unavailable
    }
  }

  void playSound('celebrate');
}

/**
 * Cheerful welcome greeting when entering the Home Page:
 * Plays the happy adventure fanfare and speaks:
 * "Welcome to Kids Learning Adventure! Choose a level to start playing and learning!"
 */
export async function playWelcomeAdventureGreeting(): Promise<boolean> {
  unlockAudioContext();
  playWelcomeAdventureAudio();
  const welcomeText = "Welcome to Kids Learning Adventure! Choose a level to start playing and learning!";
  return speak(welcomeText, {
    interrupt: true,
    rate: 0.96,
    pitch: 1.08,
    language: 'en-IN',
  });
}

/**
 * Cheerful welcome greeting when the introductory front page opens:
 * Speaks both "Hello" and "Tap to Play" instruction for preschool kids:
 * "Hello! Tap to play!"
 */
export async function playIntroScreenWelcomeAudio(onDone?: () => void): Promise<boolean> {
  unlockAudioContext();
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.resume();
  }
  const introText = 'Hello! Tap to play!';
  return speak(introText, {
    interrupt: true,
    rate: 0.95,
    pitch: 1.1,
    language: 'en-IN',
    onDone,
  });
}

/**
 * Voice instruction when the child clicks the "Tap to Play" button:
 * "Tap to play!"
 */
export async function playTapToPlayVoice(onDone?: () => void): Promise<boolean> {
  unlockAudioContext();
  triggerVibration('medium');
  void playSound('celebrate');
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.resume();
  }
  const tapText = 'Tap to play!';
  return speak(tapText, {
    interrupt: true,
    rate: 1.0,
    pitch: 1.1,
    language: 'en-IN',
    onDone,
  });
}

/** Alias matching home page naming */
export const playHomePageWelcomeGreeting = playWelcomeAdventureGreeting;

/**
 * Plays a rich, engaging opening sound sequence when WelcomeIntroScreen appears.
 *
 * Sequence (all timed to feel natural for preschool children):
 *   0.0s  — Sparkling opening fanfare (rising arpeggios + shimmering chords)
 *   0.5s  — Pop sparkle accent
 *   0.9s  — Chime accent
 *   1.2s  — Spoken greeting: "Hello! Welcome to Fun Learn Kids! Tap to Play!"
 *
 * Safe to call from useEffect: sounds are only produced after a user gesture
 * on web (browser autoplay policy), or immediately on native.
 */
export async function playIntroPageWelcome(): Promise<void> {
  unlockAudioContext();

  // --- Opening fanfare via Web Audio API ---
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const ctx = getOrCreateWebAudioCtx();
      if (ctx) {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const now = ctx.currentTime;

        // Sparkling rising arpeggio: C4 → E4 → G4 → C5 → E5 → G5 → C6
        const arpNotes = [
          { freq: 261.63, t: 0.00, dur: 0.30, vol: 0.20 }, // C4
          { freq: 329.63, t: 0.08, dur: 0.28, vol: 0.22 }, // E4
          { freq: 392.00, t: 0.16, dur: 0.28, vol: 0.22 }, // G4
          { freq: 523.25, t: 0.24, dur: 0.30, vol: 0.24 }, // C5
          { freq: 659.25, t: 0.34, dur: 0.30, vol: 0.26 }, // E5
          { freq: 783.99, t: 0.44, dur: 0.30, vol: 0.26 }, // G5
          { freq: 1046.5, t: 0.56, dur: 0.45, vol: 0.28 }, // C6
        ];

        arpNotes.forEach((note) => {
          // Triangle wave for warm marimba-like tone
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(note.freq, now + note.t);
          gain.gain.setValueAtTime(note.vol, now + note.t);
          gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + note.t);
          osc.stop(now + note.t + note.dur);

          // Shimmer overtone (sine at 2× freq) for a sparkly glimmer
          const shimmer = ctx.createOscillator();
          const shimmerGain = ctx.createGain();
          shimmer.type = 'sine';
          shimmer.frequency.setValueAtTime(note.freq * 2, now + note.t);
          shimmerGain.gain.setValueAtTime(note.vol * 0.35, now + note.t);
          shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.dur * 0.6);
          shimmer.connect(shimmerGain);
          shimmerGain.connect(ctx.destination);
          shimmer.start(now + note.t);
          shimmer.stop(now + note.t + note.dur * 0.6);
        });

        // Warm bass anchor chord underneath
        const bassNotes = [261.63, 329.63, 392.00];
        bassNotes.forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * 0.5, now + 0.0);
          gain.gain.setValueAtTime(0.08, now + 0.0);
          gain.gain.linearRampToValueAtTime(0.0, now + 0.95);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + 0.0);
          osc.stop(now + 0.95);
        });
      }
    } catch {
      // Web Audio not available, fall through to speech
    }
  }

  // --- Staggered sparkle sound effects ---
  setTimeout(() => { void playSound('pop'); }, 150);
  setTimeout(() => { void playSound('chime'); }, 300);
  setTimeout(() => { void playSound('star'); }, 450);

  // --- Spoken welcome greeting starting promptly without delay ---
  setTimeout(() => {
    void speak(
      'Hello! Welcome to Fun Learn Kids! Tap to Play and start your adventure!',
      {
        interrupt: false,
        rate: 0.96,
        pitch: 1.12,
        language: 'en-IN',
      },
    );
  }, 480);
}

/**
 * Cheerful welcome greeting when entering Learning Hub:
 * "Welcome to Learning Hub! Explore letters, numbers, words, and rhymes!"
 */
export async function playLearningHubGreeting(): Promise<boolean> {
  unlockAudioContext();
  const hubText = "Welcome to Learning Hub! Explore letters, numbers, words, and rhymes!";
  return speak(hubText, {
    interrupt: true,
    rate: 0.96,
    pitch: 1.08,
    language: 'en-IN',
  });
}

/* -------------------------------------------------------------------------- */
/*                                  Cleanup                                   */
/* -------------------------------------------------------------------------- */

/** Stop speech, background music and release the sound player. Call from a root unmount handler. */
export async function disposeAudio(): Promise<void> {
  stopAllAudio();
  await unregisterSoundPlayer();
  preferredVoice = null;
  voicesResolved = false;
  voicePromise = null;
}

function warn(context: string, error: unknown): void {
  if (__DEV__) {
    console.warn(`[funlearnkids/audio] ${context}`, error);
  }
}
