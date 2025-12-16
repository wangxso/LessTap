import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchBingWallpaper, getCachedOrFetchWallpaper, refreshWallpaper } from './bing-wallpaper-service';

// Mock Chrome API
const mockChrome = {
  storage: {
    local: {
      get: vi.fn(),
      set: vi.fn(),
    },
  },
};

(globalThis as any).chrome = mockChrome;

// Mock fetch
const mockFetch = vi.fn();
(globalThis as any).fetch = mockFetch;

describe('Bing Wallpaper Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('fetchBingWallpaper', () => {
    it('should fetch wallpaper from Bing API', async () => {
      const mockResponse = {
        images: [
          {
            url: '/th?id=OHR.TestImage_EN-US1234567890_1920x1080.jpg',
            title: 'Test Image',
            copyright: 'Test Copyright',
            startdate: '20231201',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await fetchBingWallpaper();

      expect(result).toEqual({
        url: 'https://www.bing.com/th?id=OHR.TestImage_EN-US1234567890_1920x1080.jpg',
        title: 'Test Image',
        copyright: 'Test Copyright',
        date: '20231201',
      });
    });

    it('should throw error when API fails', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        statusText: 'Not Found',
      });

      await expect(fetchBingWallpaper()).rejects.toThrow('Failed to fetch Bing wallpaper');
    });
  });

  describe('getCachedOrFetchWallpaper', () => {
    it('should return cached wallpaper if date matches', async () => {
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const cachedWallpaper = {
        url: 'https://example.com/cached.jpg',
        title: 'Cached',
        copyright: 'Cached Copyright',
        date: today,
      };

      mockChrome.storage.local.get.mockResolvedValueOnce({
        bingWallpaper: cachedWallpaper,
        bingWallpaperDate: today,
      });

      const result = await getCachedOrFetchWallpaper();

      expect(result).toEqual(cachedWallpaper);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should fetch new wallpaper if cache is outdated', async () => {
      const yesterday = '20231130';
      const mockResponse = {
        images: [
          {
            url: '/th?id=OHR.NewImage_EN-US1234567890_1920x1080.jpg',
            title: 'New Image',
            copyright: 'New Copyright',
            startdate: '20231201',
          },
        ],
      };

      mockChrome.storage.local.get.mockResolvedValueOnce({
        bingWallpaper: {},
        bingWallpaperDate: yesterday,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      mockChrome.storage.local.set.mockResolvedValueOnce(undefined);

      const result = await getCachedOrFetchWallpaper();

      expect(result.title).toBe('New Image');
      expect(mockChrome.storage.local.set).toHaveBeenCalled();
    });
  });

  describe('refreshWallpaper', () => {
    it('should fetch a random wallpaper from archive', async () => {
      const mockResponse = {
        images: [
          {
            url: '/th?id=OHR.RandomImage_EN-US1234567890_1920x1080.jpg',
            title: 'Random Image',
            copyright: 'Random Copyright',
            startdate: '20231130',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      mockChrome.storage.local.set.mockResolvedValueOnce(undefined);

      const result = await refreshWallpaper();

      expect(result.title).toBe('Random Image');
      expect(mockChrome.storage.local.set).toHaveBeenCalled();
    });
  });
});
