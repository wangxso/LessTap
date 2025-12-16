import { useState, useEffect } from 'react';
import { useBookmarks } from '../contexts/BookmarkContext';
import { useCollections } from '../contexts/CollectionContext';
import { generateUUID } from '../utils/uuid';
import { isValidURL } from '../utils/validation';
import { sanitizeInput } from '../utils/sanitization';
import { getFaviconFromTab } from '../utils/favicon';
import type { Bookmark } from '../types';
import { BookmarkService } from '../services/bookmark-service';
import { useStorage } from '../hooks/useStorage';
import { useToast } from '../components';

interface CurrentTabInfo {
  url: string;
  title: string;
  favicon: string;
}

export default function Popup() {
  const { addBookmark } = useBookmarks();
  const { collections, loading: collectionsLoading } = useCollections();
  const storage = useStorage();
  const { showError, showSuccess } = useToast();
  
  const [currentTab, setCurrentTab] = useState<CurrentTabInfo | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [duplicateBookmark, setDuplicateBookmark] = useState<Bookmark | null>(null);

  // Capture current tab info on mount
  useEffect(() => {
    const captureCurrentTab = async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (tab && tab.url && tab.title) {
          // Use the favicon utility to get the favicon with caching
          const favicon = getFaviconFromTab(tab);
          
          setCurrentTab({
            url: tab.url,
            title: tab.title,
            favicon,
          });
          
          // Set custom title to current tab title by default
          setCustomTitle(tab.title);
        }
      } catch (err) {
        console.error('Error capturing current tab:', err);
        setError('Failed to capture current tab information');
      }
    };

    captureCurrentTab();
  }, []);

  // Set default collection when collections load
  useEffect(() => {
    if (collections.length > 0 && !selectedCollectionId) {
      // Find default "Uncategorized" collection or use first collection
      const defaultCollection = collections.find(c => c.name === 'Uncategorized') || collections[0];
      setSelectedCollectionId(defaultCollection.id);
    }
  }, [collections, selectedCollectionId]);

  // Check for duplicates when URL changes
  useEffect(() => {
    const checkDuplicate = async () => {
      if (!currentTab?.url) return;

      try {
        const bookmarkService = new BookmarkService(storage);
        const duplicate = await bookmarkService.findDuplicateByUrl(currentTab.url);
        
        if (duplicate) {
          setIsDuplicate(true);
          setDuplicateBookmark(duplicate);
        } else {
          setIsDuplicate(false);
          setDuplicateBookmark(null);
        }
      } catch (err) {
        console.error('Error checking for duplicates:', err);
      }
    };

    checkDuplicate();
  }, [currentTab?.url, storage]);

  const handleSave = async () => {
    if (!currentTab) {
      setError('No tab information available');
      return;
    }

    // Validate URL
    if (!isValidURL(currentTab.url)) {
      setError('Invalid URL format');
      return;
    }

    // Validate required fields
    if (!customTitle.trim()) {
      setError('Title is required');
      return;
    }

    if (!selectedCollectionId) {
      setError('Please select a collection');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      // Sanitize inputs
      const sanitizedTitle = sanitizeInput(customTitle.trim());
      const sanitizedNotes = notes.trim() ? sanitizeInput(notes.trim()) : undefined;

      // Create bookmark object
      const bookmark: Bookmark = {
        id: generateUUID(),
        url: currentTab.url,
        title: sanitizedTitle,
        favicon: currentTab.favicon,
        collectionId: selectedCollectionId,
        notes: sanitizedNotes,
        tags: [],
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        order: Date.now(), // Use timestamp for initial order
      };

      // Save bookmark
      await addBookmark(bookmark);

      // Show success message
      setSuccess(true);
      showSuccess('Bookmark saved successfully!');
      
      // Close popup after a short delay
      setTimeout(() => {
        window.close();
      }, 1000);
    } catch (err) {
      console.error('Error saving bookmark:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to save bookmark';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDuplicate = () => {
    // User confirmed they want to save duplicate
    setIsDuplicate(false);
    setDuplicateBookmark(null);
  };

  if (success) {
    return (
      <div className="w-96 p-6 bg-white">
        <div className="flex items-center justify-center text-green-600">
          <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-center text-lg font-medium mt-4">Bookmark saved successfully!</p>
      </div>
    );
  }

  return (
    <div className="w-96 p-4 bg-white">
      <h1 id="popup-title" className="text-xl font-bold mb-4 text-gray-800">Add Bookmark</h1>

      {error && (
        <div 
          className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm"
          role="alert"
          aria-live="polite"
        >
          {error}
        </div>
      )}

      {isDuplicate && duplicateBookmark && (
        <div 
          className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded"
          role="alert"
          aria-live="polite"
        >
          <p className="text-yellow-800 text-sm font-medium mb-2">
            This URL is already bookmarked
          </p>
          <p className="text-yellow-700 text-xs mb-2">
            Existing: "{duplicateBookmark.title}"
          </p>
          <button
            onClick={handleSaveDuplicate}
            className="text-xs text-yellow-800 underline hover:text-yellow-900 focus:outline-none focus:ring-2 focus:ring-yellow-500"
            aria-label="Save duplicate bookmark anyway"
          >
            Save anyway
          </button>
        </div>
      )}

      {currentTab && (
        <div className="mb-4 p-3 bg-gray-50 rounded border border-gray-200">
          <div className="flex items-start gap-3">
            <img 
              src={currentTab.favicon} 
              alt="" 
              className="w-6 h-6 mt-1 flex-shrink-0"
              onError={(e) => {
                e.currentTarget.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="gray"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>';
              }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {currentTab.title}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {currentTab.url}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
            Title *
          </label>
          <input
            id="title"
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter bookmark title"
            disabled={isSaving}
          />
        </div>

        <div>
          <label htmlFor="collection" className="block text-sm font-medium text-gray-700 mb-1">
            Collection *
          </label>
          <select
            id="collection"
            value={selectedCollectionId}
            onChange={(e) => setSelectedCollectionId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isSaving || collectionsLoading}
          >
            {collectionsLoading ? (
              <option>Loading collections...</option>
            ) : (
              collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
            Notes
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            placeholder="Add notes (optional)"
            disabled={isSaving}
          />
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving || !currentTab || collectionsLoading}
          className="w-full py-2 px-4 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          aria-label="Save bookmark"
        >
          {isSaving ? 'Saving...' : 'Save Bookmark'}
        </button>
      </div>
    </div>
  );
}
