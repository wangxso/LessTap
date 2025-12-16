import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import type { Message, Bookmark, Collection } from '../types';

// Create mock functions that will be shared across tests
const mockGetAllBookmarks = vi.fn().mockResolvedValue([]);
const mockSaveBookmark = vi.fn().mockResolvedValue(undefined);
const mockUpdateBookmark = vi.fn().mockResolvedValue(undefined);
const mockDeleteBookmark = vi.fn().mockResolvedValue(undefined);
const mockGetAllCollections = vi.fn().mockResolvedValue([]);
const mockSaveCollection = vi.fn().mockResolvedValue(undefined);
const mockUpdateCollection = vi.fn().mockResolvedValue(undefined);
const mockDeleteCollection = vi.fn().mockResolvedValue(undefined);
const mockGetSettings = vi.fn().mockResolvedValue({
  theme: 'auto',
  layout: 'grid',
  gridColumns: 4,
  showFavicons: true,
  showRecentSection: true,
  showFrequentSection: true,
  recentCount: 10,
  frequentCount: 10,
  searchPlaceholder: 'Search bookmarks...',
});
const mockSaveSettings = vi.fn().mockResolvedValue(undefined);
const mockEnsureDefaultCollection = vi.fn().mockResolvedValue(undefined);

// Mock the StorageManager
vi.mock('../storage/storage-manager', () => {
  return {
    StorageManager: vi.fn().mockImplementation(() => ({
      getAllBookmarks: mockGetAllBookmarks,
      saveBookmark: mockSaveBookmark,
      updateBookmark: mockUpdateBookmark,
      deleteBookmark: mockDeleteBookmark,
      getAllCollections: mockGetAllCollections,
      saveCollection: mockSaveCollection,
      updateCollection: mockUpdateCollection,
      deleteCollection: mockDeleteCollection,
      getSettings: mockGetSettings,
      saveSettings: mockSaveSettings,
      ensureDefaultCollection: mockEnsureDefaultCollection,
    })),
  };
});

