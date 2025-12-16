import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Popup from './Popup';
import { BookmarkProvider } from '../contexts/BookmarkContext';
import { CollectionProvider } from '../contexts/CollectionContext';
import { ToastProvider } from '../components';
import type { Bookmark, Collection } from '../types';

// Mock Chrome APIs
const mockChrome = {
  tabs: {
    query: vi.fn(),
  },
  storage: {
    sync: {
      get: vi.fn(),
      set: vi.fn(),
    },
  },
};

(globalThis as any).chrome = mockChrome;

// Helper to render Popup with providers
function renderPopup() {
  return render(
    <ToastProvider>
      <CollectionProvider>
        <BookmarkProvider>
          <Popup />
        </BookmarkProvider>
      </CollectionProvider>
    </ToastProvider>
  );
}

describe('Popup Integration Tests', () => {
  const mockTab = {
    url: 'https://example.com',
    title: 'Example Website',
    favIconUrl: 'https://example.com/favicon.ico',
  };

  const mockCollection: Collection = {
    id: 'default-collection',
    name: 'Uncategorized',
    order: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock chrome.tabs.query to return current tab
    mockChrome.tabs.query.mockResolvedValue([mockTab]);
    
    // Mock storage to return default collection
    mockChrome.storage.sync.get.mockImplementation((keys) => {
      if (keys === 'collections' || (Array.isArray(keys) && keys.includes('collections'))) {
        return Promise.resolve({ collections: [mockCollection] });
      }
      if (keys === 'bookmarks' || (Array.isArray(keys) && keys.includes('bookmarks'))) {
        return Promise.resolve({ bookmarks: [] });
      }
      return Promise.resolve({});
    });
    
    mockChrome.storage.sync.set.mockResolvedValue(undefined);
  });

  it('should capture current tab information on load', async () => {
    renderPopup();

    await waitFor(() => {
      expect(screen.getByText('Example Website')).toBeInTheDocument();
      expect(screen.getByText('https://example.com')).toBeInTheDocument();
    });

    expect(mockChrome.tabs.query).toHaveBeenCalledWith({
      active: true,
      currentWindow: true,
    });
  });

  it('should pre-fill title with current tab title', async () => {
    renderPopup();

    await waitFor(() => {
      const titleInput = screen.getByLabelText(/title/i) as HTMLInputElement;
      expect(titleInput.value).toBe('Example Website');
    });
  });

  it('should load and display collections in dropdown', async () => {
    renderPopup();

    await waitFor(() => {
      const select = screen.getByLabelText(/collection/i) as HTMLSelectElement;
      expect(select).toBeInTheDocument();
      expect(screen.getByText('Uncategorized')).toBeInTheDocument();
    });
  });

  it('should validate required fields before saving', async () => {
    renderPopup();

    await waitFor(() => {
      expect(screen.getByText('Example Website')).toBeInTheDocument();
    });

    // Clear the title field
    const titleInput = screen.getByLabelText(/title/i);
    await userEvent.clear(titleInput);

    // Try to save
    const saveButton = screen.getByRole('button', { name: /save bookmark/i });
    await userEvent.click(saveButton);

    // Should show validation error
    await waitFor(() => {
      expect(screen.getByText(/title is required/i)).toBeInTheDocument();
    });

    // Should not have called storage.set
    expect(mockChrome.storage.sync.set).not.toHaveBeenCalled();
  });

  it('should save bookmark with all fields to storage', async () => {
    renderPopup();

    await waitFor(() => {
      expect(screen.getByText('Example Website')).toBeInTheDocument();
    });

    // Fill in custom title
    const titleInput = screen.getByLabelText(/title/i);
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, 'My Custom Title');

    // Fill in notes
    const notesInput = screen.getByLabelText(/notes/i);
    await userEvent.type(notesInput, 'These are my notes');

    // Select collection (should already be selected by default)
    const collectionSelect = screen.getByLabelText(/collection/i);
    expect(collectionSelect).toBeInTheDocument();

    // Save bookmark
    const saveButton = screen.getByRole('button', { name: /save bookmark/i });
    await userEvent.click(saveButton);

    // Wait for save to complete
    await waitFor(() => {
      expect(mockChrome.storage.sync.set).toHaveBeenCalled();
    });

    // Verify the bookmark was saved with correct data
    const setCall = mockChrome.storage.sync.set.mock.calls.find(
      call => call[0].bookmarks
    );
    
    expect(setCall).toBeDefined();
    const savedBookmarks = setCall[0].bookmarks as Bookmark[];
    expect(savedBookmarks).toHaveLength(1);
    
    const savedBookmark = savedBookmarks[0];
    expect(savedBookmark.url).toBe('https://example.com');
    expect(savedBookmark.title).toBe('My Custom Title');
    expect(savedBookmark.notes).toBe('These are my notes');
    expect(savedBookmark.collectionId).toBe('default-collection');
    expect(savedBookmark.favicon).toBe('https://example.com/favicon.ico');
    expect(savedBookmark.visitCount).toBe(0);
    expect(savedBookmark.id).toBeDefined();
    expect(savedBookmark.createdAt).toBeDefined();
  });

  it('should detect duplicate URLs and show warning', async () => {
    // Mock storage to return existing bookmark with same URL
    const existingBookmark: Bookmark = {
      id: 'existing-id',
      url: 'https://example.com',
      title: 'Existing Bookmark',
      favicon: 'https://example.com/favicon.ico',
      collectionId: 'default-collection',
      visitCount: 5,
      createdAt: Date.now() - 10000,
      updatedAt: Date.now() - 10000,
      order: 1,
    };

    mockChrome.storage.sync.get.mockImplementation((keys) => {
      if (keys === 'collections' || (Array.isArray(keys) && keys.includes('collections'))) {
        return Promise.resolve({ collections: [mockCollection] });
      }
      if (keys === 'bookmarks' || (Array.isArray(keys) && keys.includes('bookmarks'))) {
        return Promise.resolve({ bookmarks: [existingBookmark] });
      }
      return Promise.resolve({});
    });

    renderPopup();

    // Wait for duplicate detection
    await waitFor(() => {
      expect(screen.getByText(/this url is already bookmarked/i)).toBeInTheDocument();
      expect(screen.getByText(/existing bookmark/i)).toBeInTheDocument();
    });
  });

  it('should allow saving duplicate after user confirmation', async () => {
    // Mock storage to return existing bookmark with same URL
    const existingBookmark: Bookmark = {
      id: 'existing-id',
      url: 'https://example.com',
      title: 'Existing Bookmark',
      favicon: 'https://example.com/favicon.ico',
      collectionId: 'default-collection',
      visitCount: 5,
      createdAt: Date.now() - 10000,
      updatedAt: Date.now() - 10000,
      order: 1,
    };

    mockChrome.storage.sync.get.mockImplementation((keys) => {
      if (keys === 'collections' || (Array.isArray(keys) && keys.includes('collections'))) {
        return Promise.resolve({ collections: [mockCollection] });
      }
      if (keys === 'bookmarks' || (Array.isArray(keys) && keys.includes('bookmarks'))) {
        return Promise.resolve({ bookmarks: [existingBookmark] });
      }
      return Promise.resolve({});
    });

    renderPopup();

    // Wait for duplicate warning
    await waitFor(() => {
      expect(screen.getByText(/this url is already bookmarked/i)).toBeInTheDocument();
    });

    // Click "Save anyway"
    const saveAnywayButton = screen.getByText(/save anyway/i);
    await userEvent.click(saveAnywayButton);

    // Now click the main save button
    const saveButton = screen.getByRole('button', { name: /save bookmark/i });
    await userEvent.click(saveButton);

    // Should save despite duplicate
    await waitFor(() => {
      expect(mockChrome.storage.sync.set).toHaveBeenCalled();
    });
  });

  it('should show success confirmation after saving', async () => {
    // Mock window.close
    const mockClose = vi.fn();
    window.close = mockClose;

    renderPopup();

    await waitFor(() => {
      expect(screen.getByText('Example Website')).toBeInTheDocument();
    });

    // Save bookmark
    const saveButton = screen.getByRole('button', { name: /save bookmark/i });
    await userEvent.click(saveButton);

    // Should show success message (check for the success screen paragraph)
    await waitFor(() => {
      const successText = screen.getAllByText(/bookmark saved successfully/i);
      // Should have at least one (either from toast or success screen)
      expect(successText.length).toBeGreaterThan(0);
    }, { timeout: 3000 });
  });

  it('should sanitize user inputs before saving', async () => {
    renderPopup();

    await waitFor(() => {
      expect(screen.getByText('Example Website')).toBeInTheDocument();
    });

    // Try to inject script in title
    const titleInput = screen.getByLabelText(/title/i);
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, '<script>alert("xss")</script>Malicious Title');

    // Try to inject script in notes
    const notesInput = screen.getByLabelText(/notes/i);
    await userEvent.type(notesInput, '<img src=x onerror="alert(1)">');

    // Save bookmark
    const saveButton = screen.getByRole('button', { name: /save bookmark/i });
    await userEvent.click(saveButton);

    await waitFor(() => {
      expect(mockChrome.storage.sync.set).toHaveBeenCalled();
    });

    // Verify inputs were sanitized
    const setCall = mockChrome.storage.sync.set.mock.calls.find(
      call => call[0].bookmarks
    );
    
    const savedBookmark = setCall[0].bookmarks[0] as Bookmark;
    
    // Script tags should be escaped (HTML entities)
    expect(savedBookmark.title).toContain('&lt;script&gt;');
    expect(savedBookmark.title).not.toContain('<script>');
    // Event handlers should be escaped
    expect(savedBookmark.notes).toContain('&lt;img');
    expect(savedBookmark.notes).not.toContain('<img');
  });

  it('should validate URL format', async () => {
    // Mock invalid URL
    mockChrome.tabs.query.mockResolvedValue([{
      url: 'invalid-url',
      title: 'Invalid',
      favIconUrl: '',
    }]);

    renderPopup();

    await waitFor(() => {
      const saveButton = screen.getByRole('button', { name: /save bookmark/i });
      expect(saveButton).toBeInTheDocument();
    });

    const saveButton = screen.getByRole('button', { name: /save bookmark/i });
    await userEvent.click(saveButton);

    // Should show validation error
    await waitFor(() => {
      expect(screen.getByText(/invalid url format/i)).toBeInTheDocument();
    });
  });
});
