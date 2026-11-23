/**
 * FunLearn Kids — Intro Screen State Management
 *
 * Controls whether the Introductory Front Page is currently active.
 * Used by TabLayout to conditionally show/hide the intro overlay and
 * ensure bottom navigation tabs remain hidden until the user clicks Play.
 */

type IntroListener = (visible: boolean) => void;

let introVisible = true;
const listeners = new Set<IntroListener>();

export const isIntroActive = (): boolean => introVisible;

export const showIntroScreen = (): void => {
  introVisible = true;
  listeners.forEach((listener) => {
    try {
      listener(true);
    } catch (e) {
      console.warn('Error in intro listener:', e);
    }
  });
};

export const hideIntroScreen = (): void => {
  introVisible = false;
  listeners.forEach((listener) => {
    try {
      listener(false);
    } catch (e) {
      console.warn('Error in intro listener:', e);
    }
  });
};

export const subscribeIntroState = (listener: IntroListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
