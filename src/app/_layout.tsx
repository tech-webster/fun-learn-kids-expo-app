import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Platform, StyleSheet, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { BrightnessOverlay } from '@/components/BrightnessOverlay';
import WelcomeIntroScreen from '@/components/WelcomeIntroScreen';
import { isIntroActive, subscribeIntroState } from '@/utils/introState';
import { isSplashActive, subscribeSplashState } from '@/utils/splashState';
import { useAppTheme } from '@/utils/themeState';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const { isDark } = useAppTheme();
  const [introVisible, setIntroVisible] = useState(isIntroActive());
  const [splashActive, setSplashActive] = useState(isSplashActive());
  const pathname = usePathname();
  const isLegalPage =
    pathname === '/privacy' ||
    pathname.startsWith('/privacy') ||
    pathname === '/terms' ||
    pathname.startsWith('/terms');

  useEffect(() => {
    // Sync to the real intro state after mount (avoids SSR/client hydration mismatch)
    setIntroVisible(isIntroActive());
    const unsubIntro = subscribeIntroState((visible) => {
      setIntroVisible(visible);
    });
    const unsubSplash = subscribeSplashState((active) => {
      setSplashActive(active);
    });
    return () => {
      unsubIntro();
      unsubSplash();
    };
  }, []);

  const showIntro = introVisible && !isLegalPage;
  const hideTabs = showIntro || isLegalPage;

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <View
        style={[
          styles.outerContainer,
          splashActive && styles.outerContainerSplash,
          isDark && styles.outerContainerDark,
          isLegalPage && (isDark ? styles.privacyOuterDark : styles.privacyOuterLight),
        ]}
      >
        <View
          style={[
            styles.phoneFrame,
            isLegalPage && styles.privacyFrame,
          ]}
        >
          <AppTabs hideTabs={hideTabs} />
          {showIntro && <WelcomeIntroScreen onPlay={() => setIntroVisible(false)} />}
          {!isLegalPage && <AnimatedSplashOverlay />}
          <BrightnessOverlay />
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
    backgroundColor: '#2BA1EB',
  },
  outerContainerSplash: {
    backgroundColor: '#E6F4FE',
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
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  privacyFrame: {
    maxWidth: Platform.OS === 'web' ? 880 : undefined,
    alignSelf: 'center',
    width: '100%',
  },
});
