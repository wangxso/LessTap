// Background Service Worker
// Handles extension lifecycle events and message passing

import { StorageManager } from '../storage/storage-manager';
import type { Message } from '../types';

const storageManager = new StorageManager();

/**
 * Handle extension install/update events
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Extension installed:', details.reason);
  
  if (details.reason === 'install' || details.reason === 'update') {
    // Initialize default collection on install or update
    try {
      await storageManager.ensureDefaultCollection();
      console.log('Default collection initialized');
    } catch (error) {
      console.error('Failed to initialize default collection:', error);
    }
  }
});

/**
 * Handle messages from UI components
 */
chrome.runtime.onMessage.addListener((message: Message, _sender, sendResponse) => {
  console.log('Message received:', message);
  
  // Handle message asynchronously
  handleMessage(message)
    .then(result => {
      sendResponse({ success: true, data: result });
    })
    .catch(error => {
      console.error('Message handling error:', error);
      sendResponse({ success: false, error: error.message });
    });
  
  // Return true to indicate async response
  return true;
});

/**
 * Handle different message types
 */
async function handleMessage(message: Message): Promise<any> {
  switch (message.type) {
    case 'GET_BOOKMARKS':
      return await storageManager.getAllBookmarks();
    
    case 'SAVE_BOOKMARK':
      await storageManager.saveBookmark(message.payload);
      return { success: true };
    
    case 'UPDATE_BOOKMARK':
      await storageManager.updateBookmark(message.payload.id, message.payload.updates);
      return { success: true };
    
    case 'DELETE_BOOKMARK':
      await storageManager.deleteBookmark(message.payload.id);
      return { success: true };
    
    case 'GET_COLLECTIONS':
      return await storageManager.getAllCollections();
    
    case 'SAVE_COLLECTION':
      await storageManager.saveCollection(message.payload);
      return { success: true };
    
    case 'UPDATE_COLLECTION':
      await storageManager.updateCollection(message.payload.id, message.payload.updates);
      return { success: true };
    
    case 'DELETE_COLLECTION':
      await storageManager.deleteCollection(message.payload.id);
      return { success: true };
    
    case 'GET_SETTINGS':
      return await storageManager.getSettings();
    
    case 'SAVE_SETTINGS':
      await storageManager.saveSettings(message.payload);
      return { success: true };
    
    case 'EXPORT_DATA':
      return await exportData();
    
    case 'IMPORT_DATA':
      await importData(message.payload);
      return { success: true };
    
    default:
      throw new Error(`Unknown message type: ${message.type}`);
  }
}

/**
 * Export all bookmarks and collections
 */
async function exportData(): Promise<{ bookmarks: any[], collections: any[] }> {
  const bookmarks = await storageManager.getAllBookmarks();
  const collections = await storageManager.getAllCollections();
  return { bookmarks, collections };
}

/**
 * Import bookmarks and collections
 */
async function importData(data: { bookmarks: any[], collections: any[] }): Promise<void> {
  // Import collections first
  if (data.collections && Array.isArray(data.collections)) {
    for (const collection of data.collections) {
      try {
        await storageManager.saveCollection(collection);
      } catch (error) {
        console.warn('Failed to import collection:', collection, error);
      }
    }
  }
  
  // Then import bookmarks
  if (data.bookmarks && Array.isArray(data.bookmarks)) {
    for (const bookmark of data.bookmarks) {
      try {
        await storageManager.saveBookmark(bookmark);
      } catch (error) {
        console.warn('Failed to import bookmark:', bookmark, error);
      }
    }
  }
}

/**
 * Track bookmark clicks and increment visit count
 * This should be called when a bookmark is clicked
 */
export async function trackBookmarkVisit(bookmarkId: string): Promise<void> {
  try {
    const bookmarks = await storageManager.getAllBookmarks();
    const bookmark = bookmarks.find(b => b.id === bookmarkId);
    
    if (bookmark) {
      await storageManager.updateBookmark(bookmarkId, {
        visitCount: bookmark.visitCount + 1,
      });
      console.log(`Visit count incremented for bookmark: ${bookmarkId}`);
    }
  } catch (error) {
    console.error('Failed to track bookmark visit:', error);
  }
}

// Listen for tab updates to track bookmark visits
// This is a simplified approach - in a real implementation, you'd need to
// match the URL against bookmarks when a tab is activated or updated
chrome.tabs.onUpdated.addListener(async (_tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    try {
      const bookmarks = await storageManager.getAllBookmarks();
      const matchingBookmark = bookmarks.find(b => b.url === tab.url);
      
      if (matchingBookmark) {
        await trackBookmarkVisit(matchingBookmark.id);
      }
    } catch (error) {
      console.error('Failed to track visit on tab update:', error);
    }
  }
});

export {};
