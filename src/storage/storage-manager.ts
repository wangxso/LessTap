import type { Bookmark, Collection, Settings } from '../types';

/**
 * Storage Manager for Chrome Extension
 * Handles all interactions with chrome.storage API
 * Implements fallback from sync to local storage
 */
export class StorageManager {
  private static readonly BOOKMARKS_KEY = 'bookmarks';
  private static readonly COLLECTIONS_KEY = 'collections';
  private static readonly SETTINGS_KEY = 'settings';

  private storageArea: chrome.storage.StorageArea;

  constructor() {
    // Try to use sync storage, fallback to local if unavailable
    this.storageArea = this.getAvailableStorage();
  }

  /**
   * Determine which storage area to use (sync or local)
   */
  private getAvailableStorage(): chrome.storage.StorageArea {
    try {
      if (chrome.storage.sync) {
        return chrome.storage.sync;
      }
    } catch (error) {
      console.warn('chrome.storage.sync unavailable, falling back to local storage');
    }
    return chrome.storage.local;
  }

  /**
   * Generic get method with error handling
   */
  private async get<T>(key: string): Promise<T | null> {
    try {
      const result = await this.storageArea.get(key);
      return result[key] || null;
    } catch (error) {
      this.handleStorageError(error);
      return null;
    }
  }

  /**
   * Generic set method with error handling
   */
  private async set(key: string, value: any): Promise<void> {
    try {
      await this.storageArea.set({ [key]: value });
    } catch (error) {
      this.handleStorageError(error);
      throw error;
    }
  }

  /**
   * Handle storage errors (quota exceeded, sync disabled, etc.)
   */
  private handleStorageError(error: any): void {
    if (error.message?.includes('QUOTA_BYTES')) {
      console.error('Storage quota exceeded. Please delete some bookmarks.');
      throw new Error('Storage quota exceeded');
    } else if (error.message?.includes('sync')) {
      console.warn('Sync storage error, attempting fallback to local storage');
      this.storageArea = chrome.storage.local;
    } else {
      console.error('Storage error:', error);
    }
  }

  // ==================== Bookmark Methods ====================

  /**
   * Get all bookmarks from storage
   */
  async getAllBookmarks(): Promise<Bookmark[]> {
    const bookmarks = await this.get<Bookmark[]>(StorageManager.BOOKMARKS_KEY);
    return bookmarks || [];
  }

  /**
   * Save a new bookmark
   */
  async saveBookmark(bookmark: Bookmark): Promise<void> {
    const bookmarks = await this.getAllBookmarks();
    bookmarks.push(bookmark);
    await this.set(StorageManager.BOOKMARKS_KEY, bookmarks);
  }

  /**
   * Update an existing bookmark
   */
  async updateBookmark(id: string, updates: Partial<Bookmark>): Promise<void> {
    const bookmarks = await this.getAllBookmarks();
    const index = bookmarks.findIndex(b => b.id === id);
    
    if (index === -1) {
      throw new Error(`Bookmark with id ${id} not found`);
    }

    bookmarks[index] = {
      ...bookmarks[index],
      ...updates,
      updatedAt: Date.now(),
    };

    await this.set(StorageManager.BOOKMARKS_KEY, bookmarks);
  }

  /**
   * Delete a bookmark
   */
  async deleteBookmark(id: string): Promise<void> {
    const bookmarks = await this.getAllBookmarks();
    const filtered = bookmarks.filter(b => b.id !== id);
    
    if (filtered.length === bookmarks.length) {
      throw new Error(`Bookmark with id ${id} not found`);
    }

    await this.set(StorageManager.BOOKMARKS_KEY, filtered);
  }

  // ==================== Collection Methods ====================

  /**
   * Get all collections from storage
   */
  async getAllCollections(): Promise<Collection[]> {
    const collections = await this.get<Collection[]>(StorageManager.COLLECTIONS_KEY);
    return collections || [];
  }

  /**
   * Save a new collection
   */
  async saveCollection(collection: Collection): Promise<void> {
    const collections = await this.getAllCollections();
    collections.push(collection);
    await this.set(StorageManager.COLLECTIONS_KEY, collections);
  }

  /**
   * Update an existing collection
   */
  async updateCollection(id: string, updates: Partial<Collection>): Promise<void> {
    const collections = await this.getAllCollections();
    const index = collections.findIndex(c => c.id === id);
    
    if (index === -1) {
      throw new Error(`Collection with id ${id} not found`);
    }

    collections[index] = {
      ...collections[index],
      ...updates,
      updatedAt: Date.now(),
    };

    await this.set(StorageManager.COLLECTIONS_KEY, collections);
  }

  /**
   * Delete a collection
   */
  async deleteCollection(id: string): Promise<void> {
    const collections = await this.getAllCollections();
    const filtered = collections.filter(c => c.id !== id);
    
    if (filtered.length === collections.length) {
      throw new Error(`Collection with id ${id} not found`);
    }

    await this.set(StorageManager.COLLECTIONS_KEY, filtered);
  }

  // ==================== Settings Methods ====================

  /**
   * Get settings from storage
   */
  async getSettings(): Promise<Settings> {
    const settings = await this.get<Settings>(StorageManager.SETTINGS_KEY);
    return settings || this.getDefaultSettings();
  }

  /**
   * Save settings to storage
   */
  async saveSettings(settings: Settings): Promise<void> {
    await this.set(StorageManager.SETTINGS_KEY, settings);
  }

  /**
   * Get default settings
   */
  private getDefaultSettings(): Settings {
    return {
      theme: 'auto',
      layout: 'grid',
      gridColumns: 4,
      showFavicons: true,
      showRecentSection: true,
      showFrequentSection: true,
      recentCount: 10,
      frequentCount: 10,
      searchPlaceholder: 'Search bookmarks...',
    };
  }

  // ==================== Initialization Methods ====================

  /**
   * Ensure default "Uncategorized" collection exists
   * This should be called on extension install/update
   */
  async ensureDefaultCollection(): Promise<void> {
    const collections = await this.getAllCollections();
    
    // Check if default collection already exists
    const hasDefaultCollection = collections.some(
      c => c.name === 'Uncategorized' || c.id === 'default'
    );

    if (!hasDefaultCollection) {
      const defaultCollection: Collection = {
        id: 'default',
        name: 'Uncategorized',
        order: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      
      await this.saveCollection(defaultCollection);
    }
  }
}
