/**
 * RoundWelcomeModal — Cheerful and clear welcome modal for Round 2 (and subsequent rounds).
 * Displays a friendly round banner, simple visual task steps, voice narration,
 * and an encouraging primary button to start playing.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  ZoomIn,
} from 'react-native-reanimated';

import { playSound, speak, stopSpeaking } from '@/utils/audio';

export type RoundInstructionStep = {
  icon: string;
  title: string;
  desc: string;
};

export type RoundWelcomeModalProps = {
  visible: boolean;
  roundNumber?: number; // e.g. 2
  totalRounds?: number; // e.g. 2
  levelTitle?: string; // e.g. "Level 1: Alphabet Learning"
  roundTitle: string; // e.g. "Pop the Letter Bubbles!"
  roundSubtitle?: string; // e.g. "Listen carefully and pop the matching bubbles!"
  welcomeHeading?: string; // e.g. "Round 1 of Level 1"
  instructions: RoundInstructionStep[];
  spokenPrompt?: string; // Spoken voice narration
  onStart: () => void;
  onClose?: () => void;
  accentColor?: string; // e.g. "#4CAF50"
};

export default function RoundWelcomeModal({
  visible,
  roundNumber = 2,
  totalRounds = 2,
  levelTitle,
  roundTitle,
  roundSubtitle,
  welcomeHeading,
  instructions,
  spokenPrompt,
  onStart,
  onClose,
  accentColor = '#FF4081',
}: RoundWelcomeModalProps) {
  const { width, height } = useWindowDimensions();
  const effectiveWidth = width;
  const isWide = effectiveWidth >= 768;
  const cardMaxWidth = Math.min(effectiveWidth - 32, 440);

  // Auto-speak instructions when modal appears
  useEffect(() => {
    if (!visible) return;

    void playSound('unlock');

    const promptText =
      spokenPrompt ||
      `Welcome to Round ${roundNumber}! ${roundTitle}. ${roundSubtitle || ''} Tap the button to start!`;

    const timer = setTimeout(() => {
      void speak(promptText, {
        interrupt: true,
        pitch: 1.18,
        rate: 0.96,
      });
    }, 150);

    return () => {
      clearTimeout(timer);
    };
  }, [visible, roundNumber, roundTitle, roundSubtitle, spokenPrompt]);

  const handleStartPress = () => {
    void playSound('pop');
    void stopSpeaking();
    onStart();
  };

  const handleClosePress = useCallback(() => {
    void playSound('pop');
    void stopSpeaking();
    (onClose ?? onStart)();
  }, [onClose, onStart]);

  // Hardware back button dismiss support on Android
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleClosePress();
      return true;
    });
    return () => sub.remove();
  }, [visible, handleClosePress]);

  const handleReplayVoice = () => {
    void playSound('tap');
    const promptText =
      spokenPrompt ||
      `Welcome to Round ${roundNumber}! ${roundTitle}. ${roundSubtitle || ''} Tap the button to start!`;
    void speak(promptText, {
      interrupt: true,
      pitch: 1.18,
      rate: 0.96,
    });
  };

  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(220)}
      exiting={FadeOut.duration(200)}
      style={styles.backdrop}
    >
      <Animated.View
        entering={ZoomIn.duration(320).springify()}
        exiting={FadeOut.duration(200)}
        style={[styles.modalCard, { maxWidth: cardMaxWidth }]}
      >
        {/* Top-right Close button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close welcome popup"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          onPress={handleClosePress}
          style={({ pressed }) => [
            styles.closeBtn,
            pressed && styles.closeBtnPressed,
          ]}
          testID="round-welcome-close-button"
        >
          <Text style={styles.closeBtnText}>✕</Text>
        </Pressable>

        {/* Top Sparkling Header Ribbon */}
        <View style={[styles.roundBadge, { backgroundColor: accentColor }]}>
          <Text style={styles.roundBadgeText}>
            ⭐ ROUND {roundNumber} OF {totalRounds} ⭐
          </Text>
        </View>

        {/* Medallion / Mascot Icon */}
        <View style={styles.iconMedallionWrap}>
          <View style={[styles.iconMedallion, { borderColor: accentColor }]}>
            <Text style={styles.iconMedallionEmoji}>🎯</Text>
          </View>
          <View style={styles.sparklePill}>
            <Text style={styles.sparklePillText}>🎉 NEW ROUND! 🎉</Text>
          </View>
        </View>

        {/* Main Welcome Title */}
        <Text style={styles.welcomeTitle}>
          {welcomeHeading || `Welcome to Round ${roundNumber}!`}
        </Text>
        <Text style={[styles.roundTitle, { color: accentColor }]}>{roundTitle}</Text>

        {roundSubtitle ? (
          <Text style={styles.roundSubtitle}>{roundSubtitle}</Text>
        ) : null}

        {/* Voice Prompt Box with Replay Button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Replay instructions"
          onPress={handleReplayVoice}
          style={({ pressed }) => [styles.voiceBox, pressed && styles.pressed]}
        >
          <View style={styles.speakerIconWrap}>
            <Text style={styles.speakerIcon}>🔊</Text>
          </View>
          <View style={styles.voiceTextWrap}>
            <Text style={styles.voiceLabel}>Hear Voice Instructions</Text>
            <Text style={styles.voiceHint}>Tap here to listen again anytime</Text>
          </View>
          <View style={styles.voicePlayTag}>
            <Text style={styles.voicePlayTagText}>Listen ▶</Text>
          </View>
        </Pressable>

        {/* Task Instructions (What to do) */}
        <View style={styles.stepsContainer}>
          <Text style={styles.stepsHeader}>What to do in this round:</Text>
          {instructions.map((step, idx) => (
            <View key={`step-${idx}`} style={styles.stepRow}>
              <View style={[styles.stepIconWrap, { backgroundColor: `${accentColor}1A` }]}>
                <Text style={styles.stepIcon}>{step.icon}</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDesc}>{step.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Big Cheerful Start Round Button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Start Round ${roundNumber}`}
          onPress={handleStartPress}
          style={({ pressed }) => [
            styles.startBtn,
            { backgroundColor: accentColor },
            pressed && styles.startBtnPressed,
          ]}
        >
          <Text style={styles.startBtnText}>
            🚀 Let&apos;s Play Round {roundNumber}! 🎈
          </Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10, 15, 35, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    zIndex: 99999,
    elevation: 99999,
  },
  modalCard: {
    position: 'relative',
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 16,
    borderWidth: 3,
    borderColor: '#FFF',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    ...Platform.select({ web: { cursor: 'pointer' } }),
  },
  closeBtnPressed: {
    transform: [{ scale: 0.92 }],
    opacity: 0.85,
    backgroundColor: '#E2E8F0',
  },
  closeBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#334155',
    lineHeight: 18,
    textAlign: 'center',
  },
  roundBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  roundBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
  iconMedallionWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  iconMedallion: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFF9C4',
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  iconMedallionEmoji: {
    fontSize: 38,
  },
  sparklePill: {
    position: 'absolute',
    bottom: -6,
    backgroundColor: '#FFD600',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  sparklePillText: {
    color: '#3E2723',
    fontSize: 10,
    fontWeight: '900',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1A237E',
    marginTop: 10,
    textAlign: 'center',
  },
  roundTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
    textAlign: 'center',
  },
  roundSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5C6BC0',
    marginTop: 4,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 8,
  },
  voiceBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E5F5',
    borderWidth: 1.5,
    borderColor: '#CE93D8',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 14,
    marginBottom: 12,
  },
  speakerIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#BA68C8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  speakerIcon: {
    fontSize: 18,
  },
  voiceTextWrap: {
    flex: 1,
  },
  voiceLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#4A148C',
  },
  voiceHint: {
    fontSize: 11,
    fontWeight: '500',
    color: '#7B1FA2',
  },
  voicePlayTag: {
    backgroundColor: '#8E24AA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  voicePlayTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  stepsContainer: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stepsHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  stepIcon: {
    fontSize: 18,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
  },
  stepDesc: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    lineHeight: 15,
  },
  startBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
    borderBottomWidth: 4,
    borderBottomColor: 'rgba(0,0,0,0.2)',
  },
  startBtnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },
  startBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
