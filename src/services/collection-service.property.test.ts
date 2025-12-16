import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { CollectionService } from './collection-service';
import { StorageManager } from '../storage/storage-manager';
import type { Bookmark, Collection } from '../types';

// Mock chrome.storage API
const mockStorage = new Map<string, any>();

(globalThis as any).chrome = {
  storage: {
    sync: {
      get: async (key: string) => {
        return { [key]: mockStorage.get(key) };
      },
      set: async (items: Record<string, any>) => {
        for (const [key, value] of Object.entries(items)) {
          mockStorage.set(key, value);
        }
      },
    },
    local: {
      get: async (key: string) => {
        return { [key]: mockStorage.get(key) };
      },
      set: async (items: Record<string, any>) => {
        for (const [key, value] of Object.entries(items)) {
          mockStorage.set(key, value);
        }
      },
    },
  },
} as any;

// Generators for property-based testing
const collectionArbitrary = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  color: fc.option(fc.hexaString({ minLength: 6, maxLength: 6 })),
  icon: fc.option(fc.string({ minLength: 1, maxLength: 20 })),
  order: fc.nat({ max: 1000 }),
  createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
}) as fc.Arbitrary<Collection>;

const bookmarkArbitrary = fc.record({
  id: fc.uuid(),
  url: fc.webUrl(),
  title: fc.string({ minLength: 1, maxLength: 100 }),
  favicon: fc.webUrl(),
  collectionId: fc.uuid(),
  notes: fc.option(fc.string({ maxLength: 500 })),
  tags: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 10 })),
  visitCount: fc.nat({ max: 10000 }),
  createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  order: fc.nat({ max: 1000 }),
}) as fc.Arbitrary<Bookmark>;

