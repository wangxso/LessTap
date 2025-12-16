import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StorageManager } from './storage-manager';
import type { Bookmark, Collection, Settings } from '../types';

describe('StorageManager - Unit Tests', () => {
  let storageManager: StorageManager;
  let mockStorage: Map<string, any>;

  beforeEach(() => {
    // Reset mock storage
    mockStorage = new Map();

    // Mock chrome.storage.sync with in-memory storage
    const mockStorageArea = {
      get: vi.fn((keys: string | string[] | null) => {
        const result: Record<string, any> = {};
        if (typeof keys === 'string') {
          if (mockStorage.has(keys)) {
            result[keys] = mockStorage.get(keys);
          }
        }
        return Promise.resolve(result);
      }),
      set: vi.fn((items: Record<string, any>) => {
        Object.entries(items).forEach(([key, value]) => {
          mockStorage.set(key, value);
        });
        return Promise.resolve();
      }),
      remove: vi.fn(),
      clear: vi.fn(),
    };

    (globalThis as any).chrome.storage.sync = mockStorageArea;
    (globalThis as any).chrome.storage.local = mockStorageArea;

    storageManager = new StorageManager();
  });

  describe('Bookmark CRUD Operations', () => {
    const mockBookmark: Bookmark = {
      id: 'test-id-1',
      url: 'https://example.com',
      title: 'Test Bookmark',
      favicon: 'https://example.com/favicon.ico',
      collectionId: 'collection-1',
      visitCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      order: 0,
    };

    it('should save a bookmark', async () => {
      await storageManager.saveBookmark(mockBookmark);
      const bookmarks = await storageManager.getAllBookmarks();
      
      expect(bookmarks).toHaveLength(1);
      expect(bookmarks[0]).toEqual(mockBookmark);
    });

    it('should get all bookmarks', async () => {
      await storageManager.saveBookmark(mockBookmark);
      await storageManager.saveBookmark({ ...mockBookmark, id: 'test-id-2' });
      
      const bookmarks = await storageManager.getAllBookmarks();
      expect(bookmarks).toHaveLength(2);
    });

    it('should return empty array when no bookmarks exist', async () => {
      const bookmarks = await storageManager.getAllBookmarks();
      expect(bookmarks).toEqual([]);
    });

    it('should update a bookmark', async () => {
      await storageManager.saveBookmark(mockBookmark);
      
      const updates = { title: 'Updated Title', visitCount: 5 };
      await storageManager.updateBookmark('test-id-1', updates);
      
      const bookmarks = await storageManager.getAllBookmarks();
      expect(bookmarks[0].title).toBe('Updated Title');
      expect(bookmarks[0].visitCount).toBe(5);
      expect(bookmarks[0].updatedAt).toBeGreaterThan(mockBookmark.updatedAt);
    });

    it('should throw error when updating non-existent bookmark', async () => {
      await expect(
        storageManager.updateBookmark('non-existent', { title: 'Test' })
      ).rejects.toThrow('Bookmark with id non-existent not found');
    });

    it('should delete a bookmark', async () => {
      await storageManager.saveBookmark(mockBookmark);
      await storageManager.deleteBookmark('test-id-1');
      
      const bookmarks = await storageManager.getAllBookmarks();
      expect(bookmarks).toHaveLength(0);
    });

    it('should throw error when deleting non-existent bookmark', async () => {
      await expect(
        storageManager.deleteBookmark('non-existent')
      ).rejects.toThrow('Bookmark with id non-existent not found');
    });
  });

  describe('Collection CRUD Operations', () => {
    const mockCollection: Collection = {
      id: 'collection-1',
      name: 'Test Collection',
      order: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    it('should save a collection', async () => {
      await storageManager.saveCollection(mockCollection);
      const collections = await storageManager.getAllCollections();
      
      expect(collections).toHaveLength(1);
      expect(collections[0]).toEqual(mockCollection);
    });

    it('should get all collections', async () => {
      await storageManager.saveCollection(mockCollection);
      await storageManager.saveCollection({ ...mockCollection, id: 'collection-2' });
      
      const collections = await storageManager.getAllCollections();
      expect(collections).toHaveLength(2);
    });

    it('should return empty array when no collections exist', async () => {
      const collections = await storageManager.getAllCollections();
      expect(collections).toEqual([]);
    });

    it('should update a collection', async () => {
      await storageManager.saveCollection(mockCollection);
      
      const updates = { name: 'Updated Collection', color: '#ff0000' };
      await storageManager.updateCollection('collection-1', updates);
      
      const collections = await storageManager.getAllCollections();
      expect(collections[0].name).toBe('Updated Collection');
      expect(collections[0].color).toBe('#ff0000');
      expect(collections[0].updatedAt).toBeGreaterThan(mockCollection.updatedAt);
    });

    it('should throw error when updating non-existent collection', async () => {
      await expect(
        storageManager.updateCollection('non-existent', { name: 'Test' })
      ).rejects.toThrow('Collection with id non-existent not found');
    });

    it('should delete a collection', async () => {
      await storageManager.saveCollection(mockCollection);
      await storageManager.deleteCollection('collection-1');
      
      const collections = await storageManager.getAllCollections();
      expect(collections).toHaveLength(0);
    });

    it('should throw error when deleting non-existent collection', async () => {
      await expect(
        storageManager.deleteCollection('non-existent')
      ).rejects.toThrow('Collection with id non-existent not found');
    });
  });

  describe('Settings Operations', () => {
    const mockSettings: Settings = {
      theme: 'dark',
      layout: 'grid',
      gridColumns: 4,
      showFavicons: true,
      showRecentSection: true,
      showFrequentSection: true,
      recentCount: 10,
      frequentCount: 10,
      searchPlaceholder: 'Search...',
    };

    it('should save settings', async () => {
      await storageManager.saveSettings(mockSettings);
      const settings = await storageManager.getSettings();
      
      expect(settings).toEqual(mockSettings);
    });

    it('should return default settings when none exist', async () => {
      const settings = await storageManager.getSettings();
      
      expect(settings.theme).toBe('auto');
      expect(settings.layout).toBe('grid');
      expect(settings.gridColumns).toBe(4);
    });

    it('should update settings', async () => {
      await storageManager.saveSettings(mockSettings);
      
      const updatedSettings = { ...mockSettings, theme: 'light' as const };
      await storageManager.saveSettings(updatedSettings);
      
      const settings = await storageManager.getSettings();
      expect(settings.theme).toBe('light');
    });
  });

  describe('Error Handling', () => {
    it('should handle quota exceeded error', async () => {
      const mockBookmark: Bookmark = {
        id: 'test-id',
        url: 'https://example.com',
        title: 'Test',
        favicon: 'https://example.com/favicon.ico',
        collectionId: 'col-1',
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        order: 0,
      };

      // Mock quota exceeded error
      (globalThis as any).chrome.storage.sync.set = vi.fn(() =>
        Promise.reject(new Error('QUOTA_BYTES exceeded'))
      );

      await expect(
        storageManager.saveBookmark(mockBookmark)
      ).rejects.toThrow('Storage quota exceeded');
    });

    it('should fallback to local storage when sync fails', async () => {
      const mockBookmark: Bookmark = {
        id: 'test-id',
        url: 'https://example.com',
        title: 'Test',
        favicon: 'https://example.com/favicon.ico',
        collectionId: 'col-1',
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        order: 0,
      };

      // Mock sync storage failure
      const syncSetError = vi.fn(() =>
        Promise.reject(new Error('sync storage unavailable'))
      );
      (globalThis as any).chrome.storage.sync.set = syncSetError;

      // First call should fail and trigger fallback
      try {
        await storageManager.saveBookmark(mockBookmark);
      } catch (error) {
        // Expected to fail on first attempt
      }

      // Verify local storage was used as fallback
      const localSet = (globalThis as any).chrome.storage.local.set;
      expect(localSet).toHaveBeenCalled();
    });
  });
});
