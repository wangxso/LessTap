import type { Bookmark } from '../types';
import { StorageManager } from '../storage/storage-manager';

/**
 * Bookmark Service
 * Handles bookmark business logic including duplicate detection,
 * collection reference management, visit tracking, and undo functionality
 */
export class BookmarkService {
  private storageManager: StorageManager;
  private undoBuffer: Map<string, { bookmark: Bookmark; deletedAt: number }>;
  private readonly UNDO_RETENTION_MS = 5000; // 5 seconds

  constructor(storageManager: StorageManager) {
    this.storageManager = storageManager;
    this.undoBuffer = new Map();
    
    // Clean up expired undo buffer entries periodically
    this.startUndoBufferCleanup();
  }

  /**
   * Check if a bookmark with the given URL already exists
   * Returns the existing bookmark if found, null otherwise
   */
  async findDuplicateByUrl(url: string): Promise<Bookmark | null> {
    const bookmarks = await this.storageManager.getAllBookmarks();
    const duplicate = bookmarks.find(b => b.url === url);
    return duplicate || null;
  }

  /**
   * Save a bookmark with duplicate detection
   * Throws error if duplicate exists
   */
  async saveBookmark(bookmark: Bookmark): Promise<void> {
    const duplicate = await this.findDuplicateByUrl(bookmark.url);
    
    if (duplicate) {
      throw new Error(`Duplicate bookmark found: ${duplicate.url}`);
    }

    await this.storageManager.saveBookmark(bookmark);
  }

  /**
   * Update bookmark's collection reference
   * Ensures the bookmark-collection reference integrity
   */
  async updateBookmarkCollection(bookmarkId: string, collectionId: string): Promise<void> {
    // Verify collection exists
    const collections = await this.storageManager.getAllCollections();
    const collectionExists = collections.some(c => c.id === collectionId);
    
    if (!collectionExists) {
      throw new Error(`Collection with id ${collectionId} not found`);
    }

    await this.storageManager.updateBookmark(bookmarkId, { collectionId });
  }

  /**
   * Increment visit count for a bookmark
   * Called when user clicks/accesses a bookmark
   */
  async incrementVisitCount(bookmarkId: string): Promise<void> {
    const bookmarks = await this.storageManager.getAllBookmarks();
    const bookmark = bookmarks.find(b => b.id === bookmarkId);
    
    if (!bookmark) {
      throw new Error(`Bookmark with id ${bookmarkId} not found`);
    }

    const newVisitCount = bookmark.visitCount + 1;
    await this.storageManager.updateBookmark(bookmarkId, { 
      visitCount: newVisitCount 
    });
  }

  /**
   * Delete a bookmark and store it in undo buffer
   * The bookmark can be restored within 5 seconds
   */
  async deleteBookmark(bookmarkId: string): Promise<void> {
    const bookmarks = await this.storageManager.getAllBookmarks();
    const bookmark = bookmarks.find(b => b.id === bookmarkId);
    
    if (!bookmark) {
      throw new Error(`Bookmark with id ${bookmarkId} not found`);
    }

    // Store in undo buffer before deletion
    this.undoBuffer.set(bookmarkId, {
      bookmark,
      deletedAt: Date.now(),
    });

    // Delete from storage
    await this.storageManager.deleteBookmark(bookmarkId);
  }

  /**
   * Restore a deleted bookmark from undo buffer
   * Only works within 5 seconds of deletion
   */
  async undoDelete(bookmarkId: string): Promise<void> {
    const entry = this.undoBuffer.get(bookmarkId);
    
    if (!entry) {
      throw new Error(`No undo entry found for bookmark ${bookmarkId}`);
    }

    const timeSinceDeletion = Date.now() - entry.deletedAt;
    if (timeSinceDeletion > this.UNDO_RETENTION_MS) {
      this.undoBuffer.delete(bookmarkId);
      throw new Error(`Undo period expired for bookmark ${bookmarkId}`);
    }

    // Restore the bookmark
    await this.storageManager.saveBookmark(entry.bookmark);
    this.undoBuffer.delete(bookmarkId);
  }

  /**
   * Get undo buffer entry for a bookmark (for testing)
   */
  getUndoBufferEntry(bookmarkId: string): { bookmark: Bookmark; deletedAt: number } | undefined {
    return this.undoBuffer.get(bookmarkId);
  }

  /**
   * Periodically clean up expired undo buffer entries
   */
  private startUndoBufferCleanup(): void {
    setInterval(() => {
      const now = Date.now();
      for (const [id, entry] of this.undoBuffer.entries()) {
        if (now - entry.deletedAt > this.UNDO_RETENTION_MS) {
          this.undoBuffer.delete(id);
        }
      }
    }, 1000); // Check every second
  }

  /**
   * Verify bookmark-collection reference integrity
   * Returns true if the bookmark's collectionId matches an existing collection
   */
  async verifyBookmarkCollectionIntegrity(bookmarkId: string): Promise<boolean> {
    const bookmarks = await this.storageManager.getAllBookmarks();
    const bookmark = bookmarks.find(b => b.id === bookmarkId);
    
    if (!bookmark) {
      return false;
    }

    const collections = await this.storageManager.getAllCollections();
    return collections.some(c => c.id === bookmark.collectionId);
  }
}
