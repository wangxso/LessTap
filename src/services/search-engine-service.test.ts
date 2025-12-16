import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getSearchEngineConfig,
  buildSearchUrl,
  performWebSearch,
  getAllSearchEngines,
  SEARCH_ENGINES,
} from './search-engine-service';

describe('Search Engine Service', () => {
  describe('getSearchEngineConfig', () => {
    it('should return Google config', () => {
      const config = getSearchEngineConfig('google');
      expect(config.name).toBe('google');
      expect(config.displayName).toBe('Google');
      expect(config.searchUrl).toBe('https://www.google.com/search?q=');
    });

    it('should return Bing config', () => {
      const config = getSearchEngineConfig('bing');
      expect(config.name).toBe('bing');
      expect(config.displayName).toBe('Bing');
      expect(config.searchUrl).toBe('https://www.bing.com/search?q=');
    });

    it('should return Baidu config', () => {
      const config = getSearchEngineConfig('baidu');
      expect(config.name).toBe('baidu');
      expect(config.displayName).toBe('百度');
      expect(config.searchUrl).toBe('https://www.baidu.com/s?wd=');
    });
  });

  describe('buildSearchUrl', () => {
    it('should build Google search URL', () => {
      const url = buildSearchUrl('test query', 'google');
      expect(url).toBe('https://www.google.com/search?q=test%20query');
    });

    it('should build Bing search URL', () => {
      const url = buildSearchUrl('test query', 'bing');
      expect(url).toBe('https://www.bing.com/search?q=test%20query');
    });

    it('should build Baidu search URL', () => {
      const url = buildSearchUrl('测试查询', 'baidu');
      expect(url).toBe('https://www.baidu.com/s?wd=%E6%B5%8B%E8%AF%95%E6%9F%A5%E8%AF%A2');
    });

    it('should encode special characters', () => {
      const url = buildSearchUrl('test & query', 'google');
      expect(url).toBe('https://www.google.com/search?q=test%20%26%20query');
    });

    it('should handle empty query', () => {
      const url = buildSearchUrl('', 'google');
      expect(url).toBe('https://www.google.com/search?q=');
    });
  });

  describe('performWebSearch', () => {
    let windowOpenSpy: any;

    beforeEach(() => {
      windowOpenSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    });

    afterEach(() => {
      windowOpenSpy.mockRestore();
    });

    it('should open Google search in new tab', () => {
      performWebSearch('test query', 'google');
      expect(windowOpenSpy).toHaveBeenCalledWith(
        'https://www.google.com/search?q=test%20query',
        '_blank',
        'noopener,noreferrer'
      );
    });

    it('should open Bing search in new tab', () => {
      performWebSearch('test query', 'bing');
      expect(windowOpenSpy).toHaveBeenCalledWith(
        'https://www.bing.com/search?q=test%20query',
        '_blank',
        'noopener,noreferrer'
      );
    });

    it('should open Baidu search in new tab', () => {
      performWebSearch('测试', 'baidu');
      expect(windowOpenSpy).toHaveBeenCalledWith(
        'https://www.baidu.com/s?wd=%E6%B5%8B%E8%AF%95',
        '_blank',
        'noopener,noreferrer'
      );
    });

    it('should not open tab for empty query', () => {
      performWebSearch('', 'google');
      expect(windowOpenSpy).not.toHaveBeenCalled();
    });

    it('should not open tab for whitespace-only query', () => {
      performWebSearch('   ', 'google');
      expect(windowOpenSpy).not.toHaveBeenCalled();
    });
  });

  describe('getAllSearchEngines', () => {
    it('should return all search engines', () => {
      const engines = getAllSearchEngines();
      expect(engines).toHaveLength(3);
      expect(engines.map(e => e.name)).toEqual(['google', 'bing', 'baidu']);
    });

    it('should return engines with all required properties', () => {
      const engines = getAllSearchEngines();
      engines.forEach(engine => {
        expect(engine).toHaveProperty('name');
        expect(engine).toHaveProperty('displayName');
        expect(engine).toHaveProperty('searchUrl');
        expect(engine).toHaveProperty('icon');
        expect(engine).toHaveProperty('placeholder');
      });
    });
  });

  describe('SEARCH_ENGINES constant', () => {
    it('should have all three engines', () => {
      expect(Object.keys(SEARCH_ENGINES)).toEqual(['google', 'bing', 'baidu']);
    });

    it('should have valid URLs', () => {
      Object.values(SEARCH_ENGINES).forEach(engine => {
        expect(engine.searchUrl).toMatch(/^https:\/\//);
      });
    });

    it('should have non-empty display names', () => {
      Object.values(SEARCH_ENGINES).forEach(engine => {
        expect(engine.displayName.length).toBeGreaterThan(0);
      });
    });

    it('should have icons', () => {
      Object.values(SEARCH_ENGINES).forEach(engine => {
        expect(engine.icon.length).toBeGreaterThan(0);
      });
    });
  });
});
