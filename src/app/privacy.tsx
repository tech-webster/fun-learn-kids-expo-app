import React from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useAppTheme } from '@/utils/themeState';

export default function PrivacyPolicyScreen() {
  const router = useRouter();
  const { isDark } = useAppTheme();

  const handleOpenEmail = () => {
    void Linking.openURL('mailto:support@techwebster.com?subject=Privacy%20Question%20-%20FunLearn%20Kids');
  };

  const handleOpenWebsite = () => {
    void Linking.openURL('https://techwebster.com');
  };

  return (
    <SafeAreaView style={[styles.container, isDark && styles.containerDark]} edges={['top', 'left', 'right']}>
      {/* Header bar */}
      <View style={[styles.navHeader, isDark && styles.navHeaderDark]}>
        <Pressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }}
          style={({ pressed }) => [styles.backBtn, pressed && styles.btnPressed]}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Text style={[styles.backBtnText, isDark && styles.textDark]}>‹ Back</Text>
        </Pressable>
        <Text style={[styles.navTitle, isDark && styles.textDark]}>Privacy Policy</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.badgeRow}>
            <View style={styles.safeBadge}>
              <Text style={styles.safeBadgeText}>🛡️ Certified Child-Safe</Text>
            </View>
            <View style={styles.policyBadge}>
              <Text style={styles.policyBadgeText}>Google Play Families Compliant</Text>
            </View>
          </View>
          <Text style={styles.heroTitle}>Privacy Policy</Text>
          <Text style={styles.heroSubtitle}>
            FunLearn Kids is built from the ground up to protect children&apos;s privacy and ensure a 100% safe, educational experience.
          </Text>

          <View style={styles.metaRow}>
            <Text style={styles.metaText}>Developer: <Text style={styles.metaBold}>TechWebster</Text></Text>
            <Text style={styles.metaText}>Package: <Text style={styles.metaBold}>com.techwebster.funlearnkids</Text></Text>
            <Text style={styles.metaText}>Updated: <Text style={styles.metaBold}>November 23, 2026</Text></Text>
          </View>
        </View>

        {/* Summary Card */}
        <View style={[styles.card, styles.highlightCard, isDark && styles.highlightCardDark]}>
          <Text style={styles.highlightTitle}>✨ Summary for Parents & Guardians</Text>
          <Text style={[styles.bodyText, { color: isDark ? '#A7F3D0' : '#166534' }]}>
            FunLearn Kids does NOT collect, store, transmit, or share any personal information. There are zero third-party advertisements, zero tracking cookies, and no in-app purchases. All learning progress stays strictly on your local device.
          </Text>
        </View>

        {/* Section 1 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>1. COPPA & GDPR-K Compliance</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            FunLearn Kids complies fully with the Children&apos;s Online Privacy Protection Act (COPPA), the EU General Data Protection Regulation (GDPR-K), and the Google Play Families Policy.
          </Text>
        </View>

        {/* Section 2 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>2. Zero Personal Data Collected</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            We never request, collect, or store any Personally Identifiable Information (PII) such as names, email addresses, phone numbers, location data, camera access, or microphone recordings. No user accounts or social logins are required.
          </Text>
        </View>

        {/* Section 3 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>3. Strictly Local Device Storage</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            Level progress (Levels 1–10), stars earned, streak records, player avatar choice, and audio settings are preserved exclusively within the device&apos;s sandboxed local storage (AsyncStorage). This data is never sent to external servers or cloud services.
          </Text>
        </View>

        {/* Section 4 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>4. 100% Ad-Free & No Third-Party Trackers</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            The app contains no third-party advertisements, behavioral targeting, marketing trackers, or cross-app analytics SDKs.
          </Text>
        </View>

        {/* Section 5 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>5. Educational Audio & Phonics</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            Letter sounds, word pronunciations, and rhymes are produced using embedded audio assets and the system&apos;s on-device text-to-speech engine. No speech or audio is ever recorded or uploaded.
          </Text>
        </View>

        {/* Section 6 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>6. Parental Gate & Data Deletion</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            Access to game settings and external links is protected by an adult math challenge gate. Parents may clear all progress at any time via Parental Settings &gt; Reset Progress, or by clearing storage in Android application settings.
          </Text>
        </View>

        {/* Section 7 */}
        <View style={[styles.card, styles.contactCard, isDark && styles.contactCardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>7. Contact Developer</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            If you have questions regarding this policy or child safety, please contact TechWebster:
          </Text>

          <Pressable
            onPress={handleOpenEmail}
            style={({ pressed }) => [styles.linkPill, pressed && styles.btnPressed]}
            accessibilityRole="button"
            accessibilityLabel="Email support"
          >
            <Text style={styles.linkIcon}>✉️</Text>
            <Text style={styles.linkText}>support@techwebster.com</Text>
          </Pressable>

          <Pressable
            onPress={handleOpenWebsite}
            style={({ pressed }) => [styles.linkPill, { marginTop: 8 }, pressed && styles.btnPressed]}
            accessibilityRole="button"
            accessibilityLabel="Visit website"
          >
            <Text style={styles.linkIcon}>🌐</Text>
            <Text style={styles.linkText}>https://techwebster.com</Text>
          </Pressable>
        </View>

        <View style={styles.footerWrap}>
          <Text style={[styles.footerText, isDark && styles.footerTextDark]}>
            © 2026 TechWebster. FunLearn Kids is designed with ❤️ for safe early childhood learning.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  containerDark: {
    backgroundColor: '#07050F',
  },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  navHeaderDark: {
    backgroundColor: '#130F26',
    borderBottomColor: '#251E45',
  },
  backBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  textDark: {
    color: '#F8FAFC',
  },
  textSubDark: {
    color: '#CBD5E1',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 48,
    gap: 14,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  heroCard: {
    backgroundColor: '#7B2FFF',
    borderRadius: 20,
    padding: 24,
    gap: 8,
    shadowColor: '#7B2FFF',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  safeBadge: {
    backgroundColor: '#00E676',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  safeBadgeText: {
    color: '#004D25',
    fontSize: 12,
    fontWeight: '800',
  },
  policyBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  policyBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.92)',
    lineHeight: 20,
  },
  metaRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    gap: 3,
  },
  metaText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
  },
  metaBold: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  cardDark: {
    backgroundColor: '#130F26',
    borderColor: '#251E45',
  },
  highlightCard: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  highlightCardDark: {
    backgroundColor: '#062817',
    borderColor: '#059669',
  },
  highlightTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#166534',
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#4A154B',
    marginBottom: 2,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 21,
    color: '#475569',
  },
  contactCard: {
    backgroundColor: '#FAF5FF',
    borderColor: '#E9D5FF',
  },
  contactCardDark: {
    backgroundColor: '#1E1035',
    borderColor: '#4A2373',
  },
  linkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#7B2FFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  linkIcon: {
    fontSize: 16,
  },
  linkText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  footerWrap: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  footerText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
  },
  footerTextDark: {
    color: '#64748B',
  },
});
