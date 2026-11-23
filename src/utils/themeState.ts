/**
 * FunLearn Kids — Global Reactive Theme State
 *
 * Provides a single source of truth for the active theme across the entire
 * application, including all screens, mini-game levels, modals, and tabs.
 *
 * Automatically syncs with AsyncStorage via updateSettings({ theme }) and
 * broadcasts updates to all active components via subscribeThemeState and useAppTheme.
 */

import { useEffect, useState } from 'react';
import type { ThemePreference } from '@/types/game';
import { getSettings, updateSettings } from '@/utils/storage';

type ThemeListener = (isDark: boolean, theme: ThemePreference) => void;

let currentTheme: ThemePreference = 'light';
let isDarkState: boolean = false;
let initialized = false;

const listeners = new Set<ThemeListener>();

function notifyListeners(): void {
  listeners.forEach((listener) => {
    try {
      listener(isDarkState, currentTheme);
    } catch (e) {
      console.warn('Error in theme listener:', e);
    }
  });
}

/** Returns the current raw theme preference ('light' | 'dark' | 'system') */
export const getAppTheme = (): ThemePreference => currentTheme;

/** Returns true if Dark Mode is actively applied */
export const isDarkActive = (): boolean => isDarkState;

/**
 * Update the global theme, notify all subscribers immediately, and persist to AsyncStorage.
 */
export const setAppTheme = async (nextTheme: ThemePreference): Promise<void> => {
  currentTheme = nextTheme;
  isDarkState = nextTheme === 'dark';
  notifyListeners();

  try {
    await updateSettings({ theme: nextTheme });
  } catch (err) {
    console.warn('Failed to persist theme setting:', err);
  }
};

/**
 * Toggle between 'light' and 'dark'
 */
export const toggleAppTheme = async (): Promise<void> => {
  const next = isDarkState ? 'light' : 'dark';
  await setAppTheme(next);
};

/**
 * Subscribe to theme state updates. Returns an unsubscribe cleanup function.
 */
export const subscribeThemeState = (listener: ThemeListener): (() => void) => {
  listeners.add(listener);
  // Emit current state on subscribe
  listener(isDarkState, currentTheme);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Initialize theme state from persisted storage. Safe to call on app launch.
 */
export const initThemeState = async (): Promise<boolean> => {
  if (initialized) return isDarkState;
  try {
    const settings = await getSettings();
    if (settings && settings.theme) {
      currentTheme = settings.theme;
      isDarkState = settings.theme === 'dark';
      notifyListeners();
    }
  } catch (e) {
    console.warn('Failed to load theme from settings:', e);
  } finally {
    initialized = true;
  }
  return isDarkState;
};

// Auto-trigger background initialization on import
void initThemeState();

/**
 * React hook that returns the active theme and dark mode flag, updating
 * reactively whenever the theme changes anywhere in the app.
 */
export const useAppTheme = () => {
  const [theme, setTheme] = useState<ThemePreference>(currentTheme);
  const [isDark, setIsDark] = useState<boolean>(isDarkState);

  useEffect(() => {
    return subscribeThemeState((dark, pref) => {
      setIsDark(dark);
      setTheme(pref);
    });
  }, []);

  return {
    theme,
    isDark,
    setAppTheme,
    toggleTheme: toggleAppTheme,
  };
};
