import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import * as fc from 'fast-check';
import Settings from './Settings';
import type { Settings as SettingsType } from '../types';

// Generator for valid settings
const settingsArbitrary = (): fc.Arbitrary<SettingsType> => {
  return fc.record({
    theme: fc.constantFrom('light' as const, 'dark' as const, 'auto' as const),
    layout: fc.constantFrom('grid' as const, 'list' as const, 'compact' as const),
    gridColumns: fc.integer({ min: 2, max: 6 }),
    showFavicons: fc.boolean(),
    showRecentSection: fc.boolean(),
    showFrequentSection: fc.boolean(),
    recentCount: fc.integer({ min: 1, max: 20 }),
    frequentCount: fc.integer({ min: 1, max: 20 }),
    searchPlaceholder: fc.string({ minLength: 1, maxLength: 50 }),
    backgroundImage: fc.option(fc.webUrl(), { nil: undefined }),
    customCSS: fc.option(fc.string(), { nil: undefined }),
  });
};

describe('Settings Property Tests', () => {
  afterEach(() => {
    cleanup();
  });

  /**
   * Feature: bookmark-tab-manager, Property 18: Theme changes apply immediately
   * Validates: Requirements 7.2
   */
  it('property: theme changes apply immediately without page reload', async () => {
    await fc.assert(
      fc.asyncProperty(
        settingsArbitrary(),
        fc.constantFrom('light' as const, 'dark' as const, 'auto' as const),
        async (initialSettings, newTheme) => {
          // Skip if the new theme is the same as initial
          fc.pre(initialSettings.theme !== newTheme);

          const onUpdateSettings = vi.fn();

          const { rerender, unmount, container } = render(
            <Settings settings={initialSettings} onUpdateSettings={onUpdateSettings} />
          );

          // Click the new theme button
          const themeButton = container.querySelector(`[data-testid="theme-${newTheme}"]`) as HTMLElement;
          fireEvent.click(themeButton);

          // Verify onUpdateSettings was called immediately
          expect(onUpdateSettings).toHaveBeenCalledTimes(1);
          
          // Verify the settings object passed has the new theme
          const updatedSettings = onUpdateSettings.mock.calls[0][0];
          expect(updatedSettings.theme).toBe(newTheme);

          // Verify all other settings remain unchanged
          expect(updatedSettings.layout).toBe(initialSettings.layout);
          expect(updatedSettings.gridColumns).toBe(initialSettings.gridColumns);
          expect(updatedSettings.showRecentSection).toBe(initialSettings.showRecentSection);
          expect(updatedSettings.showFrequentSection).toBe(initialSettings.showFrequentSection);

          // Simulate the parent component updating the prop (immediate application)
          rerender(<Settings settings={updatedSettings} onUpdateSettings={onUpdateSettings} />);

          // Verify the UI reflects the new theme immediately
          const updatedThemeButton = container.querySelector(`[data-testid="theme-${newTheme}"]`) as HTMLElement;
          expect(updatedThemeButton).toHaveClass('from-blue-500');
          
          // Clean up after each iteration
          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: bookmark-tab-manager, Property 19: Layout switching rearranges display
   * Validates: Requirements 7.3
   */
  it('property: layout switching produces different visual arrangement', async () => {
    await fc.assert(
      fc.asyncProperty(
        settingsArbitrary(),
        fc.constantFrom('grid' as const, 'list' as const, 'compact' as const),
        async (initialSettings, newLayout) => {
          // Skip if the new layout is the same as initial
          fc.pre(initialSettings.layout !== newLayout);

          const onUpdateSettings = vi.fn();

          const { rerender, unmount, container } = render(
            <Settings settings={initialSettings} onUpdateSettings={onUpdateSettings} />
          );

          // Click the new layout button
          const layoutButton = container.querySelector(`[data-testid="layout-${newLayout}"]`) as HTMLElement;
          fireEvent.click(layoutButton);

          // Verify onUpdateSettings was called immediately
          expect(onUpdateSettings).toHaveBeenCalledTimes(1);
          
          // Verify the settings object passed has the new layout
          const updatedSettings = onUpdateSettings.mock.calls[0][0];
          expect(updatedSettings.layout).toBe(newLayout);

          // Verify all other settings remain unchanged
          expect(updatedSettings.theme).toBe(initialSettings.theme);
          expect(updatedSettings.gridColumns).toBe(initialSettings.gridColumns);
          expect(updatedSettings.showRecentSection).toBe(initialSettings.showRecentSection);
          expect(updatedSettings.showFrequentSection).toBe(initialSettings.showFrequentSection);

          // Simulate the parent component updating the prop (immediate application)
          rerender(<Settings settings={updatedSettings} onUpdateSettings={onUpdateSettings} />);

          // Verify the UI reflects the new layout immediately
          const updatedLayoutButton = container.querySelector(`[data-testid="layout-${newLayout}"]`) as HTMLElement;
          expect(updatedLayoutButton).toHaveClass('from-blue-500');
          
          // Clean up after each iteration
          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });
});
