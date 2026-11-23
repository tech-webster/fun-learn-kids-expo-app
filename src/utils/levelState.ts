/**
 * FunLearn Kids — Level Active State Management
 *
 * Tracks whether a mini-game level player modal is currently open.
 * Used to ensure bottom navigation tabs and ambient chrome are completely hidden
 * and games occupy 100% full-screen without gaps, borders, or tab bars.
 */

type LevelModalListener = (active: boolean) => void;

let levelActive = false;
const listeners = new Set<LevelModalListener>();

export const isLevelModalActive = (): boolean => levelActive;

export const setLevelModalActive = (active: boolean): void => {
  levelActive = active;
  listeners.forEach((listener) => {
    try {
      listener(active);
    } catch (e) {
      console.warn('Error in level modal listener:', e);
    }
  });
};

export const subscribeLevelModalState = (listener: LevelModalListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
