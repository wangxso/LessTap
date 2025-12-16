import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { BookmarkService } from './bookmark-service';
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
const urlArbitrary = fc.webUrl();

const bookmarkArbitrary = fc.record({
  id: fc.uuid(),
  url: urlArbitrary,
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

const collectionArbitrary = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  color: fc.option(fc.hexaString({ minLength: 6, maxLength: 6 })),
  icon: fc.option(fc.string({ minLength: 1, maxLength: 20 })),
  order: fc.nat({ max: 1000 }),
  createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
}) as fc.Arbitrary<Collection>;

describe('BookmarkService Property-Based Tests', () => {
  let storageManager: StorageManager;
  let bookmarkService: BookmarkService;

  beforeEach(() => {
    mockStorage.clear();
    storageManager = new StorageManager();
    bookmarkService = new BookmarkService(storageManager);
  });

  // Feature: bookmark-tab-manager, Property 3: Duplicate URL detection
  describe('Property 3: Duplicate URL detection', () => {
    it('should detect duplicate URLs when attempting to add a bookmark with an existing URL', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 20 }),
          async (bookmarks) => {
            // Save all bookmarks
            for (const bookmark of bookmarks) {
              await storageManager.saveBookmark(bookmark);
            }

            // Pick a random existing bookmark
            const existingBookmark = bookmarks[Math.floor(Math.random() * bookmarks.length)];

            // Try to find duplicate
            const duplicate = await bookmarkService.findDuplicateByUrl(existingBookmark.url);

            // Should find the duplicate
            expect(duplicate).not.toBeNull();
            expect(duplicate?.url).toBe(existingBookmark.url);

            // Attempting to save should throw error
            const newBookmarkWithDuplicateUrl: Bookmark = {
              ...existingBookmark,
              id: 'new-id-' + Math.random(),
              title: 'Different Title',
            };

            await expect(
              bookmarkService.saveBookmark(newBookmarkWithDuplicateUrl)
            ).rejects.toThrow('Duplicate bookmark found');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not detect duplicates for unique URLs', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          fc.array(bookmarkArbitrary, { maxLength: 10 }),
          async (newBookmark, existingBookmarks) => {
            // Ensure new bookmark has unique URL
            const uniqueUrl = `https://unique-${newBookmark.id}.example.com`;
            const bookmarkWithUniqueUrl = { ...newBookmark, url: uniqueUrl };

            // Save existing bookmarks (with different URLs)
            for (const bookmark of existingBookmarks) {
              if (bookmark.url !== uniqueUrl) {
                await storageManager.saveBookmark(bookmark);
              }
            }

            // Should not find duplicate
            const duplicate = await bookmarkService.findDuplicateByUrl(uniqueUrl);
            expect(duplicate).toBeNull();

            // Should successfully save
            await expect(
              bookmarkService.saveBookmark(bookmarkWithUniqueUrl)
            ).resolves.not.toThrow();
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: bookmark-tab-manager, Property 5: Bookmark-collection reference integrity
  describe('Property 5: Bookmark-collection reference integrity', () => {
    it('should maintain reference integrity when adding bookmark to a collection', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          collectionArbitrary,
          async (bookmark, collection) => {
            // Save the collection first
            await storageManager.saveCollection(collection);

            // Update bookmark to reference this collection
            const bookmarkWithCollection = {
              ...bookmark,
              collectionId: collection.id,
            };

            // Save the bookmark
            await storageManager.saveBookmark(bookmarkWithCollection);

            // Verify integrity
            const hasIntegrity = await bookmarkService.verifyBookmarkCollectionIntegrity(
              bookmarkWithCollection.id
            );

            expect(hasIntegrity).toBe(true);

            // Verify the bookmark's collectionId matches the collection's id
            const savedBookmarks = await storageManager.getAllBookmarks();
            const savedBookmark = savedBookmarks.find(b => b.id === bookmarkWithCollection.id);
            expect(savedBookmark?.collectionId).toBe(collection.id);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should detect broken reference integrity when collection does not exist', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          fc.uuid(),
          async (bookmark, nonExistentCollectionId) => {
            // Save bookmark with non-existent collection reference
            const bookmarkWithBrokenRef = {
              ...bookmark,
              collectionId: nonExistentCollectionId,
            };

            await storageManager.saveBookmark(bookmarkWithBrokenRef);

            // Verify integrity should fail
            const hasIntegrity = await bookmarkService.verifyBookmarkCollectionIntegrity(
              bookmarkWithBrokenRef.id
            );

            expect(hasIntegrity).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should update bookmark collection reference correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          collectionArbitrary,
          collectionArbitrary,
          async (bookmark, collection1, collection2) => {
            // Ensure collections have different IDs
            if (collection1.id === collection2.id) {
              collection2 = { ...collection2, id: collection2.id + '-different' };
            }

            // Save both collections
            await storageManager.saveCollection(collection1);
            await storageManager.saveCollection(collection2);

            // Save bookmark with first collection
            const bookmarkWithCollection1 = {
              ...bookmark,
              collectionId: collection1.id,
            };
            await storageManager.saveBookmark(bookmarkWithCollection1);

            // Update to second collection
            await bookmarkService.updateBookmarkCollection(
              bookmarkWithCollection1.id,
              collection2.id
            );

            // Verify the reference was updated
            const savedBookmarks = await storageManager.getAllBookmarks();
            const updatedBookmark = savedBookmarks.find(b => b.id === bookmarkWithCollection1.id);
            expect(updatedBookmark?.collectionId).toBe(collection2.id);

            // Verify integrity still holds
            const hasIntegrity = await bookmarkService.verifyBookmarkCollectionIntegrity(
              bookmarkWithCollection1.id
            );
            expect(hasIntegrity).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject updating bookmark to non-existent collection', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          collectionArbitrary,
          fc.uuid(),
          async (bookmark, collection, nonExistentCollectionId) => {
            // Save collection and bookmark
            await storageManager.saveCollection(collection);
            const bookmarkWithCollection = {
              ...bookmark,
              collectionId: collection.id,
            };
            await storageManager.saveBookmark(bookmarkWithCollection);

            // Try to update to non-existent collection
            await expect(
              bookmarkService.updateBookmarkCollection(
                bookmarkWithCollection.id,
                nonExistentCollectionId
              )
            ).rejects.toThrow('Collection with id');
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: bookmark-tab-manager, Property 24: Visit count tracking
  describe('Property 24: Visit count tracking', () => {
    it('should increment visit count by 1 on each access and persist to storage', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          fc.integer({ min: 1, max: 20 }), // Number of accesses (at least 1)
          async (bookmark, numAccesses) => {
            // Clear storage for this test run
            mockStorage.clear();
            storageManager = new StorageManager();
            bookmarkService = new BookmarkService(storageManager);

            // Save the bookmark
            await storageManager.saveBookmark(bookmark);
            const initialVisitCount = bookmark.visitCount;

            // Access the bookmark multiple times
            for (let i = 0; i < numAccesses; i++) {
              await bookmarkService.incrementVisitCount(bookmark.id);
            }

            // Verify visit count increased by exactly numAccesses
            const bookmarks = await storageManager.getAllBookmarks();
            const updatedBookmark = bookmarks.find(b => b.id === bookmark.id);
            
            expect(updatedBookmark?.visitCount).toBe(initialVisitCount + numAccesses);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: bookmark-tab-manager, Property 13: Deletion removes from storage
  // Feature: bookmark-tab-manager, Property 14: Undo buffer preservation
  describe('Property 13 & 14: Deletion and undo', () => {
    it('should remove bookmark from storage after deletion', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          async (bookmark) => {
            // Clear storage for this test run
            mockStorage.clear();
            storageManager = new StorageManager();
            bookmarkService = new BookmarkService(storageManager);

            // Save the bookmark
            await storageManager.saveBookmark(bookmark);

            // Verify it exists
            let bookmarks = await storageManager.getAllBookmarks();
            expect(bookmarks.find(b => b.id === bookmark.id)).toBeDefined();

            // Delete the bookmark
            await bookmarkService.deleteBookmark(bookmark.id);

            // Verify it's removed from storage
            bookmarks = await storageManager.getAllBookmarks();
            expect(bookmarks.find(b => b.id === bookmark.id)).toBeUndefined();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve deleted bookmark in undo buffer for at least 5 seconds', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          async (bookmark) => {
            // Clear storage for this test run
            mockStorage.clear();
            storageManager = new StorageManager();
            bookmarkService = new BookmarkService(storageManager);

            // Save the bookmark
            await storageManager.saveBookmark(bookmark);

            // Delete the bookmark
            await bookmarkService.deleteBookmark(bookmark.id);

            // Check undo buffer immediately after deletion
            const undoEntry = bookmarkService.getUndoBufferEntry(bookmark.id);
            expect(undoEntry).toBeDefined();
            expect(undoEntry?.bookmark.id).toBe(bookmark.id);
            expect(undoEntry?.bookmark.url).toBe(bookmark.url);

            // Verify deletion timestamp is recent (within last second)
            const timeSinceDeletion = Date.now() - undoEntry!.deletedAt;
            expect(timeSinceDeletion).toBeLessThan(1000);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should allow undo within 5 seconds of deletion', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          async (bookmark) => {
            // Clear storage for this test run
            mockStorage.clear();
            storageManager = new StorageManager();
            bookmarkService = new BookmarkService(storageManager);

            // Save the bookmark
            await storageManager.saveBookmark(bookmark);

            // Delete the bookmark
            await bookmarkService.deleteBookmark(bookmark.id);

            // Verify it's deleted
            let bookmarks = await storageManager.getAllBookmarks();
            expect(bookmarks.find(b => b.id === bookmark.id)).toBeUndefined();

            // Undo the deletion (within 5 seconds)
            await bookmarkService.undoDelete(bookmark.id);

            // Verify it's restored
            bookmarks = await storageManager.getAllBookmarks();
            const restoredBookmark = bookmarks.find(b => b.id === bookmark.id);
            expect(restoredBookmark).toBeDefined();
            expect(restoredBookmark?.url).toBe(bookmark.url);
            expect(restoredBookmark?.title).toBe(bookmark.title);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject undo after 5 seconds have passed', async () => {
      // This test uses a single example since we can't easily fast-forward time in property tests
      // Clear storage for this test run
      mockStorage.clear();
      storageManager = new StorageManager();
      bookmarkService = new BookmarkService(storageManager);

      const bookmark: Bookmark = {
        id: 'test-bookmark-id',
        url: 'https://example.com',
        title: 'Test Bookmark',
        favicon: 'https://example.com/favicon.ico',
        collectionId: 'test-collection',
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        order: 0,
      };

      // Save and delete the bookmark
      await storageManager.saveBookmark(bookmark);
      await bookmarkService.deleteBookmark(bookmark.id);

      // Manually modify the undo buffer entry to simulate 6 seconds passing
      const undoEntry = bookmarkService.getUndoBufferEntry(bookmark.id);
      if (undoEntry) {
        undoEntry.deletedAt = Date.now() - 6000; // 6 seconds ago
      }

      // Try to undo - should fail
      await expect(
        bookmarkService.undoDelete(bookmark.id)
      ).rejects.toThrow('Undo period expired');
    });

    it('should clear undo buffer entry after successful undo', async () => {
      await fc.assert(
        fc.asyncProperty(
          bookmarkArbitrary,
          async (bookmark) => {
            // Clear storage for this test run
            mockStorage.clear();
            storageManager = new StorageManager();
            bookmarkService = new BookmarkService(storageManager);

            // Save the bookmark
            await storageManager.saveBookmark(bookmark);

            // Delete the bookmark
            await bookmarkService.deleteBookmark(bookmark.id);

            // Verify undo buffer has entry
            expect(bookmarkService.getUndoBufferEntry(bookmark.id)).toBeDefined();

            // Undo the deletion
            await bookmarkService.undoDelete(bookmark.id);

            // Verify undo buffer entry is cleared
            expect(bookmarkService.getUndoBufferEntry(bookmark.id)).toBeUndefined();
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
