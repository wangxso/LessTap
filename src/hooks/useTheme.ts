import { useEffect } from 'react';
import type { Settings } from '../types';

/**
 * Hook to apply theme based on settings
 * Handles light, dark, and auto (system preference) modes
 */
export function useTheme(theme: Settings['theme']) {
  useEffect(() => {
    const applyTheme = (isDark: boolean) => {
      const root = document.documentElement;
      if (isDark) {
        root.setAttribute('data-theme', 'dark');
      } else {
        root.removeAttribute('data-theme');
      }
    };

    if (theme === 'auto') {
      // Detect system preference
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      
      // Apply initial theme
      applyTheme(mediaQuery.matches);

      // Listen for system theme changes
      const handleChange = (e: MediaQueryListEvent) => {
        applyTheme(e.matches);
      };

      mediaQuery.addEventListener('change', handleChange);

      // Cleanup listener
      return () => {
        mediaQuery.removeEventListener('change', handleChange);
      };
    } else {
      // Apply explicit theme
      applyTheme(theme === 'dark');
    }
  }, [theme]);
}

/**
 * Utility function to get the current effective theme
 * Returns 'light' or 'dark' based on settings and system preference
 */
export function getEffectiveTheme(theme: Settings['theme']): 'light' | 'dark' {
  if (theme === 'auto') {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    return mediaQuery.matches ? 'dark' : 'light';
  }
  return theme;
}
