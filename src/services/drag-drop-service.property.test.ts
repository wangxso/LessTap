import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { DragDropService } from './drag-drop-service';
import { StorageManager } from '../storage/storage-manager';
import type { Bookmark } from '../types';

// Mock chrome.storage API
const mockStorage = new Map<string, any>();

(globalThis as any).chrome = {
  storage: {
    sync: {
      get: async (key: string) => {
        return { [key]: mockStorage.get(key) };
      },
      set: async (items: Record<string, any>) => {
        Object.entries(items).forEach(([key, value]) => {
          mockStorage.set(key, value);
        });
      },
    },
    local: {
      get: async (key: string) => {
        return { [key]: mockStorage.get(key) };
      },
      set: async (items: Record<string, any>) => {
        Object.entries(items).forEach(([key, value]) => {
          mockStorage.set(key, value);
        });
      },
    },
  },
} as any;

describe('DragDropService Property Tests', () => {
  let storageManager: StorageManager;
  let dragDropService: DragDropService;

  beforeEach(() => {
    mockStorage.clear();
    storageManager = new StorageManager();
    dragDropService = new DragDropService(storageManager);
  });

  // Generator for valid bookmark
  const bookmarkArb = (collectionId: string, order: number) =>
    fc.record({
      id: fc.uuid(),
      url: fc.webUrl(),
      title: fc.string({ minLength: 1, maxLength: 100 }),
      favicon: fc.webUrl(),
      collectionId: fc.constant(collectionId),
      notes: fc.option(fc.string({ maxLength: 500 }), { nil: undefined }),
      tags: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 10 }), { nil: undefined }),
      visitCount: fc.nat(),
      createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
      updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
      order: fc.constant(order),
    });

  // Generator for collection
  const collectionArb = fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 1, maxLength: 50 }),
    color: fc.option(fc.hexaString({ minLength: 6, maxLength: 6 }), { nil: undefined }),
    icon: fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }),
    order: fc.nat(),
    createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
    updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  });

  /**
   * Feature: bookmark-tab-manager, Property 21: Drag-drop order persistence
   * Validates: Requirements 8.2, 8.5
   */
  it('Property 21: For any bookmark reordering via drag-drop, the new order should be immediately persisted to storage', async () => {
    await fc.assert(
      fc.asyncProperty(
        collectionArb,
        fc.integer({ min: 3, max: 10 }),
        async (collection, bookmarkCount) => {
          // Setup: Create a collection and multiple bookmarks
          await storageManager.saveCollection(collection);

          const bookmarks: Bookmark[] = [];
          for (let i = 0; i < bookmarkCount; i++) {
            const bookmark = await fc.sample(bookmarkArb(collection.id, i), 1)[0];
            bookmarks.push(bookmark);
            await storageManager.saveBookmark(bookmark);
          }

          // Pick a random bookmark to move
          const sourceIndex = Math.floor(Math.random() * bookmarkCount);
          const targetIndex = Math.floor(Math.random() * bookmarkCount);
          
          if (sourceIndex === targetIndex) {
            return true; // Skip if no actual movement
          }

          const bookmarkToMove = bookmarks[sourceIndex];

          // Action: Reorder the bookmark
          await dragDropService.reorderBookmarks(
            bookmarkToMove.id,
            targetIndex,
            collection.id
          );

          // Verification: Check that the order is persisted in storage
          const storedBookmarks = await storageManager.getAllBookmarks();
          const collectionBookmarks = storedBookmarks
            .filter(b => b.collectionId === collection.id)
            .sort((a, b) => a.order - b.order);

          // The moved bookmark should be at the target position
          const movedBookmark = collectionBookmarks.find(b => b.id === bookmarkToMove.id);
          expect(movedBookmark).toBeDefined();
          expect(movedBookmark!.order).toBe(targetIndex);

          // All bookmarks should have unique, sequential orders starting from 0
          const orders = collectionBookmarks.map(b => b.order);
          const expectedOrders = Array.from({ length: bookmarkCount }, (_, i) => i);
          
          // Orders should be sequential (though not necessarily in the same bookmark order)
          expect(orders.sort((a, b) => a - b)).toEqual(expectedOrders);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: bookmark-tab-manager, Property 22: Drag-drop collection reassignment
   * Validates: Requirements 8.3
   */
  it('Property 22: For any bookmark dragged to a different collection, the collectionId should be updated to the target collection', async () => {
    await fc.assert(
      fc.asyncProperty(
        collectionArb,
        collectionArb,
        fc.integer({ min: 2, max: 5 }),
        async (sourceCollection, targetCollection, bookmarkCount) => {
          // Ensure collections have different IDs
          if (sourceCollection.id === targetCollection.id) {
            targetCollection = { ...targetCollection, id: sourceCollection.id + '-different' };
          }

          // Setup: Create two collections and bookmarks in the source collection
          await storageManager.saveCollection(sourceCollection);
          await storageManager.saveCollection(targetCollection);

          const bookmarks: Bookmark[] = [];
          for (let i = 0; i < bookmarkCount; i++) {
            const bookmark = await fc.sample(bookmarkArb(sourceCollection.id, i), 1)[0];
            bookmarks.push(bookmark);
            await storageManager.saveBookmark(bookmark);
          }

          // Pick a random bookmark to move
          const bookmarkToMove = bookmarks[Math.floor(Math.random() * bookmarkCount)];

          // Action: Move the bookmark to the target collection
          await dragDropService.moveBookmarkToCollection(
            bookmarkToMove.id,
            targetCollection.id
          );

          // Verification: Check that the collectionId is updated
          const storedBookmarks = await storageManager.getAllBookmarks();
          const movedBookmark = storedBookmarks.find(b => b.id === bookmarkToMove.id);

          expect(movedBookmark).toBeDefined();
          expect(movedBookmark!.collectionId).toBe(targetCollection.id);

          // Verify the bookmark is no longer in the source collection
          const sourceCollectionBookmarks = storedBookmarks.filter(
            b => b.collectionId === sourceCollection.id
          );
          expect(sourceCollectionBookmarks.every(b => b.id !== bookmarkToMove.id)).toBe(true);

          // Verify the bookmark is in the target collection
          const targetCollectionBookmarks = storedBookmarks.filter(
            b => b.collectionId === targetCollection.id
          );
          expect(targetCollectionBookmarks.some(b => b.id === bookmarkToMove.id)).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
