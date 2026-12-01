/**
 * FunLearn Kids — Global Reactive Screen Brightness State
 *
 * Provides a reactive screen-brightness preference (`0.25` to `1.0`) synced
 * with AsyncStorage via `updateSettings({ brightness })` and applied across
 * the root app layout and settings/game overlays without requiring native
 * permissions or rebuilds.
 */

import { useEffect, useState } from 'react';
import { getSettings, updateSettings } from '@/utils/storage';

export const BRIGHTNESS_STEPS = [0.25, 0.5, 0.75, 1] as const;
export const MIN_BRIGHTNESS = 0.25;
export const MAX_BRIGHTNESS = 1;

type BrightnessListener = (brightness: number) => void;

let currentBrightness = 1;
let initialized = false;

const listeners = new Set<BrightnessListener>();

export function clampBrightness(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 1;
  }
  return Math.min(MAX_BRIGHTNESS, Math.max(MIN_BRIGHTNESS, Math.round(value * 100) / 100));
}

export function getBrightnessDimOpacity(brightness: number): number {
  const clamped = clampBrightness(brightness);
  return Math.max(0, Math.min(0.6, (1 - clamped) * 0.72));
}

function notifyListeners(): void {
  listeners.forEach((listener) => {
    try {
      listener(currentBrightness);
    } catch (e) {
      console.warn('Error in brightness listener:', e);
    }
  });
}

export const getAppBrightness = (): number => currentBrightness;

export const setAppBrightness = async (nextBrightness: number): Promise<void> => {
  const clamped = clampBrightness(nextBrightness);
  currentBrightness = clamped;
  notifyListeners();

  try {
    await updateSettings({ brightness: clamped });
  } catch (err) {
    console.warn('Failed to persist brightness setting:', err);
  }
};

export const cycleAppBrightness = async (): Promise<number> => {
  const descending = [1, 0.75, 0.5, 0.25];
  const currentIdx = descending.findIndex((step) => Math.abs(step - currentBrightness) < 0.08);
  const next = descending[(currentIdx + 1) % descending.length];
  await setAppBrightness(next);
  return next;
};

export const stepAppBrightness = async (direction: -1 | 1): Promise<number> => {
  const steps: number[] = [...BRIGHTNESS_STEPS];
  let nearestIdx = 0;
  let minDiff = Infinity;
  steps.forEach((step, idx) => {
    const diff = Math.abs(step - currentBrightness);
    if (diff < minDiff) {
      minDiff = diff;
      nearestIdx = idx;
    }
  });
  const nextIdx = Math.min(steps.length - 1, Math.max(0, nearestIdx + direction));
  const next = steps[nextIdx];
  await setAppBrightness(next);
  return next;
};

export const subscribeBrightnessState = (listener: BrightnessListener): (() => void) => {
  listeners.add(listener);
  listener(currentBrightness);
  return () => {
    listeners.delete(listener);
  };
};

export const initBrightnessState = async (): Promise<number> => {
  if (initialized) return currentBrightness;
  try {
    const settings = await getSettings();
    if (settings && typeof settings.brightness === 'number') {
      currentBrightness = clampBrightness(settings.brightness);
      notifyListeners();
    }
  } catch (e) {
    console.warn('Failed to load brightness from settings:', e);
  } finally {
    initialized = true;
  }
  return currentBrightness;
};

// Auto-initialize from persisted storage on import
void initBrightnessState();

export const useAppBrightness = () => {
  const [brightness, setBrightness] = useState<number>(currentBrightness);

  useEffect(() => {
    return subscribeBrightnessState((next) => {
      setBrightness(next);
    });
  }, []);

  return {
    brightness,
    dimOpacity: getBrightnessDimOpacity(brightness),
    setAppBrightness,
    cycleBrightness: cycleAppBrightness,
    stepBrightness: stepAppBrightness,
  };
};
