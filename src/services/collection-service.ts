import type { Collection } from '../types';
import { StorageManager } from '../storage/storage-manager';

/**
 * Collection Service
 * Handles collection business logic including validation,
 * rename with bookmark reference updates, and deletion with orphan prevention
 */
export class CollectionService {
  private storageManager: StorageManager;
  private readonly DEFAULT_COLLECTION_ID = 'default';
  private readonly MAX_NAME_LENGTH = 50;

  constructor(storageManager: StorageManager) {
    this.storageManager = storageManager;
  }

  /**
   * Validate collection name
   * Returns true if valid, false otherwise
   */
  validateCollectionName(name: string): boolean {
    // Name must be non-empty and within length limits
    if (!name || name.trim().length === 0) {
      return false;
    }

    if (name.length > this.MAX_NAME_LENGTH) {
      return false;
    }

    return true;
  }

  /**
   * Create a new collection with validation
   * Throws error if validation fails
   */
  async createCollection(collection: Collection): Promise<void> {
    if (!this.validateCollectionName(collection.name)) {
      throw new Error('Invalid collection name: must be non-empty and within length limits');
    }

    await this.storageManager.saveCollection(collection);
  }

  /**
   * Rename a collection and update all associated bookmarks
   * Ensures all bookmark references remain valid after rename
   */
  async renameCollection(collectionId: string, newName: string): Promise<void> {
    // Validate new name
    if (!this.validateCollectionName(newName)) {
      throw new Error('Invalid collection name: must be non-empty and within length limits');
    }

    // Verify collection exists
    const collections = await this.storageManager.getAllCollections();
    const collection = collections.find(c => c.id === collectionId);
    
    if (!collection) {
      throw new Error(`Collection with id ${collectionId} not found`);
    }

    // Update the collection name
    // Note: The collection ID remains the same, so bookmark references don't need updating
    // This maintains reference integrity automatically
    await this.storageManager.updateCollection(collectionId, { name: newName });
  }

  /**
   * Delete a collection and move all bookmarks to default collection
   * Prevents bookmark orphans by reassigning to default collection
   */
  async deleteCollection(collectionId: string): Promise<void> {
    // Cannot delete the default collection
    if (collectionId === this.DEFAULT_COLLECTION_ID) {
      throw new Error('Cannot delete the default collection');
    }

    // Verify collection exists
    const collections = await this.storageManager.getAllCollections();
    const collection = collections.find(c => c.id === collectionId);
    
    if (!collection) {
      throw new Error(`Collection with id ${collectionId} not found`);
    }

    // Ensure default collection exists
    await this.storageManager.ensureDefaultCollection();

    // Move all bookmarks from this collection to default collection
    const bookmarks = await this.storageManager.getAllBookmarks();
    const bookmarksInCollection = bookmarks.filter(b => b.collectionId === collectionId);

    for (const bookmark of bookmarksInCollection) {
      await this.storageManager.updateBookmark(bookmark.id, {
        collectionId: this.DEFAULT_COLLECTION_ID,
      });
    }

    // Delete the collection
    await this.storageManager.deleteCollection(collectionId);
  }

  /**
   * Verify that no bookmarks are orphaned (reference non-existent collections)
   * Returns true if all bookmarks have valid collection references
   */
  async verifyNoOrphanedBookmarks(): Promise<boolean> {
    const bookmarks = await this.storageManager.getAllBookmarks();
    const collections = await this.storageManager.getAllCollections();
    const collectionIds = new Set(collections.map(c => c.id));

    // Check if all bookmarks reference existing collections
    for (const bookmark of bookmarks) {
      if (!collectionIds.has(bookmark.collectionId)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get all bookmarks in a specific collection
   */
  async getBookmarksInCollection(collectionId: string): Promise<number> {
    const bookmarks = await this.storageManager.getAllBookmarks();
    return bookmarks.filter(b => b.collectionId === collectionId).length;
  }
}
