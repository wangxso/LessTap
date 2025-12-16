import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTheme, getEffectiveTheme } from './useTheme';

describe('useTheme', () => {
  beforeEach(() => {
    // Reset the data-theme attribute before each test
    document.documentElement.removeAttribute('data-theme');
  });

  it('should apply light theme when theme is "light"', () => {
    renderHook(() => useTheme('light'));
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });

  it('should apply dark theme when theme is "dark"', () => {
    renderHook(() => useTheme('dark'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('should detect system preference when theme is "auto"', () => {
    // Mock matchMedia to return dark mode
    const mockMatchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    window.matchMedia = mockMatchMedia;

    renderHook(() => useTheme('auto'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('should update theme when theme prop changes', () => {
    const { rerender } = renderHook(({ theme }: { theme: 'light' | 'dark' | 'auto' }) => useTheme(theme), {
      initialProps: { theme: 'light' as 'light' | 'dark' | 'auto' },
    });

    expect(document.documentElement.getAttribute('data-theme')).toBeNull();

    rerender({ theme: 'dark' as 'light' | 'dark' | 'auto' });
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});

describe('getEffectiveTheme', () => {
  it('should return "light" when theme is "light"', () => {
    expect(getEffectiveTheme('light')).toBe('light');
  });

  it('should return "dark" when theme is "dark"', () => {
    expect(getEffectiveTheme('dark')).toBe('dark');
  });

  it('should return system preference when theme is "auto"', () => {
    // Mock matchMedia to return light mode
    const mockMatchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    window.matchMedia = mockMatchMedia;

    expect(getEffectiveTheme('auto')).toBe('light');
  });
});
