import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppBrightness } from '@/utils/brightnessState';

/**
 * Non-interactive screen dimming overlay driven by global `brightnessState`.
 * Renders nothing when brightness is at 100%.
 */
export function BrightnessOverlay() {
  const { dimOpacity } = useAppBrightness();

  if (dimOpacity <= 0.005) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        { opacity: dimOpacity },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: '#000000',
    zIndex: 99999,
    elevation: 99999,
  },
});
