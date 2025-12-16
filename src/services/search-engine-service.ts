/**
 * Search Engine Service
 * Handles web search functionality with multiple search engines
 */

import type { SearchEngine } from '../types';

export interface SearchEngineConfig {
  name: string;
  displayName: string;
  searchUrl: string;
  icon: string;
  placeholder: string;
}

export const SEARCH_ENGINES: Record<SearchEngine, SearchEngineConfig> = {
  google: {
    name: 'google',
    displayName: 'Google',
    searchUrl: 'https://www.google.com/search?q=',
    icon: '🔍',
    placeholder: 'Search with Google...',
  },
  bing: {
    name: 'bing',
    displayName: 'Bing',
    searchUrl: 'https://www.bing.com/search?q=',
    icon: '🔎',
    placeholder: 'Search with Bing...',
  },
  baidu: {
    name: 'baidu',
    displayName: '百度',
    searchUrl: 'https://www.baidu.com/s?wd=',
    icon: '🔍',
    placeholder: '使用百度搜索...',
  },
};

/**
 * Get search engine configuration
 */
export function getSearchEngineConfig(engine: SearchEngine): SearchEngineConfig {
  return SEARCH_ENGINES[engine];
}

/**
 * Build search URL for a query
 */
export function buildSearchUrl(query: string, engine: SearchEngine): string {
  const config = getSearchEngineConfig(engine);
  return config.searchUrl + encodeURIComponent(query);
}

/**
 * Perform web search (opens in new tab)
 */
export function performWebSearch(query: string, engine: SearchEngine): void {
  if (!query.trim()) return;
  
  const searchUrl = buildSearchUrl(query, engine);
  window.open(searchUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Get all available search engines
 */
export function getAllSearchEngines(): SearchEngineConfig[] {
  return Object.values(SEARCH_ENGINES);
}
