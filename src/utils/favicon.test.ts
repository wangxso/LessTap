import { describe, it, expect, beforeEach } from 'vitest';
import {
  getFavicon,
  getFaviconFromTab,
  getChromeFaviconUrl,
  getGoogleFaviconUrl,
  getDefaultFavicon,
  clearFaviconCache,
  isFaviconCached,
  getFaviconCacheSize,
} from './favicon';

describe('Favicon Utility', () => {
  beforeEach(() => {
    clearFaviconCache();
  });

  describe('getDefaultFavicon', () => {
    it('should return a valid SVG data URL', () => {
      const defaultFavicon = getDefaultFavicon();
      expect(defaultFavicon).toContain('data:image/svg+xml');
      expect(defaultFavicon).toContain('svg');
    });
  });

  describe('getChromeFaviconUrl', () => {
    it('should generate Chrome favicon service URL for valid URL', () => {
      const url = 'https://example.com/page';
      const faviconUrl = getChromeFaviconUrl(url);
      expect(faviconUrl).toContain('chrome://favicon/size/32@1x/');
      expect(faviconUrl).toContain('https://example.com');
    });

    it('should handle custom size parameter', () => {
      const url = 'https://example.com';
      const faviconUrl = getChromeFaviconUrl(url, 64);
      expect(faviconUrl).toContain('chrome://favicon/size/64@1x/');
    });

    it('should return default favicon for invalid URL', () => {
      const invalidUrl = 'not-a-url';
      const faviconUrl = getChromeFaviconUrl(invalidUrl);
      expect(faviconUrl).toBe(getDefaultFavicon());
    });
  });

  describe('getGoogleFaviconUrl', () => {
    it('should generate Google favicon service URL for valid URL', () => {
      const url = 'https://example.com/page';
      const faviconUrl = getGoogleFaviconUrl(url);
      expect(faviconUrl).toContain('https://www.google.com/s2/favicons');
      expect(faviconUrl).toContain('domain=example.com');
      expect(faviconUrl).toContain('sz=32');
    });

    it('should handle custom size parameter', () => {
      const url = 'https://example.com';
      const faviconUrl = getGoogleFaviconUrl(url, 64);
      expect(faviconUrl).toContain('sz=64');
    });

    it('should return default favicon for invalid URL', () => {
      const invalidUrl = 'not-a-url';
      const faviconUrl = getGoogleFaviconUrl(invalidUrl);
      expect(faviconUrl).toBe(getDefaultFavicon());
    });
  });

  describe('getFavicon', () => {
    it('should return favicon URL for valid URL', () => {
      const url = 'https://example.com';
      const faviconUrl = getFavicon(url);
      expect(faviconUrl).toBeTruthy();
      expect(typeof faviconUrl).toBe('string');
    });

    it('should cache favicon URLs by default', () => {
      const url = 'https://example.com';
      const firstCall = getFavicon(url);
      expect(isFaviconCached(url)).toBe(true);
      
      const secondCall = getFavicon(url);
      expect(secondCall).toBe(firstCall);
    });

    it('should not cache when useCache is false', () => {
      const url = 'https://example.com';
      getFavicon(url, false);
      expect(isFaviconCached(url)).toBe(false);
    });

    it('should return default favicon for invalid URL', () => {
      const invalidUrl = 'not-a-url';
      const faviconUrl = getFavicon(invalidUrl);
      expect(faviconUrl).toBe(getDefaultFavicon());
    });
  });

  describe('getFaviconFromTab', () => {
    it('should use tab favIconUrl when available', () => {
      const tab = {
        url: 'https://example.com',
        title: 'Example',
        favIconUrl: 'https://example.com/custom-favicon.ico',
      } as chrome.tabs.Tab;

      const faviconUrl = getFaviconFromTab(tab);
      expect(faviconUrl).toBe('https://example.com/custom-favicon.ico');
    });

    it('should cache tab favicon URL', () => {
      const tab = {
        url: 'https://example.com',
        title: 'Example',
        favIconUrl: 'https://example.com/favicon.ico',
      } as chrome.tabs.Tab;

      getFaviconFromTab(tab);
      expect(isFaviconCached('https://example.com')).toBe(true);
    });

    it('should generate favicon from URL when favIconUrl is not available', () => {
      const tab = {
        url: 'https://example.com',
        title: 'Example',
      } as chrome.tabs.Tab;

      const faviconUrl = getFaviconFromTab(tab);
      expect(faviconUrl).toBeTruthy();
      expect(typeof faviconUrl).toBe('string');
    });

    it('should return default favicon when no URL is available', () => {
      const tab = {
        title: 'Example',
      } as chrome.tabs.Tab;

      const faviconUrl = getFaviconFromTab(tab);
      expect(faviconUrl).toBe(getDefaultFavicon());
    });
  });

  describe('Cache Management', () => {
    it('should track cache size correctly', () => {
      expect(getFaviconCacheSize()).toBe(0);
      
      getFavicon('https://example1.com');
      expect(getFaviconCacheSize()).toBe(1);
      
      getFavicon('https://example2.com');
      expect(getFaviconCacheSize()).toBe(2);
    });

    it('should clear cache correctly', () => {
      getFavicon('https://example1.com');
      getFavicon('https://example2.com');
      expect(getFaviconCacheSize()).toBe(2);
      
      clearFaviconCache();
      expect(getFaviconCacheSize()).toBe(0);
      expect(isFaviconCached('https://example1.com')).toBe(false);
    });

    it('should check cache correctly', () => {
      const url = 'https://example.com';
      expect(isFaviconCached(url)).toBe(false);
      
      getFavicon(url);
      expect(isFaviconCached(url)).toBe(true);
    });
  });
});
