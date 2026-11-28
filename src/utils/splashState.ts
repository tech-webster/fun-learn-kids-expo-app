/**
 * FunLearn Kids — Splash Screen State Management
 *
 * Coordinates the splash screen lifecycle across the application:
 * - isSplashActive(): Returns whether the game splash is currently active.
 * - markSplashComplete(): Called when the splash screen finishes its presentation,
 *   triggering background music and home screen interactive animations.
 * - subscribeSplashState(): Allows components (like the Home Screen) to react immediately
 *   when the splash screen ends.
 */

type SplashListener = (active: boolean) => void;

let splashActive = true;
const listeners = new Set<SplashListener>();

export const isSplashActive = (): boolean => splashActive;

export const markSplashComplete = (): void => {
  if (!splashActive) return;
  splashActive = false;
  listeners.forEach((listener) => {
    try {
      listener(false);
    } catch (e) {
      console.warn('Error in splash listener:', e);
    }
  });
};

export const subscribeSplashState = (listener: SplashListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
