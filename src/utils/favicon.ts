/**
 * Favicon utility for fetching and caching website favicons
 */

// In-memory cache for favicons
const faviconCache = new Map<string, string>();

// Default fallback icon (SVG data URL)
const DEFAULT_FAVICON = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="gray"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>';

/**
 * Get the Chrome Favicon Service URL for a given domain
 * @param url - The full URL or domain
 * @param size - Icon size (default: 32)
 * @returns Chrome Favicon Service URL
 */
export function getChromeFaviconUrl(url: string, size: number = 32): string {
  try {
    const urlObj = new URL(url);
    return `chrome://favicon/size/${size}@1x/${urlObj.origin}`;
  } catch {
    // If URL parsing fails, return default icon
    return DEFAULT_FAVICON;
  }
}

/**
 * Get the Google Favicon Service URL for a given domain (fallback)
 * @param url - The full URL or domain
 * @param size - Icon size (default: 32)
 * @returns Google Favicon Service URL
 */
export function getGoogleFaviconUrl(url: string, size: number = 32): string {
  try {
    const urlObj = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=${size}`;
  } catch {
    // If URL parsing fails, return default icon
    return DEFAULT_FAVICON;
  }
}

/**
 * Fetch favicon for a URL with caching
 * @param url - The URL to fetch favicon for
 * @param useCache - Whether to use cached favicon (default: true)
 * @returns Favicon URL (Chrome service, Google service, or default)
 */
export function getFavicon(url: string, useCache: boolean = true): string {
  // Check cache first
  if (useCache && faviconCache.has(url)) {
    return faviconCache.get(url)!;
  }

  // Try to generate favicon URL
  let faviconUrl: string;
  
  try {
    // In Chrome extension context, use Chrome's favicon service
    // This works for both extension pages and content scripts
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      faviconUrl = getChromeFaviconUrl(url);
    } else {
      // Fallback to Google's favicon service
      faviconUrl = getGoogleFaviconUrl(url);
    }
  } catch {
    faviconUrl = DEFAULT_FAVICON;
  }

  // Cache the result
  if (useCache) {
    faviconCache.set(url, faviconUrl);
  }

  return faviconUrl;
}

/**
 * Get favicon from tab's favIconUrl or generate one
 * @param tab - Chrome tab object
 * @returns Favicon URL
 */
export function getFaviconFromTab(tab: chrome.tabs.Tab): string {
  // Use tab's favicon if available
  if (tab.favIconUrl) {
    const faviconUrl = tab.favIconUrl;
    if (tab.url) {
      faviconCache.set(tab.url, faviconUrl);
    }
    return faviconUrl;
  }

  // Otherwise generate from URL
  if (tab.url) {
    return getFavicon(tab.url);
  }

  return DEFAULT_FAVICON;
}

/**
 * Clear the favicon cache
 */
export function clearFaviconCache(): void {
  faviconCache.clear();
}

/**
 * Get the default favicon
 * @returns Default favicon data URL
 */
export function getDefaultFavicon(): string {
  return DEFAULT_FAVICON;
}

/**
 * Check if a URL is in the favicon cache
 * @param url - The URL to check
 * @returns True if cached, false otherwise
 */
export function isFaviconCached(url: string): boolean {
  return faviconCache.has(url);
}

/**
 * Get the size of the favicon cache
 * @returns Number of cached favicons
 */
export function getFaviconCacheSize(): number {
  return faviconCache.size;
}