describe('CollectionService Property-Based Tests', () => {
  let storageManager: StorageManager;
  let collectionService: CollectionService;

  beforeEach(() => {
    mockStorage.clear();
    storageManager = new StorageManager();
    collectionService = new CollectionService(storageManager);
  });

  // Feature: bookmark-tab-manager, Property 4: Collection name validation
  describe('Property 4: Collection name validation', () => {
    it('should validate that collection names are non-empty and within length limits', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          async (validName) => {
            // Valid names should pass validation
            const isValid = collectionService.validateCollectionName(validName);
            expect(isValid).toBe(true);

            // Should be able to create collection with valid name
            const collection: Collection = {
              id: fc.sample(fc.uuid(), 1)[0],
              name: validName,
              order: 0,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };

            await expect(
              collectionService.createCollection(collection)
            ).resolves.not.toThrow();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject empty or whitespace-only collection names', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.oneof(
            fc.constant(''),
            fc.constant('   '),
            fc.constant('\t'),
            fc.constant('\n'),
            fc.constant('  \t\n  ')
          ),
          async (invalidName) => {
            // Empty/whitespace names should fail validation
            const isValid = collectionService.validateCollectionName(invalidName);
            expect(isValid).toBe(false);

            // Should not be able to create collection with invalid name
            const collection: Collection = {
              id: fc.sample(fc.uuid(), 1)[0],
              name: invalidName,
              order: 0,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };

            await expect(
              collectionService.createCollection(collection)
            ).rejects.toThrow('Invalid collection name');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject collection names exceeding maximum length', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 51, maxLength: 200 }),
          async (tooLongName) => {
            // Names over 50 characters should fail validation
            const isValid = collectionService.validateCollectionName(tooLongName);
            expect(isValid).toBe(false);

            // Should not be able to create collection with too long name
            const collection: Collection = {
              id: fc.sample(fc.uuid(), 1)[0],
              name: tooLongName,
              order: 0,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };

            await expect(
              collectionService.createCollection(collection)
            ).rejects.toThrow('Invalid collection name');
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: bookmark-tab-manager, Property 6: Collection rename propagation
  describe('Property 6: Collection rename propagation', () => {
    it('should maintain bookmark-collection relationships after renaming collection', async () => {
      await fc.assert(
        fc.asyncProperty(
          collectionArbitrary,
          fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 20 }),
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          async (collection, bookmarks, newName) => {
            // Save the collection
            await storageManager.saveCollection(collection);

            // Save bookmarks that reference this collection
            const bookmarksInCollection = bookmarks.map(b => ({
              ...b,
              collectionId: collection.id,
            }));

            for (const bookmark of bookmarksInCollection) {
              await storageManager.saveBookmark(bookmark);
            }

            // Rename the collection
            await collectionService.renameCollection(collection.id, newName);

            // Verify collection name was updated
            const collections = await storageManager.getAllCollections();
            const renamedCollection = collections.find(c => c.id === collection.id);
            expect(renamedCollection?.name).toBe(newName);

            // Verify all bookmarks still reference the correct collection
            const allBookmarks = await storageManager.getAllBookmarks();
            for (const originalBookmark of bookmarksInCollection) {
              const savedBookmark = allBookmarks.find(b => b.id === originalBookmark.id);
              expect(savedBookmark?.collectionId).toBe(collection.id);
            }

            // Verify no bookmarks are orphaned
            const noOrphans = await collectionService.verifyNoOrphanedBookmarks();
            expect(noOrphans).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject renaming to invalid names', async () => {
      await fc.assert(
        fc.asyncProperty(
          collectionArbitrary,
          fc.oneof(
            fc.constant(''),
            fc.constant('   '),
            fc.string({ minLength: 51, maxLength: 200 })
          ),
          async (collection, invalidName) => {
            // Save the collection
            await storageManager.saveCollection(collection);

            // Try to rename with invalid name - should fail
            await expect(
              collectionService.renameCollection(collection.id, invalidName)
            ).rejects.toThrow('Invalid collection name');

            // Verify collection name was not changed
            const collections = await storageManager.getAllCollections();
            const unchangedCollection = collections.find(c => c.id === collection.id);
            expect(unchangedCollection?.name).toBe(collection.name);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject renaming non-existent collection', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.uuid(),
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          async (nonExistentId, newName) => {
            // Try to rename non-existent collection - should fail
            await expect(
              collectionService.renameCollection(nonExistentId, newName)
            ).rejects.toThrow('Collection with id');
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: bookmark-tab-manager, Property 8: Bookmark orphan prevention
  describe('Property 8: Bookmark orphan prevention', () => {
    it('should move all bookmarks to default collection when deleting a collection', async () => {
      await fc.assert(
        fc.asyncProperty(
          collectionArbitrary,
          fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 20 }),
          async (collection, bookmarks) => {
            // Ensure collection is not the default collection
            if (collection.id === 'default') {
              collection = { ...collection, id: 'custom-' + collection.id };
            }

            // Ensure default collection exists
            await storageManager.ensureDefaultCollection();

            // Save the collection
            await storageManager.saveCollection(collection);

            // Save bookmarks that reference this collection
            const bookmarksInCollection = bookmarks.map(b => ({
              ...b,
              collectionId: collection.id,
            }));

            for (const bookmark of bookmarksInCollection) {
              await storageManager.saveBookmark(bookmark);
            }

            // Delete the collection
            await collectionService.deleteCollection(collection.id);

            // Verify collection was deleted
            const collections = await storageManager.getAllCollections();
            expect(collections.find(c => c.id === collection.id)).toBeUndefined();

            // Verify all bookmarks were moved to default collection
            const allBookmarks = await storageManager.getAllBookmarks();
            for (const originalBookmark of bookmarksInCollection) {
              const savedBookmark = allBookmarks.find(b => b.id === originalBookmark.id);
              expect(savedBookmark?.collectionId).toBe('default');
            }

            // Verify no bookmarks are orphaned
            const noOrphans = await collectionService.verifyNoOrphanedBookmarks();
            expect(noOrphans).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should prevent deletion of default collection', async () => {
      // Ensure default collection exists
      await storageManager.ensureDefaultCollection();

      // Try to delete default collection - should fail
      await expect(
        collectionService.deleteCollection('default')
      ).rejects.toThrow('Cannot delete the default collection');

      // Verify default collection still exists
      const collections = await storageManager.getAllCollections();
      expect(collections.find(c => c.id === 'default')).toBeDefined();
    });

    it('should reject deleting non-existent collection', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.uuid(),
          async (nonExistentId) => {
            // Ensure it's not the default collection ID
            if (nonExistentId === 'default') {
              nonExistentId = 'non-existent-' + nonExistentId;
            }

            // Try to delete non-existent collection - should fail
            await expect(
              collectionService.deleteCollection(nonExistentId)
            ).rejects.toThrow('Collection with id');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should verify no orphaned bookmarks exist after collection operations', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(collectionArbitrary, { minLength: 2, maxLength: 5 }),
          fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 30 }),
          async (collections, bookmarks) => {
            // Ensure default collection exists
            await storageManager.ensureDefaultCollection();

            // Save all collections
            for (const collection of collections) {
              // Skip if it's the default collection
              if (collection.id !== 'default') {
                await storageManager.saveCollection(collection);
              }
            }

            // Get all collection IDs (including default)
            const allCollections = await storageManager.getAllCollections();
            const collectionIds = allCollections.map(c => c.id);

            // Save bookmarks with valid collection references
            for (const bookmark of bookmarks) {
              const randomCollectionId = collectionIds[Math.floor(Math.random() * collectionIds.length)];
              const bookmarkWithValidCollection = {
                ...bookmark,
                collectionId: randomCollectionId,
              };
              await storageManager.saveBookmark(bookmarkWithValidCollection);
            }

            // Verify no orphans exist
            const noOrphans = await collectionService.verifyNoOrphanedBookmarks();
            expect(noOrphans).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
