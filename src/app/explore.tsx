/**
 * FunLearn Kids — Learning Hub & Activity Explorer.
 *
 * Interactive learning cards and flashcards covering:
 * - 🔤 Alphabet Phonics (A-Z with letter sound, word, and sentence)
 * - 🔢 Number Kingdom (1-100 with spoken words and counting aid)
 * - 📚 Picture Dictionary (Animals, Fruits, Veggies, Birds, Colors, Objects)
 * - 🫀 My Body Anatomy (Kid-friendly definitions & body facts)
 * - 🎵 Nursery Rhymes Sing-Along (Lyrics, actions & sing-along)
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ALPHABET,
  BODY_PARTS,
  NUMBERS,
  RHYMES,
  VOCABULARY_BY_CATEGORY,
  VOCABULARY_CATEGORIES,
} from '@/data/learningData';
import type {
  AlphabetEntry,
  BodyPartEntry,
  NumberEntry,
  RhymeEntry,
  VocabularyCategoryId,
  VocabularyItem,
} from '@/types/game';
import {
  playSound,
  playLearningHubGreeting,
  speak,
  speakLetter,
  stopSpeaking,
} from '@/utils/audio';
import { notifyScrollActivity } from '@/utils/scrollState';
import { useAppTheme } from '@/utils/themeState';

type ExploreSection = 'alphabet' | 'numbers' | 'words' | 'body' | 'rhymes';

const SECTIONS: { id: ExploreSection; label: string; icon: string; color: string }[] = [
  { id: 'alphabet', label: 'Alphabet', icon: '🔤', color: '#EF5350' },
  { id: 'numbers', label: 'Numbers', icon: '🔢', color: '#FFA726' },
  { id: 'words', label: 'Words', icon: '📚', color: '#66BB6A' },
  { id: 'body', label: 'My Body', icon: '🫀', color: '#AB47BC' },
  { id: 'rhymes', label: 'Rhymes', icon: '🎵', color: '#42A5F5' },
];

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const [section, setSection] = useState<ExploreSection>('alphabet');
  const [search, setSearch] = useState('');

  // Page-specific voice narration for Learning Hub
  useEffect(() => {
    const timer = setTimeout(() => {
      void playLearningHubGreeting();
    }, 350);
    return () => {
      clearTimeout(timer);
      void stopSpeaking();
    };
  }, []);

  // Selected item modal details
  const [selectedWord, setSelectedWord] = useState<VocabularyItem | null>(null);
  const [selectedBodyPart, setSelectedBodyPart] = useState<BodyPartEntry | null>(null);
  const [selectedRhyme, setSelectedRhyme] = useState<RhymeEntry | null>(null);

  // Vocabulary sub-category
  const [vocabCat, setVocabCat] = useState<VocabularyCategoryId>('fruits');

  /* -------------------------------------------------------------------------- */
  /*                              Search Filtering                              */
  /* -------------------------------------------------------------------------- */
  const filteredAlphabet = useMemo(() => {
    if (!search.trim()) return ALPHABET;
    const q = search.toLowerCase();
    return ALPHABET.filter(
      (a) =>
        a.letter.toLowerCase().includes(q) ||
        a.word.toLowerCase().includes(q),
    );
  }, [search]);

  const filteredNumbers = useMemo(() => {
    if (!search.trim()) return NUMBERS.slice(0, 50); // Show first 50 numbers for smooth performance
    const q = search.toLowerCase();
    return NUMBERS.filter(
      (n) =>
        String(n.value).includes(q) ||
        n.word.toLowerCase().includes(q),
    );
  }, [search]);

  const filteredVocab = useMemo(() => {
    const list = VOCABULARY_BY_CATEGORY[vocabCat] || [];
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter((v) => v.name.toLowerCase().includes(q));
  }, [vocabCat, search]);

  const filteredBodyParts = useMemo(() => {
    if (!search.trim()) return BODY_PARTS;
    const q = search.toLowerCase();
    return BODY_PARTS.filter((b) => b.name.toLowerCase().includes(q));
  }, [search]);

  const filteredRhymes = useMemo(() => {
    if (!search.trim()) return RHYMES;
    const q = search.toLowerCase();
    return RHYMES.filter((r) => r.title.toLowerCase().includes(q));
  }, [search]);

  /* -------------------------------------------------------------------------- */
  /*                               Audio Handlers                               */
  /* -------------------------------------------------------------------------- */
  const handleAlphabetPress = (entry: AlphabetEntry) => {
    void playSound('pop');
    void speakLetter(entry.letter, entry.word);
  };

  const handleNumberPress = (entry: NumberEntry) => {
    void playSound('pop');
    void speak(`${entry.value}! ${entry.word}. ${entry.groupDescription}`);
  };

  const handleVocabPress = (item: VocabularyItem) => {
    setSelectedWord(item);
    void playSound('pop');
    void speak(`${item.name}! ${item.funFact}`);
  };

  const handleBodyPress = (item: BodyPartEntry) => {
    setSelectedBodyPart(item);
    void playSound('pop');
    void speak(`${item.name}! ${item.definition} ${item.funFact}`);
  };

  const handleRhymePress = (item: RhymeEntry) => {
    setSelectedRhyme(item);
    void playSound('star');
  };

  return (
    <SafeAreaView style={[styles.container, isDark && styles.containerDark]} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={[styles.topBar, isDark && styles.topBarDark]}>
        <View style={styles.titleRow}>
          <Text style={[styles.mainTitle, isDark && styles.textDark]}>🎒 Learning Hub</Text>
          <Text style={[styles.subTitle, isDark && styles.textSubDark]}>Explore letters, numbers, words & rhymes!</Text>
        </View>

        {/* Search Input */}
        <View style={[styles.searchBar, isDark && styles.searchBarDark]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchInput, isDark && styles.searchInputDark]}
            placeholder="Search letters, animals, foods..."
            placeholderTextColor={isDark ? '#9B90B8' : '#8F82A0'}
            value={search}
            onChangeText={setSearch}
            clearButtonMode="while-editing"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={6}>
              <Text style={[styles.clearBtn, isDark && styles.clearBtnDark]}>✕</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Main Section Navigation Bar */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sectionTabs}
        >
          {SECTIONS.map((sec) => {
            const active = section === sec.id;
            return (
              <Pressable
                key={sec.id}
                onPress={() => {
                  setSection(sec.id);
                  void playSound('pop');
                  const sectionSpeech: Record<ExploreSection, string> = {
                    alphabet: 'Alphabet Phonics! Tap any letter to hear its sound!',
                    numbers: 'Number Kingdom! Tap any number to count!',
                    words: 'Picture Dictionary! Tap a card to explore words!',
                    body: 'My Amazing Body! Learn about body parts!',
                    rhymes: 'Sing-Along Rhymes! Pick a song to sing!',
                  };
                  if (sectionSpeech[sec.id]) {
                    void speak(sectionSpeech[sec.id], { interrupt: true, language: 'en-IN' });
                  }
                }}
                style={[
                  styles.tabChip,
                  isDark && styles.tabChipDark,
                  active && { backgroundColor: sec.color, borderColor: '#FFFFFF' },
                ]}
              >
                <Text style={styles.tabIcon}>{sec.icon}</Text>
                <Text style={[styles.tabLabel, isDark && styles.tabLabelDark, active && styles.tabLabelActive]}>
                  {sec.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Content Area */}
      <View style={styles.content}>
        {/* ==================================================================== */}
        {/* 1. Alphabet Grid                                                     */}
        {/* ==================================================================== */}
        {section === 'alphabet' && (
          <FlatList
            data={filteredAlphabet}
            keyExtractor={(item) => item.id}
            numColumns={2}
            contentContainerStyle={styles.gridContent}
            showsVerticalScrollIndicator={false}
            onScroll={notifyScrollActivity}
            scrollEventThrottle={16}
            onScrollBeginDrag={notifyScrollActivity}
            onScrollEndDrag={notifyScrollActivity}
            onMomentumScrollBegin={notifyScrollActivity}
            onMomentumScrollEnd={notifyScrollActivity}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleAlphabetPress(item)}
                style={({ pressed }) => [styles.letterCard, isDark && styles.cardDark, pressed && styles.cardPressed]}
              >
                <View style={styles.letterBadge}>
                  <Text style={styles.letterUppercase}>{item.letter}</Text>
                  <Text style={styles.letterLowercase}>{item.lowercase}</Text>
                </View>
                <Text style={styles.letterEmoji}>{item.emoji}</Text>
                <Text style={[styles.letterWord, isDark && styles.textDark]}>{item.word}</Text>
                <Text style={styles.speakerIcon}>🔊 Tap to listen</Text>
              </Pressable>
            )}
          />
        )}

        {/* ==================================================================== */}
        {/* 2. Number Grid                                                       */}
        {/* ==================================================================== */}
        {section === 'numbers' && (
          <FlatList
            data={filteredNumbers}
            keyExtractor={(item) => item.id}
            numColumns={3}
            contentContainerStyle={styles.gridContent}
            showsVerticalScrollIndicator={false}
            onScroll={notifyScrollActivity}
            scrollEventThrottle={16}
            onScrollBeginDrag={notifyScrollActivity}
            onScrollEndDrag={notifyScrollActivity}
            onMomentumScrollBegin={notifyScrollActivity}
            onMomentumScrollEnd={notifyScrollActivity}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleNumberPress(item)}
                style={({ pressed }) => [styles.numberCard, isDark && styles.cardDark, pressed && styles.cardPressed]}
              >
                <Text style={[styles.numberBig, isDark && { color: '#FFA726' }]}>{item.value}</Text>
                <Text style={[styles.numberWord, isDark && styles.textDark]} numberOfLines={1}>
                  {item.word}
                </Text>
                <Text style={styles.numberCountingEmoji} numberOfLines={1}>
                  {item.countingEmoji}
                </Text>
              </Pressable>
            )}
          />
        )}

        {/* ==================================================================== */}
        {/* 3. Word Dictionary                                                   */}
        {/* ==================================================================== */}
        {section === 'words' && (
          <View style={styles.wordsContainer}>
            {/* Sub-category selector */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.subCatRow}
            >
              {VOCABULARY_CATEGORIES.map((cat) => {
                const active = vocabCat === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => {
                      setVocabCat(cat.id);
                      void playSound('pop');
                    }}
                    style={[styles.subCatChip, isDark && styles.subCatChipDark, active && styles.subCatChipActive]}
                  >
                    <Text style={styles.subCatIcon}>{cat.emoji}</Text>
                    <Text
                      style={[
                        styles.subCatText,
                        isDark && styles.subCatTextDark,
                        active && styles.subCatTextActive,
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <FlatList
              data={filteredVocab}
              keyExtractor={(item) => item.id}
              numColumns={2}
              contentContainerStyle={styles.gridContent}
              showsVerticalScrollIndicator={false}
              onScroll={notifyScrollActivity}
              scrollEventThrottle={16}
              onScrollBeginDrag={notifyScrollActivity}
              onScrollEndDrag={notifyScrollActivity}
              onMomentumScrollBegin={notifyScrollActivity}
              onMomentumScrollEnd={notifyScrollActivity}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => handleVocabPress(item)}
                  style={({ pressed }) => [styles.vocabCard, isDark && styles.cardDark, pressed && styles.cardPressed]}
                >
                  <Text style={styles.vocabEmoji}>{item.emoji}</Text>
                  <Text style={[styles.vocabName, isDark && styles.textDark]}>{item.name}</Text>
                  <View style={styles.spellingRow}>
                    {item.spelling.slice(0, 5).map((l, idx) => (
                      <View key={idx} style={[styles.miniTile, isDark && styles.miniTileDark]}>
                        <Text style={[styles.miniTileText, isDark && styles.textDark]}>{l}</Text>
                      </View>
                    ))}
                    {item.spelling.length > 5 && (
                      <Text style={styles.miniTileMore}>...</Text>
                    )}
                  </View>
                  <Text style={styles.listenLabel}>🔊 Hear word</Text>
                </Pressable>
              )}
            />
          </View>
        )}

        {/* ==================================================================== */}
        {/* 4. Body Anatomy                                                      */}
        {/* ==================================================================== */}
        {section === 'body' && (
          <FlatList
            data={filteredBodyParts}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onScroll={notifyScrollActivity}
            scrollEventThrottle={16}
            onScrollBeginDrag={notifyScrollActivity}
            onScrollEndDrag={notifyScrollActivity}
            onMomentumScrollBegin={notifyScrollActivity}
            onMomentumScrollEnd={notifyScrollActivity}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleBodyPress(item)}
                style={({ pressed }) => [styles.bodyRowCard, isDark && styles.cardDark, pressed && styles.cardPressed]}
              >
                <Text style={styles.bodyEmoji}>{item.emoji}</Text>
                <View style={styles.bodyTextCol}>
                  <Text style={[styles.bodyName, isDark && styles.textDark]}>{item.name}</Text>
                  <Text style={[styles.bodyDef, isDark && styles.textSubDark]} numberOfLines={2}>
                    {item.definition}
                  </Text>
                  <Text style={styles.bodyFact} numberOfLines={1}>
                    💡 {item.funFact}
                  </Text>
                </View>
                <Text style={styles.audioPlayIcon}>🔊</Text>
              </Pressable>
            )}
          />
        )}

        {/* ==================================================================== */}
        {/* 5. Nursery Rhymes Jukebox                                            */}
        {/* ==================================================================== */}
        {section === 'rhymes' && (
          <FlatList
            data={filteredRhymes}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onScroll={notifyScrollActivity}
            scrollEventThrottle={16}
            onScrollBeginDrag={notifyScrollActivity}
            onScrollEndDrag={notifyScrollActivity}
            onMomentumScrollBegin={notifyScrollActivity}
            onMomentumScrollEnd={notifyScrollActivity}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleRhymePress(item)}
                style={({ pressed }) => [styles.rhymeCard, isDark && styles.cardDark, pressed && styles.cardPressed]}
              >
                <View style={styles.rhymeHeader}>
                  <Text style={styles.rhymeEmoji}>{item.emoji}</Text>
                  <View style={styles.rhymeTitleWrap}>
                    <Text style={[styles.rhymeTitle, isDark && styles.textDark]}>{item.title}</Text>
                    <Text style={styles.rhymeType}>
                      {item.type.toUpperCase()} SONG • {item.durationSeconds}s
                    </Text>
                  </View>
                  <View style={styles.singButton}>
                    <Text style={styles.singButtonText}>▶ Sing</Text>
                  </View>
                </View>
                <Text style={[styles.rhymePreview, isDark && styles.textSubDark]} numberOfLines={2}>
                  {item.lines.slice(0, 2).join(' ')}
                </Text>
              </Pressable>
            )}
          />
        )}
      </View>

      {/* ==================================================================== */}
      {/* Modal: Word Detail & Spelling                                        */}
      {/* ==================================================================== */}
      {selectedWord && (
        <Modal
          visible={!!selectedWord}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedWord(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, isDark && styles.modalCardDark]}>
              <Text style={styles.modalEmoji}>{selectedWord.emoji}</Text>
              <Text style={[styles.modalTitle, isDark && styles.textDark]}>{selectedWord.name}</Text>

              {/* Spelling Tiles */}
              <View style={styles.modalSpellingRow}>
                {selectedWord.spelling.map((l, i) => (
                  <View key={i} style={[styles.modalLetterTile, isDark && styles.modalLetterTileDark]}>
                    <Text style={[styles.modalLetterText, isDark && styles.textDark]}>{l}</Text>
                  </View>
                ))}
              </View>

              <Text style={[styles.modalFact, isDark && styles.textSubDark]}>{selectedWord.funFact}</Text>

              <View style={styles.modalBtnRow}>
                <Pressable
                  onPress={() => {
                    void playSound('pop');
                    void speak(`${selectedWord.name}! ${selectedWord.funFact}`);
                  }}
                  style={styles.modalSpeakBtn}
                >
                  <Text style={styles.modalSpeakText}>🔊 Say Again</Text>
                </Pressable>

                <Pressable
                  onPress={() => setSelectedWord(null)}
                  style={[styles.modalCloseBtn, isDark && styles.modalCloseBtnDark]}
                >
                  <Text style={[styles.modalCloseText, isDark && styles.modalCloseTextDark]}>Done</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* ==================================================================== */}
      {/* Modal: Body Part Detail & Fact                                       */}
      {/* ==================================================================== */}
      {selectedBodyPart && (
        <Modal
          visible={!!selectedBodyPart}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedBodyPart(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, isDark && styles.modalCardDark]}>
              <Text style={styles.modalEmoji}>{selectedBodyPart.emoji}</Text>
              <Text style={[styles.modalTitle, isDark && styles.textDark]}>{selectedBodyPart.name}</Text>

              {/* Spelling Tiles */}
              <View style={styles.modalSpellingRow}>
                {selectedBodyPart.spelling.map((l, i) => (
                  <View key={i} style={[styles.modalLetterTile, isDark && styles.modalLetterTileDark]}>
                    <Text style={[styles.modalLetterText, isDark && styles.textDark]}>{l}</Text>
                  </View>
                ))}
              </View>

              <Text style={[styles.modalFact, isDark && styles.textSubDark]}>{selectedBodyPart.definition}</Text>
              <Text style={[styles.modalFact, { color: isDark ? '#CE93D8' : '#7B1FA2', fontWeight: '700' }]}>
                💡 {selectedBodyPart.funFact}
              </Text>

              <View style={styles.modalBtnRow}>
                <Pressable
                  onPress={() => {
                    void playSound('pop');
                    void speak(`${selectedBodyPart.name}! ${selectedBodyPart.definition} ${selectedBodyPart.funFact}`);
                  }}
                  style={styles.modalSpeakBtn}
                >
                  <Text style={styles.modalSpeakText}>🔊 Say Again</Text>
                </Pressable>

                <Pressable
                  onPress={() => setSelectedBodyPart(null)}
                  style={[styles.modalCloseBtn, isDark && styles.modalCloseBtnDark]}
                >
                  <Text style={[styles.modalCloseText, isDark && styles.modalCloseTextDark]}>Done</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* ==================================================================== */}
      {/* Modal: Rhyme Sing-Along Player                                       */}
      {/* ==================================================================== */}
      {selectedRhyme && (
        <Modal
          visible={!!selectedRhyme}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => {
            void stopSpeaking();
            setSelectedRhyme(null);
          }}
        >
          <View style={[styles.rhymeModalContainer, isDark && styles.rhymeModalContainerDark, { paddingTop: Math.max(insets.top, 20) }]}>
            <View style={[styles.rhymeModalHeader, isDark && styles.rhymeModalHeaderDark]}>
              <Text style={[styles.rhymeModalTitle, isDark && styles.textDark]}>
                {selectedRhyme.emoji} {selectedRhyme.title}
              </Text>
              <Pressable
                onPress={() => {
                  void stopSpeaking();
                  setSelectedRhyme(null);
                }}
                style={[styles.rhymeModalClose, isDark && styles.rhymeModalCloseDark]}
              >
                <Text style={[styles.rhymeModalCloseText, isDark && styles.rhymeModalCloseTextDark]}>✕</Text>
              </Pressable>
            </View>

            <ScrollView
              style={styles.rhymeLyricsScroll}
              contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
            >
              {/* Parent Action Guide */}
              <View style={[styles.actionGuideBox, isDark && styles.actionGuideBoxDark]}>
                <Text style={[styles.actionGuideTitle, isDark && styles.actionGuideTitleDark]}>🙌 Actions & Motions</Text>
                {selectedRhyme.actions.map((act, i) => (
                  <Text key={i} style={[styles.actionGuideItem, isDark && styles.actionGuideItemDark]}>
                    • {act}
                  </Text>
                ))}
              </View>

              {/* Rhyme Lyrics */}
              <Text style={[styles.lyricsHeader, isDark && styles.textDark]}>🎵 Lyrics</Text>
              <View style={[styles.lyricsCard, isDark && styles.lyricsCardDark]}>
                {selectedRhyme.lines.map((line, i) => (
                  <Text key={i} style={[styles.lyricLine, isDark && styles.textDark]}>
                    {line}
                  </Text>
                ))}
              </View>

              <Pressable
                onPress={() => {
                  void speak(selectedRhyme.lines.join(' '));
                }}
                style={styles.singAloudBtn}
              >
                <Text style={styles.singAloudText}>🎙️ Read Rhyme Aloud</Text>
              </Pressable>
            </ScrollView>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9EC',
  },
  topBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 2,
    borderBottomColor: '#F0E2CD',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 10,
    shadowColor: '#4A3421',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  titleRow: {
    gap: 2,
  },
  mainTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#4A3421',
  },
  subTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8A7A63',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9F4EB',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E8DBC5',
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchIcon: {
    fontSize: 15,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#4A3421',
  },
  clearBtn: {
    fontSize: 14,
    fontWeight: '900',
    color: '#9E8CA8',
    padding: 4,
  },
  sectionTabs: {
    gap: 8,
    paddingVertical: 4,
  },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F7EFE1',
    borderWidth: 2,
    borderColor: '#E8DCB8',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  tabIcon: {
    fontSize: 15,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#5C4A38',
  },
  tabLabelActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  gridContent: {
    padding: 12,
    paddingBottom: 110,
    gap: 12,
  },
  listContent: {
    padding: 14,
    paddingBottom: 110,
    gap: 12,
  },
  cardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },

  // Alphabet Cards
  letterCard: {
    flex: 1,
    margin: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#FFCDD2',
    padding: 14,
    alignItems: 'center',
    gap: 6,
    shadowColor: '#EF5350',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  letterBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  letterUppercase: {
    fontSize: 32,
    fontWeight: '900',
    color: '#D32F2F',
  },
  letterLowercase: {
    fontSize: 22,
    fontWeight: '800',
    color: '#EF5350',
  },
  letterEmoji: {
    fontSize: 42,
  },
  letterWord: {
    fontSize: 17,
    fontWeight: '900',
    color: '#4A3421',
  },
  speakerIcon: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B71C1C',
    backgroundColor: '#FFEBEE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },

  // Number Cards
  numberCard: {
    flex: 1,
    margin: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#FFE0B2',
    padding: 12,
    alignItems: 'center',
    gap: 4,
    shadowColor: '#FFA726',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  numberBig: {
    fontSize: 28,
    fontWeight: '900',
    color: '#E65100',
  },
  numberWord: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4A3421',
    textAlign: 'center',
  },
  numberCountingEmoji: {
    fontSize: 14,
    marginTop: 2,
  },

  // Word Dictionary
  wordsContainer: {
    flex: 1,
  },
  subCatRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  subCatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#C8E6C9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  subCatChipActive: {
    backgroundColor: '#66BB6A',
    borderColor: '#43A047',
  },
  subCatIcon: {
    fontSize: 14,
  },
  subCatText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2E7D32',
  },
  subCatTextActive: {
    color: '#FFFFFF',
  },
  vocabCard: {
    flex: 1,
    margin: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#E8F5E9',
    padding: 12,
    alignItems: 'center',
    gap: 6,
    shadowColor: '#43A047',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  vocabEmoji: {
    fontSize: 44,
  },
  vocabName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#2E4C2A',
  },
  spellingRow: {
    flexDirection: 'row',
    gap: 3,
  },
  miniTile: {
    backgroundColor: '#E8F5E9',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  miniTileText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#2E7D32',
  },
  miniTileMore: {
    fontSize: 11,
    fontWeight: '900',
    color: '#81C784',
  },
  listenLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#388E3C',
    marginTop: 2,
  },

  // Body Rows
  bodyRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#E1BEE7',
    padding: 14,
    gap: 12,
    shadowColor: '#8E24AA',
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  bodyEmoji: {
    fontSize: 42,
  },
  bodyTextCol: {
    flex: 1,
    gap: 2,
  },
  bodyName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#4A148C',
  },
  bodyDef: {
    fontSize: 13,
    fontWeight: '600',
    color: '#5E35B1',
    lineHeight: 17,
  },
  bodyFact: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7B1FA2',
    marginTop: 2,
  },
  audioPlayIcon: {
    fontSize: 22,
  },

  // Rhymes Cards
  rhymeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#BBDEFB',
    padding: 16,
    gap: 8,
    shadowColor: '#1E88E5',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  rhymeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rhymeEmoji: {
    fontSize: 36,
  },
  rhymeTitleWrap: {
    flex: 1,
  },
  rhymeTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0D47A1',
  },
  rhymeType: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1976D2',
    marginTop: 2,
  },
  singButton: {
    backgroundColor: '#42A5F5',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  singButtonText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  rhymePreview: {
    fontSize: 13,
    fontStyle: 'italic',
    color: '#546E7A',
    lineHeight: 18,
  },

  // Word Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 20, 50, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 4,
    borderColor: '#7BD389',
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  modalEmoji: {
    fontSize: 68,
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#2E4C2A',
  },
  modalSpellingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  modalLetterTile: {
    backgroundColor: '#E8F5E9',
    borderColor: '#81C784',
    borderWidth: 2,
    borderRadius: 10,
    width: 38,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalLetterText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#2E7D32',
  },
  modalFact: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4E6B48',
    textAlign: 'center',
    lineHeight: 20,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
    width: '100%',
  },
  modalSpeakBtn: {
    flex: 1,
    backgroundColor: '#66BB6A',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalSpeakText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  modalCloseBtn: {
    backgroundColor: '#EFEBE7',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#554438',
  },

  // Rhyme Modal
  rhymeModalContainer: {
    flex: 1,
    backgroundColor: '#F3F9FF',
  },
  rhymeModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#D7E8F7',
    backgroundColor: '#FFFFFF',
  },
  rhymeModalTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '900',
    color: '#0D47A1',
  },
  rhymeModalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rhymeModalCloseText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1565C0',
  },
  rhymeLyricsScroll: {
    flex: 1,
  },
  actionGuideBox: {
    backgroundColor: '#FFF9E6',
    borderColor: '#FFE082',
    borderWidth: 2,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    gap: 6,
  },
  actionGuideTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#7A5200',
    marginBottom: 4,
  },
  actionGuideItem: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5D4037',
    lineHeight: 20,
  },
  lyricsHeader: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0D47A1',
    marginBottom: 8,
  },
  lyricsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#D4E8FC',
    padding: 20,
    gap: 10,
    marginBottom: 20,
  },
  lyricLine: {
    fontSize: 17,
    fontWeight: '700',
    color: '#263238',
    lineHeight: 26,
    textAlign: 'center',
  },
  singAloudBtn: {
    backgroundColor: '#1E88E5',
    borderRadius: 22,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#1565C0',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  singAloudText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  containerDark: {
    backgroundColor: '#0D0A1C',
  },
  topBarDark: {
    backgroundColor: '#16122C',
    borderBottomColor: '#2D224D',
    shadowColor: '#000000',
  },
  searchBarDark: {
    backgroundColor: '#201A3D',
    borderColor: '#3D316B',
  },
  searchInputDark: {
    color: '#FFFFFF',
  },
  clearBtnDark: {
    color: '#BDB3D1',
  },
  tabChipDark: {
    backgroundColor: '#201A3D',
    borderColor: '#3D316B',
  },
  tabLabelDark: {
    color: '#D1C8F5',
  },
  subCatChipDark: {
    backgroundColor: '#201A3D',
    borderColor: '#382D5C',
  },
  subCatTextDark: {
    color: '#A5D6A7',
  },
  cardDark: {
    backgroundColor: '#1A1434',
    borderColor: '#382D5C',
    shadowColor: '#000000',
  },
  textDark: {
    color: '#FFFFFF',
  },
  textSubDark: {
    color: '#C4B9D8',
  },
  miniTileDark: {
    backgroundColor: '#241D3F',
  },
  modalCardDark: {
    backgroundColor: '#181230',
    borderColor: '#4A3B7A',
  },
  modalLetterTileDark: {
    backgroundColor: '#241D3F',
    borderColor: '#4A3B7A',
  },
  modalCloseBtnDark: {
    backgroundColor: '#292147',
  },
  modalCloseTextDark: {
    color: '#D1C8F5',
  },
  rhymeModalContainerDark: {
    backgroundColor: '#0D0A1C',
  },
  rhymeModalHeaderDark: {
    backgroundColor: '#16122C',
    borderBottomColor: '#2D224D',
  },
  rhymeModalCloseDark: {
    backgroundColor: '#251D42',
  },
  rhymeModalCloseTextDark: {
    color: '#C4B9D8',
  },
  actionGuideBoxDark: {
    backgroundColor: '#231A30',
    borderColor: '#59441D',
  },
  actionGuideTitleDark: {
    color: '#FFD54F',
  },
  actionGuideItemDark: {
    color: '#FFE082',
  },
  lyricsCardDark: {
    backgroundColor: '#181230',
    borderColor: '#382D5C',
  },
});
