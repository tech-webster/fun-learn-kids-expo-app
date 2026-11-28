/**
 * FunLearn Kids — Level Router & Runner with Clear Voice Instructions for All Levels.
 *
 * Directs each GameLevel to its dedicated interactive game engine:
 * - Level 1: Alphabet Pop (floating bobbing bubbles, phonics, pop physics)
 * - Level 2: Match It (category-based pair matching with audio feedback)
 * - Level 3: Fill Blanks (alphabet/number sequence completion)
 * - Level 4: Color Pick (10 colors + mixing buckets)
 * - Level 5: Number Adventure (1-100 counting & identification)
 * - Level 6: Odd One Out (visual category reasoning)
 * - Level 7: Safari Sounds (animal & bird calls discovery + guessing quiz)
 * - Level 8: Picture Dictionary (vocabulary cards & spelling tiles)
 * - Level 9: Count, Write & Sing (counting challenges & nursery rhyme sing-along)
 * - Level 10: Body Parts (interactive body map, naming & spelling puzzle)
 */

import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { GameLevel, StarCount } from '@/types/game';
import { playSound, speak, stopLevelAudio, stopSpeaking } from '@/utils/audio';
import { setLevelModalActive } from '@/utils/levelState';
import { useAppTheme } from '@/utils/themeState';

import Level1AlphabetPop from '@/levels/Level1AlphabetPop';
import Level2AlphabetPractice from '@/levels/Level2AlphabetPractice';
import Level3LearnWords from '@/levels/Level3LearnWords';
import Level4MatchAndOdd from '@/levels/Level4MatchAndOdd';
import Level5NumberAdventure from '@/levels/Level5NumberAdventure';
import Level6OddOneOut from '@/levels/Level6OddOneOut';
import Level7SafariSounds from '@/levels/Level7SafariSounds';
import Level8PictureDictionary from '@/levels/Level8PictureDictionary';
import Level9CountWriteSing from '@/levels/Level9CountWriteSing';
import Level10BodyParts from '@/levels/Level10BodyParts';
import IslandLevelBackground from '@/components/IslandLevelBackground';

export type LevelVoiceInstruction = {
  title: string;
  spoken: string;
  banner: string;
};

/** Clear, friendly spoken voice instructions for each level */
export const LEVEL_VOICE_INSTRUCTIONS: Record<number, LevelVoiceInstruction> = {
  1: {
    title: 'Alphabet Learning (A to Z)',
    spoken: "Welcome to Level 1! Let's get started. Tap to start!",
    banner: "👋 Welcome to Level 1! Tap to start! 👆",
  },
  2: {
    title: 'Alphabet Practice',
    spoken: "Welcome to Level 2! Let's get started.",
    banner: "👋 Welcome to Level 2! Let's get started.",
  },
  3: {
    title: 'Learn New Words',
    spoken: "Welcome to Level 3! Let's get started.",
    banner: "👋 Welcome to Level 3! Let's get started.",
  },
  4: {
    title: 'Matching & Odd One Out',
    spoken: "Welcome to Level 4! Let's get started.",
    banner: "👋 Welcome to Level 4! Let's get started.",
  },
  5: {
    title: 'Number Adventure',
    spoken: "Welcome to Level 5! Let's get started.",
    banner: "👋 Welcome to Level 5! Let's get started.",
  },
  6: {
    title: 'Circle the Odd One Out',
    spoken: "Welcome to Level 6! Let's get started.",
    banner: "👋 Welcome to Level 6! Let's get started.",
  },
  7: {
    title: 'Safari Sounds',
    spoken: "Welcome to Level 7! Let's get started.",
    banner: "👋 Welcome to Level 7! Let's get started.",
  },
  8: {
    title: 'Picture Dictionary',
    spoken: "Welcome to Level 8! Let's get started.",
    banner: "👋 Welcome to Level 8! Let's get started.",
  },
  9: {
    title: 'Count, Write and Sing',
    spoken: "Welcome to Level 9! Let's get started.",
    banner: "👋 Welcome to Level 9! Let's get started.",
  },
  10: {
    title: 'Body Parts',
    spoken: "Welcome to Level 10! Let's get started.",
    banner: "👋 Welcome to Level 10! Let's get started.",
  },
};

