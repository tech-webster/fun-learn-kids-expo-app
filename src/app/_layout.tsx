import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Platform, StyleSheet, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import WelcomeIntroScreen from '@/components/WelcomeIntroScreen';
import { isIntroActive, subscribeIntroState } from '@/utils/introState';
import { useAppTheme } from '@/utils/themeState';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const { isDark } = useAppTheme();
  const [introVisible, setIntroVisible] = useState(false);
  const pathname = usePathname();
  const isPrivacyPage = pathname === '/privacy' || pathname.startsWith('/privacy');

  useEffect(() => {
    // Sync to the real intro state after mount (avoids SSR/client hydration mismatch)
    setIntroVisible(isIntroActive());
    return subscribeIntroState((visible) => {
      setIntroVisible(visible);
    });
  }, []);

  const showIntro = introVisible && !isPrivacyPage;
  const hideTabs = showIntro || isPrivacyPage;

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <View
        style={[
          styles.outerContainer,
          isDark && styles.outerContainerDark,
          isPrivacyPage && (isDark ? styles.privacyOuterDark : styles.privacyOuterLight),
        ]}
      >
        <View
          style={[
            styles.phoneFrame,
            isPrivacyPage && styles.privacyFrame,
          ]}
        >
          {!isPrivacyPage && <AnimatedSplashOverlay />}
          <AppTabs hideTabs={hideTabs} />
          {showIntro && <WelcomeIntroScreen onPlay={() => setIntroVisible(false)} />}
        </View>
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#3B0764',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerContainerDark: {
    backgroundColor: '#07050F',
  },
  privacyOuterLight: {
    backgroundColor: '#F8FAFC',
  },
  privacyOuterDark: {
    backgroundColor: '#07050F',
  },
  phoneFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0 0 40px rgba(0, 0, 0, 0.45)',
        }
      : {}),
  },
  privacyFrame: {
    maxWidth: Platform.OS === 'web' ? 880 : undefined,
    ...(Platform.OS === 'web'
      ? {
          boxShadow: 'none',
        }
      : {}),
  },
});
