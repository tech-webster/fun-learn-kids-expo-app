/**
 * FunLearn Kids — App Color Scheme Hook
 *
 * Reflects the user's chosen theme preference (Default Light vs Dark Mode)
 * rather than strictly OS settings, enabling full-app theme switching on demand.
 */

import { useEffect, useState } from 'react';
import { isDarkActive, subscribeThemeState } from '@/utils/themeState';

export function useColorScheme(): 'light' | 'dark' {
  const [isDark, setIsDark] = useState<boolean>(() => isDarkActive());

  useEffect(() => {
    return subscribeThemeState((dark) => {
      setIsDark(dark);
    });
  }, []);

  return isDark ? 'dark' : 'light';
}
