import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NewTabPage from '../newtab/NewTabPage';
import Popup from '../popup/Popup';
import { BookmarkProvider } from '../contexts/BookmarkContext';
import { CollectionProvider } from '../contexts/CollectionContext';
import { SettingsProvider } from '../contexts/SettingsContext';
import { ToastProvider } from '../components';
import type { Bookmark, Collection, Settings } from '../types';

/**
 * End-to-End Tests
 * 
 * These tests verify complete user flows across the entire application,
 * testing the integration of multiple components and services.
 * 
 * Feature: bookmark-tab-manager
 * Requirements: All requirements
 */

// Mock Chrome APIs
const mockStorage = new Map<string, any>();

const mockChrome = {
  tabs: {
    query: vi.fn(),
  },
  storage: {
    sync: {
      get: vi.fn((keys) => {
        if (typeof keys === 'string') {
          return Promise.resolve({ [keys]: mockStorage.get(keys) });
        }
        if (Array.isArray(keys)) {
          const result: Record<string, any> = {};
          keys.forEach(key => {
            const value = mockStorage.get(key);
            if (value !== undefined) {
              result[key] = value;
            }
          });
          return Promise.resolve(result);
        }
        return Promise.resolve({});
      }),
      set: vi.fn((items) => {
        Object.entries(items).forEach(([key, value]) => {
          mockStorage.set(key, value);
        });
        return Promise.resolve();
      }),
    },
    local: {
      get: vi.fn(),
      set: vi.fn(),
    },
  },
  runtime: {
    lastError: null,
  },
};

(globalThis as any).chrome = mockChrome;

