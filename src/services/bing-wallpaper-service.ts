/**
 * Bing Wallpaper Service
 * Fetches daily wallpaper from Bing
 */

export interface BingImage {
  url: string;
  title: string;
  copyright: string;
  date: string;
}

const BING_API_BASE = 'https://www.bing.com';

/**
 * Fetch Bing daily wallpaper
 * @param index - Image index (0 = today, 1 = yesterday, etc.)
 * @param market - Market/region code (default: en-US)
 */
export async function fetchBingWallpaper(
  index: number = 0,
  market: string = 'en-US'
): Promise<BingImage> {
  try {
    const response = await fetch(
      `${BING_API_BASE}/HPImageArchive.aspx?format=js&idx=${index}&n=1&mkt=${market}`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch Bing wallpaper: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.images || data.images.length === 0) {
      throw new Error('No images returned from Bing API');
    }

    const image = data.images[0];
    const imageUrl = `${BING_API_BASE}${image.url}`;

    return {
      url: imageUrl,
      title: image.title || '',
      copyright: image.copyright || '',
      date: image.startdate || new Date().toISOString().slice(0, 10).replace(/-/g, ''),
    };
  } catch (error) {
    console.error('Error fetching Bing wallpaper:', error);
    throw error;
  }
}

/**
 * Get cached wallpaper from storage or fetch new one
 */
export async function getCachedOrFetchWallpaper(): Promise<BingImage> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');

  try {
    // Try to get cached wallpaper
    const result = await chrome.storage.local.get(['bingWallpaper', 'bingWallpaperDate']);

    if (result.bingWallpaper && result.bingWallpaperDate === today) {
      return result.bingWallpaper as BingImage;
    }

    // Fetch new wallpaper
    const wallpaper = await fetchBingWallpaper();

    // Cache it
    await chrome.storage.local.set({
      bingWallpaper: wallpaper,
      bingWallpaperDate: today,
    });

    return wallpaper;
  } catch (error) {
    console.error('Error getting wallpaper:', error);
    // Return a fallback
    return {
      url: '',
      title: 'Bookmark Manager',
      copyright: '',
      date: today,
    };
  }
}

/**
 * Force refresh wallpaper (get next image in archive)
 */
export async function refreshWallpaper(): Promise<BingImage> {
  try {
    // Get a random image from the last 7 days
    const randomIndex = Math.floor(Math.random() * 8);
    const wallpaper = await fetchBingWallpaper(randomIndex);

    // Cache it
    await chrome.storage.local.set({
      bingWallpaper: wallpaper,
      bingWallpaperDate: wallpaper.date,
    });

    return wallpaper;
  } catch (error) {
    console.error('Error refreshing wallpaper:', error);
    throw error;
  }
}
