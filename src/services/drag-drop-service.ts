// Drag and drop service for managing bookmark reordering
import { StorageManager } from '../storage/storage-manager';

/**
 * Drag and Drop Service
 * Handles bookmark reordering and collection reassignment via drag-and-drop
 */
export class DragDropService {
  private storageManager: StorageManager;

  constructor(storageManager: StorageManager) {
    this.storageManager = storageManager;
  }

  /**
   * Reorder bookmarks within the same collection
   * Updates the order property of affected bookmarks
   */
  async reorderBookmarks(
    bookmarkId: string,
    newOrder: number,
    collectionId: string
  ): Promise<void> {
    const bookmarks = await this.storageManager.getAllBookmarks();
    const bookmark = bookmarks.find(b => b.id === bookmarkId);

    if (!bookmark) {
      throw new Error(`Bookmark with id ${bookmarkId} not found`);
    }

    // Get all bookmarks in the same collection
    const collectionBookmarks = bookmarks
      .filter(b => b.collectionId === collectionId)
      .sort((a, b) => a.order - b.order);

    const oldOrder = bookmark.order;

    // Update orders for affected bookmarks
    const updates: Array<{ id: string; order: number }> = [];

    if (newOrder > oldOrder) {
      // Moving down: shift bookmarks between old and new position up
      collectionBookmarks.forEach(b => {
        if (b.id === bookmarkId) {
          updates.push({ id: b.id, order: newOrder });
        } else if (b.order > oldOrder && b.order <= newOrder) {
          updates.push({ id: b.id, order: b.order - 1 });
        }
      });
    } else if (newOrder < oldOrder) {
      // Moving up: shift bookmarks between new and old position down
      collectionBookmarks.forEach(b => {
        if (b.id === bookmarkId) {
          updates.push({ id: b.id, order: newOrder });
        } else if (b.order >= newOrder && b.order < oldOrder) {
          updates.push({ id: b.id, order: b.order + 1 });
        }
      });
    }

    // Apply all updates
    for (const update of updates) {
      await this.storageManager.updateBookmark(update.id, { order: update.order });
    }
  }

  /**
   * Move a bookmark to a different collection
   * Updates the collectionId and reorders bookmarks in both collections
   */
  async moveBookmarkToCollection(
    bookmarkId: string,
    targetCollectionId: string,
    targetOrder?: number
  ): Promise<void> {
    const bookmarks = await this.storageManager.getAllBookmarks();
    const bookmark = bookmarks.find(b => b.id === bookmarkId);

    if (!bookmark) {
      throw new Error(`Bookmark with id ${bookmarkId} not found`);
    }

    // Verify target collection exists
    const collections = await this.storageManager.getAllCollections();
    const targetCollection = collections.find(c => c.id === targetCollectionId);

    if (!targetCollection) {
      throw new Error(`Collection with id ${targetCollectionId} not found`);
    }

    const sourceCollectionId = bookmark.collectionId;

    // If moving to the same collection, just reorder
    if (sourceCollectionId === targetCollectionId) {
      if (targetOrder !== undefined) {
        await this.reorderBookmarks(bookmarkId, targetOrder, targetCollectionId);
      }
      return;
    }

    // Get bookmarks in target collection
    const targetCollectionBookmarks = bookmarks
      .filter(b => b.collectionId === targetCollectionId)
      .sort((a, b) => a.order - b.order);

    // Determine the new order (append to end if not specified)
    const newOrder = targetOrder !== undefined 
      ? targetOrder 
      : targetCollectionBookmarks.length;

    // Update the bookmark's collection and order
    await this.storageManager.updateBookmark(bookmarkId, {
      collectionId: targetCollectionId,
      order: newOrder,
    });

    // Shift bookmarks in target collection to make room
    if (targetOrder !== undefined) {
      for (const b of targetCollectionBookmarks) {
        if (b.order >= newOrder) {
          await this.storageManager.updateBookmark(b.id, { order: b.order + 1 });
        }
      }
    }

    // Reorder bookmarks in source collection to fill the gap
    const sourceCollectionBookmarks = bookmarks
      .filter(b => b.collectionId === sourceCollectionId && b.id !== bookmarkId)
      .sort((a, b) => a.order - b.order);

    for (let i = 0; i < sourceCollectionBookmarks.length; i++) {
      if (sourceCollectionBookmarks[i].order !== i) {
        await this.storageManager.updateBookmark(sourceCollectionBookmarks[i].id, { order: i });
      }
    }
  }

  /**
   * Get the current order of bookmarks in a collection
   * Useful for testing and verification
   */
  async getBookmarkOrder(collectionId: string): Promise<string[]> {
    const bookmarks = await this.storageManager.getAllBookmarks();
    return bookmarks
      .filter(b => b.collectionId === collectionId)
      .sort((a, b) => a.order - b.order)
      .map(b => b.id);
  }
}
