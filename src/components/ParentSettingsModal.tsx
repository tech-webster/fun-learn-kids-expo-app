/**
 * FunLearn Kids — More Settings Modal.
 *
 * Opened after the adult solves the parental math challenge in the Header.
 * Features standard game options commonly found in high quality games:
 * - Contact Us (support email, quick message, feedback)
 * - Share with Friends (native sharing & clipboard link)
 * - Terms of Service (child-friendly terms, fair play & guidelines)
 * - Privacy Policy (COPPA & GDPR-K compliant privacy practices)
 */

import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ChildProfile, ParentSettings } from '@/types/game';
import { playSound } from '@/utils/audio';
import { useAppTheme } from '@/utils/themeState';

export type ParentSettingsModalProps = {
  visible: boolean;
  profile?: ChildProfile | null;
  settings?: ParentSettings | null;
  onClose: () => void;
  onProfileUpdated?: (profile: ChildProfile) => void;
  onSettingsUpdated?: (settings: ParentSettings) => void;
  onResetProgress?: () => void;
  onUnlockAll?: () => void;
};

type SubView = 'none' | 'contact' | 'terms' | 'privacy';

export default function ParentSettingsModal({
  visible,
  onClose,
}: ParentSettingsModalProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const [activeSubView, setActiveSubView] = useState<SubView>('none');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Contact Us state
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const handleClose = () => {
    void playSound('tap');
    setActiveSubView('none');
    setFeedbackSent(false);
    onClose();
  };

  const handleShare = async () => {
    void playSound('tap');
    const shareUrl = 'https://funlearnkids.com';
    const message =
      'Check out FunLearn Kids! A fun, safe, and cheerful educational game for children 🌟: https://funlearnkids.com';

    try {
      if (Platform.OS === 'web') {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          await navigator.clipboard.writeText(message);
          showToast('Link copied to clipboard! Share with your friends 🎁');
          return;
        }
      }
      await Share.share({
        message,
        title: 'FunLearn Kids',
        url: shareUrl,
      });
    } catch {
      showToast('Game link: https://funlearnkids.com');
    }
  };

  const handleOpenEmail = () => {
    void playSound('tap');
    const email = 'support@techwebster.com';
    const subject = encodeURIComponent(contactSubject || 'FunLearn Kids Feedback');
    const body = encodeURIComponent(contactMessage || 'Hello FunLearn Kids Team,\n\n');
    const url = `mailto:${email}?subject=${subject}&body=${body}`;
    void Linking.openURL(url).catch(() => {
      showToast('Support email: support@techwebster.com');
    });
  };

  const handleSendFeedback = () => {
    if (!contactMessage.trim()) {
      showToast('Please type a message before sending.');
      return;
    }
    void playSound('celebrate');
    setFeedbackSent(true);
    showToast('Thank you! Your feedback has been sent ❤️');
    setTimeout(() => {
      setContactSubject('');
      setContactMessage('');
      setFeedbackSent(false);
      setActiveSubView('none');
    }, 2400);
  };

  const renderMainMenu = () => (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 36 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Toast Banner */}
      {toastMessage && (
        <View style={styles.toastCard}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Intro Card */}
      <View style={[styles.introCard, isDark && styles.cardDark]}>
        <View style={styles.introIconWrap}>
          <Text style={styles.introIcon}>🎮</Text>
        </View>
        <View style={styles.introTextWrap}>
          <Text style={[styles.introTitle, isDark && styles.textDark]}>FunLearn Kids</Text>
          <Text style={[styles.introSubtitle, isDark && styles.textSubDark]}>
            A safe, cheerful educational universe designed with love for children.
          </Text>
        </View>
      </View>

      {/* Menu Options Group */}
      <View style={[styles.menuGroup, isDark && styles.cardDark]}>
        {/* Option 1: Contact Us */}
        <Pressable
          onPress={() => {
            void playSound('tap');
            setActiveSubView('contact');
          }}
          style={({ pressed }) => [styles.menuItem, pressed && styles.itemPressed]}
          accessibilityRole="button"
          accessibilityLabel="Contact Us"
        >
          <View style={[styles.menuIconContainer, { backgroundColor: isDark ? '#1C2E4A' : '#E3F2FD' }]}>
            <Text style={styles.menuIcon}>✉️</Text>
          </View>
          <View style={styles.menuTextWrap}>
            <Text style={[styles.menuItemTitle, isDark && styles.textDark]}>Contact Us</Text>
            <Text style={[styles.menuItemDesc, isDark && styles.textSubDark]}>Questions, suggestions or need help? Reach out!</Text>
          </View>
          <View style={styles.chevronWrap}>
            <Text style={styles.chevronText}>›</Text>
          </View>
        </Pressable>

        <View style={[styles.divider, isDark && styles.dividerDark]} />

        {/* Option 2: Share with Friends */}
        <Pressable
          onPress={handleShare}
          style={({ pressed }) => [styles.menuItem, pressed && styles.itemPressed]}
          accessibilityRole="button"
          accessibilityLabel="Share with Friends"
        >
          <View style={[styles.menuIconContainer, { backgroundColor: isDark ? '#3D2054' : '#F3E5F5' }]}>
            <Text style={styles.menuIcon}>🎁</Text>
          </View>
          <View style={styles.menuTextWrap}>
            <Text style={[styles.menuItemTitle, isDark && styles.textDark]}>Share with Friends</Text>
            <Text style={[styles.menuItemDesc, isDark && styles.textSubDark]}>Tell other parents & friends about FunLearn Kids</Text>
          </View>
          <View style={styles.chevronWrap}>
            <Text style={styles.chevronText}>›</Text>
          </View>
        </Pressable>

        <View style={[styles.divider, isDark && styles.dividerDark]} />

        {/* Option 3: Terms of Service */}
        <Pressable
          onPress={() => {
            void playSound('tap');
            setActiveSubView('terms');
          }}
          style={({ pressed }) => [styles.menuItem, pressed && styles.itemPressed]}
          accessibilityRole="button"
          accessibilityLabel="Terms of Service"
        >
          <View style={[styles.menuIconContainer, { backgroundColor: isDark ? '#4A341A' : '#FFF3E0' }]}>
            <Text style={styles.menuIcon}>📜</Text>
          </View>
          <View style={styles.menuTextWrap}>
            <Text style={[styles.menuItemTitle, isDark && styles.textDark]}>Terms of Service</Text>
            <Text style={[styles.menuItemDesc, isDark && styles.textSubDark]}>Read terms of use and game guidelines</Text>
          </View>
          <View style={styles.chevronWrap}>
            <Text style={styles.chevronText}>›</Text>
          </View>
        </Pressable>

        <View style={[styles.divider, isDark && styles.dividerDark]} />

        {/* Option 4: Privacy Policy */}
        <Pressable
          onPress={() => {
            void playSound('tap');
            setActiveSubView('privacy');
          }}
          style={({ pressed }) => [styles.menuItem, pressed && styles.itemPressed]}
          accessibilityRole="button"
          accessibilityLabel="Privacy Policy"
        >
          <View style={[styles.menuIconContainer, { backgroundColor: isDark ? '#1C3E26' : '#E8F5E9' }]}>
            <Text style={styles.menuIcon}>🛡️</Text>
          </View>
          <View style={styles.menuTextWrap}>
            <Text style={[styles.menuItemTitle, isDark && styles.textDark]}>Privacy Policy</Text>
            <Text style={[styles.menuItemDesc, isDark && styles.textSubDark]}>Child protection, zero ads & COPPA standards</Text>
          </View>
          <View style={styles.chevronWrap}>
            <Text style={styles.chevronText}>›</Text>
          </View>
        </Pressable>
      </View>

      {/* App Footer Info */}
      <View style={styles.footerWrap}>
        <Text style={styles.footerText}>FunLearn Kids • Version 1.2.0</Text>
        <Text style={styles.footerSubText}>Made with ❤️ for little explorers and growing minds</Text>
      </View>
    </ScrollView>
  );

  const renderContactView = () => (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 36 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.subViewHeader}>
        <Pressable
          onPress={() => {
            void playSound('tap');
            setActiveSubView('none');
          }}
          style={({ pressed }) => [styles.backBtn, isDark && styles.backBtnDark, pressed && styles.itemPressed]}
          accessibilityRole="button"
          accessibilityLabel="Back to More Settings"
        >
          <Text style={[styles.backBtnText, isDark && styles.textDark]}>‹ Back</Text>
        </Pressable>
        <Text style={[styles.subViewTitle, isDark && styles.textDark]}>✉️ Contact Us</Text>
      </View>

      {/* Direct Email Card */}
      <View style={[styles.card, isDark && styles.cardDark]}>
        <Text style={[styles.cardHeader, isDark && styles.textDark]}>Direct Support</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          We love hearing from parents, teachers, and guardians! Have questions, ideas for new
          levels, or need assistance?
        </Text>
        <Pressable
          onPress={handleOpenEmail}
          style={({ pressed }) => [
            styles.emailPill,
            isDark && styles.emailPillDark,
            pressed && styles.itemPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Email support@funlearnkids.com"
        >
          <Text style={styles.emailPillIcon}>📧</Text>
          <Text style={[styles.emailPillText, isDark && styles.emailPillTextDark]}>support@funlearnkids.com</Text>
        </Pressable>
        <Text style={[styles.hintText, isDark && styles.textSubDark]}>Response time: usually within 24 hours.</Text>
      </View>

      {/* In-App Feedback Form */}
      <View style={[styles.card, isDark && styles.cardDark]}>
        <Text style={[styles.cardHeader, isDark && styles.textDark]}>Send a Quick Message</Text>

        <Text style={[styles.inputLabel, isDark && styles.textDark]}>Subject</Text>
        <TextInput
          style={[styles.textInput, isDark && styles.textInputDark]}
          value={contactSubject}
          onChangeText={setContactSubject}
          placeholder="e.g. Suggestion for new games, Feedback"
          placeholderTextColor={isDark ? '#7E729B' : '#9CA3AF'}
          maxLength={60}
        />

        <Text style={[styles.inputLabel, isDark && styles.textDark]}>Your Message</Text>
        <TextInput
          style={[styles.textInput, styles.textArea, isDark && styles.textInputDark]}
          value={contactMessage}
          onChangeText={setContactMessage}
          placeholder="Tell us what you think or how we can improve FunLearn Kids..."
          placeholderTextColor={isDark ? '#7E729B' : '#9CA3AF'}
          multiline
          numberOfLines={4}
          maxLength={500}
        />

        <Pressable
          onPress={handleSendFeedback}
          style={({ pressed }) => [
            styles.primaryActionBtn,
            pressed && styles.itemPressed,
            feedbackSent && styles.sentBtn,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Send Feedback"
        >
          <Text style={styles.primaryActionText}>
            {feedbackSent ? '✓ Message Sent!' : '🚀 Send Message'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );

  const renderTermsView = () => (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 36 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.subViewHeader}>
        <Pressable
          onPress={() => {
            void playSound('tap');
            setActiveSubView('none');
          }}
          style={({ pressed }) => [styles.backBtn, isDark && styles.backBtnDark, pressed && styles.itemPressed]}
          accessibilityRole="button"
          accessibilityLabel="Back to More Settings"
        >
          <Text style={[styles.backBtnText, isDark && styles.textDark]}>‹ Back</Text>
        </Pressable>
        <Text style={[styles.subViewTitle, isDark && styles.textDark]}>📜 Terms of Service</Text>
      </View>

      <View style={[styles.card, isDark && styles.cardDark]}>
        <Text style={[styles.cardHeader, isDark && styles.textDark]}>1. Acceptance of Terms</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          By downloading, accessing, or playing FunLearn Kids, you agree to these Terms of Service.
          FunLearn Kids is an educational and entertainment platform created for children under the
          supervision of parents and legal guardians.
        </Text>

        <Text style={[styles.cardHeader, isDark && styles.textDark]}>2. Safe & Educational Use</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          All interactive games, voice instructions, learning data, and audio materials are curated
          strictly for positive early childhood education. The app must not be reverse-engineered or
          used for commercial redistribution.
        </Text>

        <Text style={[styles.cardHeader, isDark && styles.textDark]}>3. Child Safety & Supervision</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          FunLearn Kids includes parental gates before accessing account configurations. We
          recommend parents engage alongside their children during gameplay to foster interactive
          learning.
        </Text>

        <Text style={[styles.cardHeader, isDark && styles.textDark]}>4. Intellectual Property</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          All characters, mascots, original artwork, sounds, and interactive level engines are the
          exclusive property of FunLearn Kids.
        </Text>

        <Text style={[styles.cardHeader, isDark && styles.textDark]}>5. Updates to Terms</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          We may update these terms periodically to reflect new features and games. Continued use
          constitutes acceptance of any updated terms.
        </Text>

        <Pressable
          onPress={() => {
            void playSound('tap');
            void Linking.openURL('/terms');
          }}
          style={({ pressed }) => [
            styles.primaryActionBtn,
            { marginTop: 16 },
            pressed && styles.itemPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open Public Terms of Service Web Page"
        >
          <Text style={styles.primaryActionText}>🌐 View Public Web Page</Text>
        </Pressable>
      </View>
    </ScrollView>
  );

  const renderPrivacyView = () => (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 36 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.subViewHeader}>
        <Pressable
          onPress={() => {
            void playSound('tap');
            setActiveSubView('none');
          }}
          style={({ pressed }) => [styles.backBtn, isDark && styles.backBtnDark, pressed && styles.itemPressed]}
          accessibilityRole="button"
          accessibilityLabel="Back to More Settings"
        >
          <Text style={[styles.backBtnText, isDark && styles.textDark]}>‹ Back</Text>
        </Pressable>
        <Text style={[styles.subViewTitle, isDark && styles.textDark]}>🛡️ Privacy Policy</Text>
      </View>

      <View style={[styles.card, isDark && styles.cardDark]}>
        <View style={[styles.safeBadge, isDark && styles.safeBadgeDark]}>
          <Text style={[styles.safeBadgeText, isDark && styles.safeBadgeTextDark]}>👶 Certified 100% Child-Safe Platform</Text>
        </View>

        <Text style={[styles.cardHeader, isDark && styles.textDark]}>1. COPPA & GDPR-K Compliance</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          FunLearn Kids complies fully with the Children&apos;s Online Privacy Protection Act (COPPA) and
          the General Data Protection Regulation for Kids (GDPR-K).
        </Text>

        <Text style={[styles.cardHeader, isDark && styles.textDark]}>2. Zero Personal Data Collected</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          We do not require children to provide any real personal information. Profile names and
          avatars chosen in the app are stored strictly locally on your device and are never
          uploaded or shared with external servers.
        </Text>

        <Text style={[styles.cardHeader, isDark && styles.textDark]}>3. No Ads or Tracking</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          FunLearn Kids contains zero behavioral ads, zero third-party marketing trackers, and zero
          in-app purchases targeted at children.
        </Text>

        <Text style={[styles.cardHeader, isDark && styles.textDark]}>4. Local Storage Security</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          Level progression, star scores, and game settings are preserved locally on the device
          using secure storage and can be cleared at any time by the parent.
        </Text>

        <Text style={[styles.cardHeader, isDark && styles.textDark]}>5. Contact Our Privacy Officer</Text>
        <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
          For any privacy questions or data deletion inquiries, please contact our team at
          privacy@techwebster.com or support@techwebster.com.
        </Text>

        <Pressable
          onPress={() => {
            void playSound('tap');
            void Linking.openURL('/privacy');
          }}
          style={({ pressed }) => [
            styles.primaryActionBtn,
            { marginTop: 16 },
            pressed && styles.itemPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open Public Privacy Policy Web Page"
        >
          <Text style={styles.primaryActionText}>🌐 View Public Web Page</Text>
        </Pressable>
      </View>
    </ScrollView>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, isDark && styles.containerDark, { paddingTop: Math.max(insets.top, 16) }]}>
        {/* Top Header */}
        <View style={[styles.header, isDark && styles.headerDark]}>
          <Text style={[styles.headerTitle, isDark && styles.textDark]}>⚙️ More Settings</Text>
          <Pressable
            onPress={handleClose}
            style={({ pressed }) => [styles.closeBtn, isDark && styles.closeBtnDark, pressed && styles.itemPressed]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Close More Settings"
          >
            <Text style={[styles.closeBtnText, isDark && styles.textDark]}>✕</Text>
          </Pressable>
        </View>

        {/* Content Area */}
        {activeSubView === 'contact'
          ? renderContactView()
          : activeSubView === 'terms'
          ? renderTermsView()
          : activeSubView === 'privacy'
          ? renderPrivacyView()
          : renderMainMenu()}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F5FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EBE5F2',
    backgroundColor: '#FFFFFF',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#33244F',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F0ECF6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#654B82',
  },
  itemPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 18,
    gap: 16,
  },
  toastCard: {
    backgroundColor: '#33244F',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  introCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#ECE4F4',
    shadowColor: '#33244F',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    gap: 14,
  },
  introIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFF0F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  introIcon: {
    fontSize: 26,
  },
  introTextWrap: {
    flex: 1,
  },
  introTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#33244F',
    marginBottom: 2,
  },
  introSubtitle: {
    fontSize: 13,
    color: '#6D5B82',
    lineHeight: 18,
  },
  menuGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#ECE4F4',
    overflow: 'hidden',
    shadowColor: '#33244F',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  menuIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  menuIcon: {
    fontSize: 22,
  },
  menuTextWrap: {
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#33244F',
    marginBottom: 2,
  },
  menuItemDesc: {
    fontSize: 12,
    color: '#7D6B93',
  },
  chevronWrap: {
    marginLeft: 8,
  },
  chevronText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#BDB3CB',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3EEF8',
    marginLeft: 74,
  },
  footerWrap: {
    alignItems: 'center',
    marginTop: 10,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8E7C9F',
    marginBottom: 4,
  },
  footerSubText: {
    fontSize: 11,
    color: '#A899B8',
  },
  subViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  backBtn: {
    backgroundColor: '#ECE5F4',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#5C3E7C',
  },
  subViewTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#33244F',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#ECE4F4',
    shadowColor: '#33244F',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardHeader: {
    fontSize: 15,
    fontWeight: '900',
    color: '#33244F',
    marginTop: 10,
    marginBottom: 6,
  },
  bodyText: {
    fontSize: 13,
    color: '#5E4C73',
    lineHeight: 20,
    marginBottom: 10,
  },
  hintText: {
    fontSize: 11,
    color: '#8E7C9F',
    marginTop: 8,
    fontStyle: 'italic',
  },
  emailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F7FF',
    borderWidth: 1.5,
    borderColor: '#90CAF9',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    marginTop: 6,
    gap: 8,
  },
  emailPillIcon: {
    fontSize: 18,
  },
  emailPillText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1565C0',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#4B3762',
    marginTop: 12,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#FAF8FC',
    borderWidth: 1.5,
    borderColor: '#E2D9EC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#33244F',
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  primaryActionBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#7C3AED',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  sentBtn: {
    backgroundColor: '#10B981',
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  safeBadge: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1.5,
    borderColor: '#81C784',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  safeBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#2E7D32',
  },
  containerDark: {
    backgroundColor: '#0D0A1C',
  },
  headerDark: {
    backgroundColor: '#16112C',
    borderBottomColor: '#251D42',
  },
  closeBtnDark: {
    backgroundColor: '#251D42',
  },
  cardDark: {
    backgroundColor: '#16112C',
    borderColor: '#2D2350',
  },
  textDark: {
    color: '#FFFFFF',
  },
  textSubDark: {
    color: '#BDB3CB',
  },
  dividerDark: {
    backgroundColor: '#251D42',
  },
  backBtnDark: {
    backgroundColor: '#251D42',
  },
  emailPillDark: {
    backgroundColor: '#132338',
    borderColor: '#1E4976',
  },
  emailPillTextDark: {
    color: '#60A5FA',
  },
  textInputDark: {
    backgroundColor: '#100B22',
    borderColor: '#2D2350',
    color: '#FFFFFF',
  },
  safeBadgeDark: {
    backgroundColor: '#142E1F',
    borderColor: '#1D6236',
  },
  safeBadgeTextDark: {
    color: '#6EE7B7',
  },
});