describe('Background Service Worker - Unit Tests', () => {
  let messageListeners: Array<(message: any, sender: any, sendResponse: any) => boolean>;
  let installedListeners: Array<(details: any) => void>;
  let tabUpdateListeners: Array<(tabId: number, changeInfo: any, tab: any) => void>;
  
  beforeEach(() => {
    // Reset listeners
    messageListeners = [];
    installedListeners = [];
    tabUpdateListeners = [];

    // Clear all mock calls
    vi.clearAllMocks();
    
    // Reset mock implementations to defaults
    mockGetAllBookmarks.mockResolvedValue([]);
    mockGetAllCollections.mockResolvedValue([]);

    // Mock chrome.runtime API
    (globalThis as any).chrome = {
      runtime: {
        onMessage: {
          addListener: vi.fn((listener) => {
            messageListeners.push(listener);
          }),
        },
        onInstalled: {
          addListener: vi.fn((listener) => {
            installedListeners.push(listener);
          }),
        },
      },
      tabs: {
        onUpdated: {
          addListener: vi.fn((listener) => {
            tabUpdateListeners.push(listener);
          }),
        },
      },
    };

    // Clear module cache and re-import to register listeners
    vi.resetModules();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Message Handling', () => {
    it('should handle GET_BOOKMARKS message', async () => {
      const mockBookmarks: Bookmark[] = [
        {
          id: 'bookmark-1',
          url: 'https://example.com',
          title: 'Example',
          favicon: 'https://example.com/favicon.ico',
          collectionId: 'col-1',
          visitCount: 5,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          order: 0,
        },
      ];

      // Set up mock to return bookmarks
      mockGetAllBookmarks.mockResolvedValue(mockBookmarks);

      // Import module to register listeners
      await import('./service-worker');

      const message: Message = { type: 'GET_BOOKMARKS' };
      const sendResponse = vi.fn();

      // Trigger message listener
      const listener = messageListeners[0];
      const result = listener(message, {}, sendResponse);

      expect(result).toBe(true); // Should return true for async response

      // Wait for async handling
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalledWith({
        success: true,
        data: mockBookmarks,
      });
    });

    it('should handle SAVE_BOOKMARK message', async () => {
      await import('./service-worker');

      const mockBookmark: Bookmark = {
        id: 'bookmark-1',
        url: 'https://example.com',
        title: 'Example',
        favicon: 'https://example.com/favicon.ico',
        collectionId: 'col-1',
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        order: 0,
      };

      const message: Message = {
        type: 'SAVE_BOOKMARK',
        payload: mockBookmark,
      };
      const sendResponse = vi.fn();

      const listener = messageListeners[0];
      listener(message, {}, sendResponse);

      await new Promise(resolve => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalledWith({
        success: true,
        data: { success: true },
      });
    });

    it('should handle UPDATE_BOOKMARK message', async () => {
      await import('./service-worker');

      const message: Message = {
        type: 'UPDATE_BOOKMARK',
        payload: {
          id: 'bookmark-1',
          updates: { title: 'Updated Title' },
        },
      };
      const sendResponse = vi.fn();

      const listener = messageListeners[0];
      listener(message, {}, sendResponse);

      await new Promise(resolve => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalledWith({
        success: true,
        data: { success: true },
      });
    });

    it('should handle DELETE_BOOKMARK message', async () => {
      await import('./service-worker');

      const message: Message = {
        type: 'DELETE_BOOKMARK',
        payload: { id: 'bookmark-1' },
      };
      const sendResponse = vi.fn();

      const listener = messageListeners[0];
      listener(message, {}, sendResponse);

      await new Promise(resolve => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalledWith({
        success: true,
        data: { success: true },
      });
    });

    it('should handle GET_COLLECTIONS message', async () => {
      const mockCollections: Collection[] = [
        {
          id: 'col-1',
          name: 'Test Collection',
          order: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ];

      // Set up mock to return collections
      mockGetAllCollections.mockResolvedValue(mockCollections);

      await import('./service-worker');

      const message: Message = { type: 'GET_COLLECTIONS' };
      const sendResponse = vi.fn();

      const listener = messageListeners[0];
      listener(message, {}, sendResponse);

      await new Promise(resolve => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalledWith({
        success: true,
        data: mockCollections,
      });
    });

    it('should handle GET_SETTINGS message', async () => {
      await import('./service-worker');

      const message: Message = { type: 'GET_SETTINGS' };
      const sendResponse = vi.fn();

      const listener = messageListeners[0];
      listener(message, {}, sendResponse);

      await new Promise(resolve => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalled();
      const response = sendResponse.mock.calls[0][0];
      expect(response.success).toBe(true);
      expect(response.data).toHaveProperty('theme');
    });

    it('should handle errors in message processing', async () => {
      // Set up mock to throw error
      mockGetAllBookmarks.mockRejectedValue(new Error('Storage error'));

      await import('./service-worker');

      const message: Message = { type: 'GET_BOOKMARKS' };
      const sendResponse = vi.fn();

      const listener = messageListeners[0];
      listener(message, {}, sendResponse);

      await new Promise(resolve => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalledWith({
        success: false,
        error: 'Storage error',
      });
    });

    it('should handle unknown message types', async () => {
      await import('./service-worker');

      const message: Message = { type: 'UNKNOWN_TYPE' as any };
      const sendResponse = vi.fn();

      const listener = messageListeners[0];
      listener(message, {}, sendResponse);

      await new Promise(resolve => setTimeout(resolve, 10));

      expect(sendResponse).toHaveBeenCalled();
      const response = sendResponse.mock.calls[0][0];
      expect(response.success).toBe(false);
      expect(response.error).toContain('Unknown message type');
    });
  });

  describe('Visit Count Tracking', () => {
    it('should increment visit count when bookmark URL is visited', async () => {
      const mockBookmarks: Bookmark[] = [
        {
          id: 'bookmark-1',
          url: 'https://example.com',
          title: 'Example',
          favicon: 'https://example.com/favicon.ico',
          collectionId: 'col-1',
          visitCount: 5,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          order: 0,
        },
      ];

      // Set up mock to return bookmarks
      mockGetAllBookmarks.mockResolvedValue(mockBookmarks);

      await import('./service-worker');

      // Simulate tab update with matching URL
      const listener = tabUpdateListeners[0];
      await listener(1, { status: 'complete' }, { url: 'https://example.com' });

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 10));

      // Verify updateBookmark was called with incremented visit count
      expect(mockUpdateBookmark).toHaveBeenCalledWith('bookmark-1', {
        visitCount: 6,
      });
    });

    it('should not increment visit count for non-bookmark URLs', async () => {
      const mockBookmarks: Bookmark[] = [
        {
          id: 'bookmark-1',
          url: 'https://example.com',
          title: 'Example',
          favicon: 'https://example.com/favicon.ico',
          collectionId: 'col-1',
          visitCount: 5,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          order: 0,
        },
      ];

      // Set up mock to return bookmarks
      mockGetAllBookmarks.mockResolvedValue(mockBookmarks);

      await import('./service-worker');

      // Simulate tab update with non-matching URL
      const listener = tabUpdateListeners[0];
      await listener(1, { status: 'complete' }, { url: 'https://other-site.com' });

      await new Promise(resolve => setTimeout(resolve, 10));

      // Verify updateBookmark was NOT called
      expect(mockUpdateBookmark).not.toHaveBeenCalled();
    });

    it('should handle errors during visit tracking gracefully', async () => {
      const mockBookmarks: Bookmark[] = [
        {
          id: 'bookmark-1',
          url: 'https://example.com',
          title: 'Example',
          favicon: 'https://example.com/favicon.ico',
          collectionId: 'col-1',
          visitCount: 5,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          order: 0,
        },
      ];

      // Set up mocks
      mockGetAllBookmarks.mockResolvedValue(mockBookmarks);
      mockUpdateBookmark.mockRejectedValue(new Error('Update failed'));

      await import('./service-worker');

      // Simulate tab update - should not throw
      const listener = tabUpdateListeners[0];
      await expect(
        listener(1, { status: 'complete' }, { url: 'https://example.com' })
      ).resolves.not.toThrow();
    });
  });

  describe('Extension Installation', () => {
    it('should initialize default collection on install', async () => {
      await import('./service-worker');

      // Trigger install event
      const listener = installedListeners[0];
      await listener({ reason: 'install' });

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 10));

      // Verify ensureDefaultCollection was called
      expect(mockEnsureDefaultCollection).toHaveBeenCalled();
    });

    it('should initialize default collection on update', async () => {
      await import('./service-worker');

      // Trigger update event
      const listener = installedListeners[0];
      await listener({ reason: 'update' });

      await new Promise(resolve => setTimeout(resolve, 10));

      expect(mockEnsureDefaultCollection).toHaveBeenCalled();
    });

    it('should handle errors during initialization gracefully', async () => {
      mockEnsureDefaultCollection.mockRejectedValue(new Error('Init failed'));

      await import('./service-worker');

      // Trigger install event - should not throw
      const listener = installedListeners[0];
      await expect(listener({ reason: 'install' })).resolves.not.toThrow();
    });
  });
});
