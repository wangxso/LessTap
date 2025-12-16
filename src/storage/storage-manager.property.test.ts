import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { StorageManager } from './storage-manager';
import type { Bookmark, Settings } from '../types';

describe('StorageManager - Property-Based Tests', () => {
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
        } else if (Array.isArray(keys)) {
          keys.forEach(key => {
            if (mockStorage.has(key)) {
              result[key] = mockStorage.get(key);
            }
          });
        } else if (keys === null) {
          mockStorage.forEach((value, key) => {
            result[key] = value;
          });
        }
        return Promise.resolve(result);
      }),
      set: vi.fn((items: Record<string, any>) => {
        Object.entries(items).forEach(([key, value]) => {
          mockStorage.set(key, value);
        });
        return Promise.resolve();
      }),
      remove: vi.fn((keys: string | string[]) => {
        const keyArray = Array.isArray(keys) ? keys : [keys];
        keyArray.forEach(key => mockStorage.delete(key));
        return Promise.resolve();
      }),
      clear: vi.fn(() => {
        mockStorage.clear();
        return Promise.resolve();
      }),
    };

    (globalThis as any).chrome.storage.sync = mockStorageArea;
    (globalThis as any).chrome.storage.local = mockStorageArea;

    storageManager = new StorageManager();
  });

  // Custom arbitraries for generating test data
  const bookmarkArbitrary = fc.record({
    id: fc.uuid(),
    url: fc.webUrl(),
    title: fc.string({ minLength: 1, maxLength: 200 }),
    favicon: fc.webUrl(),
    collectionId: fc.uuid(),
    notes: fc.option(fc.string({ maxLength: 500 })),
    tags: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 10 })),
    visitCount: fc.nat({ max: 10000 }),
    createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
    updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
    order: fc.nat({ max: 1000 }),
  }) as fc.Arbitrary<Bookmark>;

  const settingsArbitrary = fc.record({
    theme: fc.constantFrom('light' as const, 'dark' as const, 'auto' as const),
    layout: fc.constantFrom('grid' as const, 'list' as const, 'compact' as const),
    gridColumns: fc.integer({ min: 2, max: 6 }),
    showFavicons: fc.boolean(),
    showRecentSection: fc.boolean(),
    showFrequentSection: fc.boolean(),
    recentCount: fc.integer({ min: 1, max: 50 }),
    frequentCount: fc.integer({ min: 1, max: 50 }),
    searchPlaceholder: fc.string({ minLength: 1, maxLength: 100 }),
    backgroundImage: fc.option(fc.webUrl()),
    customCSS: fc.option(fc.string({ maxLength: 1000 })),
  }) as fc.Arbitrary<Settings>;

  // Feature: bookmark-tab-manager, Property 2: Bookmark data round-trip
  // Validates: Requirements 1.3, 1.5
  it('Property 2: Bookmark data round-trip - saving then retrieving should return equivalent bookmark', async () => {
    await fc.assert(
      fc.asyncProperty(bookmarkArbitrary, async (bookmark) => {
        // Save the bookmark
        await storageManager.saveBookmark(bookmark);

        // Retrieve all bookmarks
        const bookmarks = await storageManager.getAllBookmarks();

        // Find the saved bookmark
        const retrieved = bookmarks.find(b => b.id === bookmark.id);

        // Verify the bookmark was saved and all fields are preserved
        expect(retrieved).toBeDefined();
        expect(retrieved).toEqual(bookmark);
      }),
      { numRuns: 100 }
    );
  });

  // Feature: bookmark-tab-manager, Property 20: Settings persistence
  // Validates: Requirements 7.5
  it('Property 20: Settings persistence - settings changes should be immediately saved and retrievable', async () => {
    await fc.assert(
      fc.asyncProperty(settingsArbitrary, async (settings) => {
        // Save the settings
        await storageManager.saveSettings(settings);

        // Retrieve the settings
        const retrieved = await storageManager.getSettings();

        // Verify settings were saved and all fields are preserved
        expect(retrieved).toEqual(settings);
      }),
      { numRuns: 100 }
    );
  });

  // Feature: bookmark-tab-manager, Property 26: Async error handling
  // Validates: Requirements 10.4
  it('Property 26: Async error handling - storage operations that fail should not crash', async () => {
    await fc.assert(
      fc.asyncProperty(bookmarkArbitrary, async (bookmark) => {
        // Mock a storage error
        const originalSet = (globalThis as any).chrome.storage.sync.set;
        (globalThis as any).chrome.storage.sync.set = vi.fn(() => 
          Promise.reject(new Error('QUOTA_BYTES exceeded'))
        );

        // Attempt to save - should throw but not crash
        let errorCaught = false;
        try {
          await storageManager.saveBookmark(bookmark);
        } catch (error) {
          errorCaught = true;
          expect(error).toBeDefined();
          expect((error as Error).message).toContain('Storage quota exceeded');
        }

        // Verify error was caught
        expect(errorCaught).toBe(true);

        // Restore original mock
        (globalThis as any).chrome.storage.sync.set = originalSet;
      }),
      { numRuns: 100 }
    );
  });

  // Feature: bookmark-tab-manager, Property 7: Default collection existence
  // Validates: Requirements 2.5
  it('Property 7: Default collection existence - system should always have at least one default collection', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(bookmarkArbitrary, { maxLength: 20 }),
        async (_bookmarks) => {
          // Clear storage to simulate fresh state
          mockStorage.clear();

          // Ensure default collection exists
          await storageManager.ensureDefaultCollection();

          // Get all collections
          const collections = await storageManager.getAllCollections();

          // Verify at least one collection exists
          expect(collections.length).toBeGreaterThanOrEqual(1);

          // Verify default collection exists with correct properties
          const defaultCollection = collections.find(
            c => c.name === 'Uncategorized' || c.id === 'default'
          );
          expect(defaultCollection).toBeDefined();
          expect(defaultCollection?.name).toBe('Uncategorized');
          expect(defaultCollection?.id).toBe('default');

          // Test idempotency: calling ensureDefaultCollection again should not create duplicates
          await storageManager.ensureDefaultCollection();
          const collectionsAfterSecondCall = await storageManager.getAllCollections();
          
          // Should still have the same number of collections (no duplicates)
          expect(collectionsAfterSecondCall.length).toBe(collections.length);

          // Verify default collection still exists and is unique
          const defaultCollections = collectionsAfterSecondCall.filter(
            c => c.name === 'Uncategorized' || c.id === 'default'
          );
          expect(defaultCollections.length).toBe(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});
