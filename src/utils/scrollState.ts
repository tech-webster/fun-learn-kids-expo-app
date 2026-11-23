/**
 * Global Scroll Activity Manager.
 *
 * Tracks when the user is actively scrolling vs idle.
 * Notifies listeners (such as the bottom tab bar) so navigation controls
 * can smoothly hide during scroll and reappear when idle.
 */

import { Platform } from 'react-native';

type ScrollStateListener = (isScrolling: boolean) => void;

const listeners = new Set<ScrollStateListener>();
let isScrolling = false;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

const IDLE_DELAY_MS = 500;

/** Notify that scroll activity occurred (scroll, wheel, touchmove). */
export function notifyScrollActivity(_event?: any): void {
  if (!isScrolling) {
    isScrolling = true;
    listeners.forEach((listener) => {
      try {
        listener(true);
      } catch {
        // Safe execution
      }
    });
  }

  if (idleTimer) {
    clearTimeout(idleTimer);
  }

  idleTimer = setTimeout(() => {
    isScrolling = false;
    idleTimer = null;
    listeners.forEach((listener) => {
      try {
        listener(false);
      } catch {
        // Safe execution
      }
    });
  }, IDLE_DELAY_MS);
}

/** Subscribe to scroll state transitions. Returns unsubscribe function. */
export function subscribeScrollState(listener: ScrollStateListener): () => void {
  listeners.add(listener);
  // Send initial state immediately
  try {
    listener(isScrolling);
  } catch {
    // Safe execution
  }
  return () => {
    listeners.delete(listener);
  };
}

/** Check current scroll state. */
export function getIsScrolling(): boolean {
  return isScrolling;
}

// Global browser listeners for Web to automatically capture any scrolling on any container
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const onActivity = () => {
    notifyScrollActivity();
  };

  window.addEventListener('scroll', onActivity, { capture: true, passive: true });
  document.addEventListener('scroll', onActivity, { capture: true, passive: true });
  window.addEventListener('wheel', onActivity, { capture: true, passive: true });
  document.addEventListener('wheel', onActivity, { capture: true, passive: true });

  (window as any).__funlearnScroll = {
    notify: notifyScrollActivity,
    getScrolling: () => isScrolling,
    getListenerCount: () => listeners.size,
  };
}