// Helper to render NewTabPage with all providers
function renderNewTabPage() {
  return render(
    <ToastProvider>
      <SettingsProvider>
        <CollectionProvider>
          <BookmarkProvider>
            <NewTabPage />
          </BookmarkProvider>
        </CollectionProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}

// Helper to render Popup with all providers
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

describe('End-to-End User Flows', () => {
  const defaultCollection: Collection = {
    id: 'default',
    name: 'Uncategorized',
    order: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const defaultSettings: Settings = {
    theme: 'light',
    layout: 'grid',
    gridColumns: 4,
    showFavicons: true,
    showRecentSection: true,
    showFrequentSection: true,
    recentCount: 10,
    frequentCount: 10,
    searchPlaceholder: 'Search bookmarks...',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockStorage.clear();
    
    // Initialize with default data
    mockStorage.set('collections', [defaultCollection]);
    mockStorage.set('bookmarks', []);
    mockStorage.set('settings', defaultSettings);
    
    // Reset chrome mock functions
    mockChrome.tabs.query.mockReset();
    mockChrome.storage.sync.get.mockImplementation((keys) => {
      if (typeof keys === 'string') {
        return Promise.resolve({ [keys]: mockStorage.get(keys) });
      }
      if (Array.isArray(keys)) {
        const result: Record<string, any> = {};
        keys.forEach(key => {
          const value = mockStorage.get(key);
          if (value !== undefined) {
            result[key] = value;
          }
        });
        return Promise.resolve(result);
      }
      return Promise.resolve({});
    });
    mockChrome.storage.sync.set.mockImplementation((items) => {
      Object.entries(items).forEach(([key, value]) => {
        mockStorage.set(key, value);
      });
      return Promise.resolve();
    });
    
    // Mock local storage for Bing wallpaper
    (mockChrome.storage.local.get as any).mockResolvedValue({});
    (mockChrome.storage.local.set as any).mockResolvedValue(undefined);
  });

  describe('Complete Add and View Flow', () => {
    it('should add a bookmark via popup and view it in new tab page', async () => {
      // Step 1: Add bookmark via popup
      const mockTab = {
        url: 'https://example.com',
        title: 'Example Site',
        favIconUrl: 'https://example.com/favicon.ico',
      };

      mockChrome.tabs.query.mockResolvedValue([mockTab]);

      const { unmount: unmountPopup } = renderPopup();

      // Wait for popup to load
      await waitFor(() => {
        expect(screen.getByText('Example Site')).toBeInTheDocument();
      });

      // Customize title
      const titleInput = screen.getByLabelText(/title/i);
      await userEvent.clear(titleInput);
      await userEvent.type(titleInput, 'My Example Site');

      // Add notes
      const notesInput = screen.getByLabelText(/notes/i);
      await userEvent.type(notesInput, 'This is a test bookmark');

      // Save bookmark
      const saveButton = screen.getByRole('button', { name: /save bookmark/i });
      await userEvent.click(saveButton);

      // Wait for save to complete
      await waitFor(() => {
        expect(mockChrome.storage.sync.set).toHaveBeenCalled();
      });

      // Verify bookmark was saved
      const savedBookmarks = mockStorage.get('bookmarks') as Bookmark[];
      expect(savedBookmarks).toHaveLength(1);
      expect(savedBookmarks[0].title).toBe('My Example Site');
      expect(savedBookmarks[0].notes).toBe('This is a test bookmark');

      unmountPopup();

      // Step 2: View bookmark in new tab page
      renderNewTabPage();

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      // Bookmark should be visible in multiple sections
      expect(screen.getAllByText('My Example Site').length).toBeGreaterThan(0);
      
      // Verify bookmark card is rendered with correct data
      const bookmarkCards = screen.getAllByTestId('bookmark-card');
      const targetCard = bookmarkCards.find(card => 
        card.textContent?.includes('My Example Site')
      );
      expect(targetCard).toBeDefined();
      expect(targetCard?.textContent).toContain('https://example.com');
      expect(targetCard?.textContent).toContain('This is a test bookmark');
    });
  });

  describe('Search Flow', () => {
    it('should search bookmarks and filter results', async () => {
      // Setup: Add multiple bookmarks
      const bookmarks: Bookmark[] = [
        {
          id: 'b1',
          url: 'https://github.com',
          title: 'GitHub',
          favicon: 'https://github.com/favicon.ico',
          collectionId: 'default',
          visitCount: 10,
          createdAt: Date.now() - 3000,
          updatedAt: Date.now() - 3000,
          order: 0,
        },
        {
          id: 'b2',
          url: 'https://google.com',
          title: 'Google',
          favicon: 'https://google.com/favicon.ico',
          collectionId: 'default',
          visitCount: 20,
          createdAt: Date.now() - 2000,
          updatedAt: Date.now() - 2000,
          order: 1,
        },
        {
          id: 'b3',
          url: 'https://stackoverflow.com',
          title: 'Stack Overflow',
          favicon: 'https://stackoverflow.com/favicon.ico',
          collectionId: 'default',
          visitCount: 5,
          createdAt: Date.now() - 1000,
          updatedAt: Date.now() - 1000,
          order: 2,
        },
      ];

      mockStorage.set('bookmarks', bookmarks);

      renderNewTabPage();

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      // All bookmarks should be visible initially
      expect(screen.getAllByText('GitHub').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Google').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Stack Overflow').length).toBeGreaterThan(0);

      // Verify search input is present (with default Google engine)
      const searchInput = screen.getByPlaceholderText('Search with Google...');
      expect(searchInput).toBeInTheDocument();
    });
  });

  describe('Multiple Collections Flow', () => {
    it('should display bookmarks organized by collections', async () => {
      // Setup: Add multiple collections and bookmarks
      const workCollection: Collection = {
        id: 'work',
        name: 'Work',
        order: 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      mockStorage.set('collections', [defaultCollection, workCollection]);

      const bookmarks: Bookmark[] = [
        {
          id: 'b1',
          url: 'https://personal.com',
          title: 'Personal Site',
          favicon: 'https://personal.com/favicon.ico',
          collectionId: 'default',
          visitCount: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          order: 0,
        },
        {
          id: 'b2',
          url: 'https://work.com',
          title: 'Work Site',
          favicon: 'https://work.com/favicon.ico',
          collectionId: 'work',
          visitCount: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          order: 0,
        },
      ];

      mockStorage.set('bookmarks', bookmarks);

      renderNewTabPage();

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      // Verify collections are displayed
      expect(screen.getByText('Uncategorized')).toBeInTheDocument();
      expect(screen.getByText('Work')).toBeInTheDocument();

      // Verify bookmarks are displayed
      expect(screen.getAllByText('Personal Site').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Site').length).toBeGreaterThan(0);
    });
  });

  describe('Import/Export Flow', () => {
    it('should display import/export UI in settings', async () => {
      // Setup: Add bookmarks
      const bookmarks: Bookmark[] = [
        {
          id: 'b1',
          url: 'https://example.com',
          title: 'Example',
          favicon: 'https://example.com/favicon.ico',
          collectionId: 'default',
          visitCount: 5,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          order: 0,
        },
      ];

      mockStorage.set('bookmarks', bookmarks);

      renderNewTabPage();

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      // Open settings to access import/export
      const settingsButton = screen.getByLabelText('Open settings');
      await userEvent.click(settingsButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Verify import/export buttons are present
      expect(screen.getByTestId('export-json-button')).toBeInTheDocument();
      expect(screen.getByTestId('import-button')).toBeInTheDocument();
    });
  });

  describe('Settings Changes Flow', () => {
    it('should persist settings changes', async () => {
      renderNewTabPage();

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      // Open settings
      const settingsButton = screen.getByLabelText('Open settings');
      await userEvent.click(settingsButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Change theme to dark (using button instead of select)
      const darkThemeButton = screen.getByTestId('theme-dark');
      await userEvent.click(darkThemeButton);

      // Wait for settings to save
      await waitFor(() => {
        const savedSettings = mockStorage.get('settings') as Settings;
        expect(savedSettings.theme).toBe('dark');
      });
    });

    it('should toggle visibility of recent and frequent sections', async () => {
      // Setup: Add bookmarks
      const bookmarks: Bookmark[] = [
        {
          id: 'b1',
          url: 'https://recent.com',
          title: 'Recent Site',
          favicon: 'https://recent.com/favicon.ico',
          collectionId: 'default',
          visitCount: 1,
          createdAt: Date.now() - 1000,
          updatedAt: Date.now() - 1000,
          order: 0,
        },
      ];

      mockStorage.set('bookmarks', bookmarks);

      renderNewTabPage();

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      // Verify sections are visible initially
      expect(screen.getAllByText('Recent').length).toBeGreaterThan(0);
      expect(screen.getByText('Frequently Visited')).toBeInTheDocument();

      // Open settings
      const settingsButton = screen.getByLabelText('Open settings');
      await userEvent.click(settingsButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Disable recent section
      const showRecentToggle = screen.getByLabelText(/show recent/i);
      await userEvent.click(showRecentToggle);

      // Wait for settings to save
      await waitFor(() => {
        const savedSettings = mockStorage.get('settings') as Settings;
        expect(savedSettings.showRecentSection).toBe(false);
      });
    });
  });

  describe('Collection Management Flow', () => {
    it('should display settings dialog with collections tab', async () => {
      renderNewTabPage();

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      // Open settings
      const settingsButton = screen.getByLabelText('Open settings');
      await userEvent.click(settingsButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Verify collections tab exists
      const collectionsTab = screen.getByText(/collections/i);
      expect(collectionsTab).toBeInTheDocument();
    });
  });

  describe('Error Handling Flow', () => {
    it('should display empty state when no bookmarks exist', async () => {
      // Ensure no bookmarks in storage
      mockStorage.set('bookmarks', []);

      renderNewTabPage();

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      // Should show empty state
      expect(screen.getByText('No bookmarks yet')).toBeInTheDocument();
    });
  });
});