export type LevelPlayerModalProps = {
  level: GameLevel | null;
  visible: boolean;
  onClose: () => void;
  onComplete: (level: GameLevel, stars: StarCount, score: number) => void;
};

export default function LevelPlayerModal({
  level,
  visible,
  onClose,
  onComplete,
}: LevelPlayerModalProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const [welcomeVisible, setWelcomeVisible] = useState(false);

  const levelNum = level?.order || level?.levelNumber || 1;
  const levelColor = level?.color || '#FF4081';
  const instruction = LEVEL_VOICE_INSTRUCTIONS[levelNum] || LEVEL_VOICE_INSTRUCTIONS[1];

  const isLevel1 = levelNum === 1 || level?.id === 'level-1';
  const levelBgColor = isDark ? '#0D0A1C' : (isLevel1 ? '#F0F4FF' : '#FFF9E6');

  // Coordinate active level modal state and stop level audio when modal is exited / hidden
  useEffect(() => {
    setLevelModalActive(visible);
    if (!visible) {
      stopLevelAudio();
    }
    return () => {
      setLevelModalActive(false);
      stopLevelAudio();
    };
  }, [visible]);

  // Dynamic voice instructions and friendly banner for each level
  // For Level 1, RoundWelcomeModal provides rich voice narration on mount.
  useEffect(() => {
    if (visible && level) {
      setWelcomeVisible(true);
      void playSound('whoosh');
      if (!isLevel1) {
        void speak(instruction.spoken, {
          interrupt: true,
          rate: 0.98,
          pitch: 1.05,
        });
      }

      const timer = setTimeout(() => {
        setWelcomeVisible(false);
      }, 2200);

      return () => {
        clearTimeout(timer);
      };
    } else {
      setWelcomeVisible(false);
      stopLevelAudio();
    }
  }, [visible, level?.id, levelNum, instruction.spoken, isLevel1]);

  const handleClose = () => {
    stopLevelAudio();
    onClose();
  };

  const handleFinish = (stars: StarCount, score: number) => {
    stopLevelAudio();
    if (level) {
      onComplete(level, stars, score);
    }
  };

  const playVoiceInstruction = () => {
    void playSound('tap');
    void speak(instruction.spoken, {
      interrupt: true,
      rate: 0.98,
      pitch: 1.05,
    });
  };

  const renderLevelComponent = () => {
    // Clean 1:1 mapping for Level 1 to Level 10
    switch (levelNum) {
      case 1:
        return <Level1AlphabetPop onComplete={handleFinish} onExit={handleClose} />;
      case 2:
        return <Level2AlphabetPractice onComplete={handleFinish} onExit={handleClose} />;
      case 3:
        return <Level3LearnWords onComplete={handleFinish} onExit={handleClose} />;
      case 4:
        return <Level4MatchAndOdd onComplete={handleFinish} onExit={handleClose} />;
      case 5:
        return <Level5NumberAdventure onComplete={handleFinish} onExit={handleClose} />;
      case 6:
        return <Level6OddOneOut onComplete={handleFinish} onExit={handleClose} />;
      case 7:
        return <Level7SafariSounds onComplete={handleFinish} onExit={handleClose} />;
      case 8:
        return <Level8PictureDictionary onComplete={handleFinish} onExit={handleClose} />;
      case 9:
        return <Level9CountWriteSing onComplete={handleFinish} onExit={handleClose} />;
      case 10:
        return <Level10BodyParts onComplete={handleFinish} onExit={handleClose} />;
      default:
        if (level?.id === 'level-1') return <Level1AlphabetPop onComplete={handleFinish} onExit={handleClose} />;
        if (level?.id === 'level-2') return <Level2AlphabetPractice onComplete={handleFinish} onExit={handleClose} />;
        if (level?.id === 'level-3') return <Level3LearnWords onComplete={handleFinish} onExit={handleClose} />;
        if (level?.id === 'level-4') return <Level4MatchAndOdd onComplete={handleFinish} onExit={handleClose} />;
        if (level?.id === 'level-5') return <Level5NumberAdventure onComplete={handleFinish} onExit={handleClose} />;
        if (level?.id === 'level-6') return <Level6OddOneOut onComplete={handleFinish} onExit={handleClose} />;
        if (level?.id === 'level-7') return <Level7SafariSounds onComplete={handleFinish} onExit={handleClose} />;
        if (level?.id === 'level-8') return <Level8PictureDictionary onComplete={handleFinish} onExit={handleClose} />;
        if (level?.id === 'level-9') return <Level9CountWriteSing onComplete={handleFinish} onExit={handleClose} />;
        if (level?.id === 'level-10') return <Level10BodyParts onComplete={handleFinish} onExit={handleClose} />;
        return <Level1AlphabetPop onComplete={handleFinish} onExit={handleClose} />;
    }
  };

  if (!visible || !level) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent={true}
      onRequestClose={handleClose}>
      <View style={styles.modalBackdrop}>
        <View
          style={[
            styles.container,
            { backgroundColor: isDark ? '#080E1C' : '#0288D1' },
          ]}
        >
          {/* Authentic 3D Tropical Island Environment (matching front page island) */}
          <IslandLevelBackground isDark={isDark} />

          {renderLevelComponent()}

        {/* Dynamic Voice Instructions Greeting Banner for each Level */}
        {welcomeVisible && (
          <Animated.View
            entering={FadeInDown.duration(320)}
            exiting={FadeOutUp.duration(280)}
            style={[styles.welcomeBannerContainer, { top: insets.top + 54 }]}
            pointerEvents="box-none"
          >
            <View style={[styles.welcomePill, isDark && styles.welcomePillDark, { borderColor: levelColor }]}>
              <Pressable
                onPress={playVoiceInstruction}
                style={({ pressed }) => [
                  styles.welcomePillMain,
                  pressed && styles.welcomePillPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={instruction.spoken}
              >
                <Text style={styles.welcomeSpeakerIcon}>🔊</Text>
                <Text style={[styles.welcomePillText, isDark && styles.welcomePillTextDark]}>
                  {instruction.banner}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  void playSound('tap');
                  setWelcomeVisible(false);
                }}
                style={({ pressed }) => [
                  styles.welcomeCloseBtn,
                  isDark && styles.welcomeCloseBtnDark,
                  pressed && styles.welcomePillPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Close welcome banner"
                hitSlop={8}
              >
                <Text style={[styles.welcomeCloseText, isDark && styles.welcomeCloseTextDark]}>✕</Text>
              </Pressable>
            </View>
          </Animated.View>
        )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#07050F' : 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#FFF2F6',
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0 0 40px rgba(0, 0, 0, 0.45)',
        }
      : {}),
  },
  welcomeBannerContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 9999,
    elevation: 10,
  },
  welcomePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 2.5,
    borderBottomWidth: 4.5,
    borderColor: '#FFE082',
    borderBottomColor: '#F59E0B',
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 520,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  welcomePillMain: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 4,
    flexShrink: 1,
  },
  welcomeSpeakerIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  welcomePillPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  welcomePillText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#B45309',
    textAlign: 'center',
    flexShrink: 1,
    letterSpacing: 0.2,
  },
  welcomeCloseBtn: {
    marginLeft: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeCloseText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#D97706',
  },
  welcomePillDark: {
    backgroundColor: 'rgba(26, 20, 52, 0.96)',
    borderColor: '#F59E0B',
    borderBottomColor: '#B45309',
    shadowColor: '#000000',
  },
  welcomePillTextDark: {
    color: '#FDE68A',
  },
  welcomeCloseBtnDark: {
    backgroundColor: '#352963',
    borderColor: '#51408F',
  },
  welcomeCloseTextDark: {
    color: '#FDE68A',
  },
});
