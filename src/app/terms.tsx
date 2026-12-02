import React from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useAppTheme } from '@/utils/themeState';

export default function TermsOfServiceScreen() {
  const router = useRouter();
  const { isDark } = useAppTheme();

  const handleOpenEmail = () => {
    void Linking.openURL('mailto:support@techwebster.com?subject=Terms%20Question%20-%20FunLearn%20Kids');
  };

  const handleOpenWebsite = () => {
    void Linking.openURL('https://techwebster.com');
  };

  const handleOpenPrivacy = () => {
    router.push('/privacy');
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
        <Text style={[styles.navTitle, isDark && styles.textDark]}>Terms of Service</Text>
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
              <Text style={styles.safeBadgeText}>📜 Fair &amp; Kid-Safe</Text>
            </View>
            <View style={styles.policyBadge}>
              <Text style={styles.policyBadgeText}>Parent-Supervised Learning</Text>
            </View>
          </View>
          <Text style={styles.heroTitle}>Terms of Service</Text>
          <Text style={styles.heroSubtitle}>
            Clear, transparent terms designed for families and guardians using FunLearn Kids.
          </Text>

          <View style={styles.metaRow}>
            <Text style={styles.metaText}>Developer: <Text style={styles.metaBold}>TechWebster</Text></Text>
            <Text style={styles.metaText}>Package: <Text style={styles.metaBold}>com.techwebster.funlearnkids</Text></Text>
            <Text style={styles.metaText}>Updated: <Text style={styles.metaBold}>December 2, 2026</Text></Text>
          </View>
        </View>

        {/* Summary Card */}
        <View style={[styles.card, styles.highlightCard, isDark && styles.highlightCardDark]}>
          <Text style={styles.highlightTitle}>✨ Family-Friendly Commitment</Text>
          <Text style={[styles.bodyText, { color: isDark ? '#A7F3D0' : '#166534' }]}>
            FunLearn Kids is a 100% ad-free early childhood educational app with no subscriptions, no hidden purchases, and no personal data collection.
          </Text>
        </View>

        {/* Section 1 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>1. Acceptance of Terms</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            By downloading, accessing, or playing FunLearn Kids, you agree to these Terms of Service. FunLearn Kids is an educational and entertainment platform created for children under the supervision of parents and legal guardians.
          </Text>
        </View>

        {/* Section 2 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>2. Safe &amp; Educational Use</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            All interactive games, voice instructions, learning data, and audio materials are curated strictly for positive early childhood education. You may use the app for personal, non-commercial family or classroom learning, and it must not be reverse-engineered, copied, or used for commercial redistribution.
          </Text>
        </View>

        {/* Section 3 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>3. Child Safety &amp; Supervision</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            FunLearn Kids includes parental gates before accessing settings, external links, or data-reset options. We recommend parents and guardians engage alongside their children during gameplay to foster interactive learning.
          </Text>
        </View>

        {/* Section 4 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>4. Intellectual Property</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            All characters, mascots, original artwork, sounds, voice prompts, and interactive level engines in FunLearn Kids are the exclusive intellectual property of TechWebster and may not be reproduced or distributed without prior written permission.
          </Text>
        </View>

        {/* Section 5 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>5. Privacy &amp; Local Storage</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            Your use of FunLearn Kids is also governed by our Privacy Policy. All progress, stars, and preferences are stored strictly locally on your device.
          </Text>
          <Pressable
            onPress={handleOpenPrivacy}
            style={({ pressed }) => [styles.linkPill, { marginTop: 8 }, pressed && styles.btnPressed]}
            accessibilityRole="button"
            accessibilityLabel="View Privacy Policy"
          >
            <Text style={styles.linkIcon}>🛡️</Text>
            <Text style={styles.linkText}>Read Privacy Policy</Text>
          </Pressable>
        </View>

        {/* Section 6 */}
        <View style={[styles.card, isDark && styles.cardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>6. Updates to Terms &amp; Availability</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            We may update these terms or improve app features periodically to reflect new learning levels and regulatory standards. Continued use of FunLearn Kids after updates are posted constitutes acceptance of the revised terms.
          </Text>
        </View>

        {/* Section 7 */}
        <View style={[styles.card, styles.contactCard, isDark && styles.contactCardDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>7. Contact Developer</Text>
          <Text style={[styles.bodyText, isDark && styles.textSubDark]}>
            If you have any questions about these Terms of Service, please contact TechWebster:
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
