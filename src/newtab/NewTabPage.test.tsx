import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import NewTabPage from './NewTabPage';
import { BookmarkProvider } from '../contexts/BookmarkContext';
import { CollectionProvider } from '../contexts/CollectionContext';
import { SettingsProvider } from '../contexts/SettingsContext';
import { ToastProvider } from '../components';
import type { Bookmark, Collection, Settings } from '../types';

// Mock Chrome APIs
const mockChrome = {
  storage: {
    sync: {
      get: vi.fn(),
      set: vi.fn(),
    },
    local: {
      get: vi.fn(),
      set: vi.fn(),
    },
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

describe('NewTabPage Integration Tests', () => {
  const mockCollection1: Collection = {
    id: 'collection-1',
    name: 'Work',
    order: 0,
    createdAt: Date.now() - 20000,
    updatedAt: Date.now() - 20000,
  };

  const mockCollection2: Collection = {
    id: 'collection-2',
    name: 'Personal',
    order: 1,
    createdAt: Date.now() - 10000,
    updatedAt: Date.now() - 10000,
  };

  const mockBookmark1: Bookmark = {
    id: 'bookmark-1',
    url: 'https://work.example.com',
    title: 'Work Site',
    favicon: 'https://work.example.com/favicon.ico',
    collectionId: 'collection-1',
    visitCount: 10,
    createdAt: Date.now() - 5000,
    updatedAt: Date.now() - 5000,
    order: 0,
  };

  const mockBookmark2: Bookmark = {
    id: 'bookmark-2',
    url: 'https://personal.example.com',
    title: 'Personal Site',
    favicon: 'https://personal.example.com/favicon.ico',
    collectionId: 'collection-2',
    visitCount: 5,
    createdAt: Date.now() - 3000,
    updatedAt: Date.now() - 3000,
    order: 0,
  };

  const mockBookmark3: Bookmark = {
    id: 'bookmark-3',
    url: 'https://recent.example.com',
    title: 'Recent Site',
    favicon: 'https://recent.example.com/favicon.ico',
    collectionId: 'collection-1',
    visitCount: 2,
    createdAt: Date.now() - 1000,
    updatedAt: Date.now() - 1000,
    order: 1,
  };

  const mockSettings: Settings = {
    theme: 'light',
    layout: 'grid',
    gridColumns: 4,
    showFavicons: true,
    showRecentSection: true,
    showFrequentSection: true,
    recentCount: 5,
    frequentCount: 5,
    searchPlaceholder: 'Search bookmarks...',
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock storage to return test data
    mockChrome.storage.sync.get.mockImplementation((keys) => {
      if (keys === 'collections' || (Array.isArray(keys) && keys.includes('collections'))) {
        return Promise.resolve({ collections: [mockCollection1, mockCollection2] });
      }
      if (keys === 'bookmarks' || (Array.isArray(keys) && keys.includes('bookmarks'))) {
        return Promise.resolve({ bookmarks: [mockBookmark1, mockBookmark2, mockBookmark3] });
      }
      if (keys === 'settings' || (Array.isArray(keys) && keys.includes('settings'))) {
        return Promise.resolve({ settings: mockSettings });
      }
      return Promise.resolve({});
    });

    mockChrome.storage.sync.set.mockResolvedValue(undefined);

    // Mock local storage for Bing wallpaper
    mockChrome.storage.local.get.mockResolvedValue({});
    mockChrome.storage.local.set.mockResolvedValue(undefined);
  });

  it('should retrieve and render all data on load', async () => {
    renderNewTabPage();

    // Wait for data to load
    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Verify bookmarks are displayed (may appear multiple times in Recent/Frequent/Collections)
    expect(screen.getAllByText('Work Site').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Personal Site').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Recent Site').length).toBeGreaterThan(0);

    // Verify collections are displayed
    expect(screen.getByText('Work')).toBeInTheDocument();
    expect(screen.getByText('Personal')).toBeInTheDocument();
  });

  it('should display bookmarks grouped by collection', async () => {
    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Get all collection headers
    const workHeader = screen.getByText('Work');
    const personalHeader = screen.getByText('Personal');

    // Verify they exist
    expect(workHeader).toBeInTheDocument();
    expect(personalHeader).toBeInTheDocument();

    // Verify bookmarks are displayed (may appear in multiple sections)
    expect(screen.getAllByText('Work Site').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Personal Site').length).toBeGreaterThan(0);
  });

  it('should display recent bookmarks section when enabled', async () => {
    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Should show Recent section header
    const recentHeaders = screen.getAllByText('Recent');
    expect(recentHeaders.length).toBeGreaterThan(0);

    // Most recent bookmark should be displayed (may appear in multiple sections)
    expect(screen.getAllByText('Recent Site').length).toBeGreaterThan(0);
  });

  it('should display frequently visited section when enabled', async () => {
    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Should show Frequently Visited section header
    expect(screen.getByText('Frequently Visited')).toBeInTheDocument();

    // Most visited bookmark should be displayed (may appear in multiple sections)
    expect(screen.getAllByText('Work Site').length).toBeGreaterThan(0);
  });

  it('should hide recent section when disabled in settings', async () => {
    // Mock settings with recent section disabled
    const settingsWithoutRecent: Settings = {
      ...mockSettings,
      showRecentSection: false,
    };

    mockChrome.storage.sync.get.mockImplementation((keys) => {
      if (keys === 'collections' || (Array.isArray(keys) && keys.includes('collections'))) {
        return Promise.resolve({ collections: [mockCollection1, mockCollection2] });
      }
      if (keys === 'bookmarks' || (Array.isArray(keys) && keys.includes('bookmarks'))) {
        return Promise.resolve({ bookmarks: [mockBookmark1, mockBookmark2, mockBookmark3] });
      }
      if (keys === 'settings' || (Array.isArray(keys) && keys.includes('settings'))) {
        return Promise.resolve({ settings: settingsWithoutRecent });
      }
      return Promise.resolve({});
    });

    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Recent section should not be displayed
    const recentHeaders = screen.queryAllByText('Recent');
    // Should only appear in collection names, not as a section header
    expect(recentHeaders.length).toBe(0);
  });

  it('should hide frequent section when disabled in settings', async () => {
    // Mock settings with frequent section disabled
    const settingsWithoutFrequent: Settings = {
      ...mockSettings,
      showFrequentSection: false,
    };

    mockChrome.storage.sync.get.mockImplementation((keys) => {
      if (keys === 'collections' || (Array.isArray(keys) && keys.includes('collections'))) {
        return Promise.resolve({ collections: [mockCollection1, mockCollection2] });
      }
      if (keys === 'bookmarks' || (Array.isArray(keys) && keys.includes('bookmarks'))) {
        return Promise.resolve({ bookmarks: [mockBookmark1, mockBookmark2, mockBookmark3] });
      }
      if (keys === 'settings' || (Array.isArray(keys) && keys.includes('settings'))) {
        return Promise.resolve({ settings: settingsWithoutFrequent });
      }
      return Promise.resolve({});
    });

    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Frequent section should not be displayed
    expect(screen.queryByText('Frequently Visited')).not.toBeInTheDocument();
  });

  it('should render search component', async () => {
    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Search input should be present (with default Google engine)
    const searchInput = screen.getByPlaceholderText('Search with Google...');
    expect(searchInput).toBeInTheDocument();
    
    // Search engine button should be present
    const engineButton = screen.getByTestId('search-engine-button');
    expect(engineButton).toBeInTheDocument();
  });

  it('should render settings button', async () => {
    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Settings button should be present
    const settingsButton = screen.getByLabelText('Open settings');
    expect(settingsButton).toBeInTheDocument();
  });

  it('should load within reasonable time', async () => {
    const startTime = Date.now();
    
    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    }, { timeout: 500 });

    const loadTime = Date.now() - startTime;
    
    // Should load within 500ms as per requirement 3.2
    expect(loadTime).toBeLessThan(500);
  });

  it('should show empty state when no bookmarks exist', async () => {
    // Mock empty bookmarks
    mockChrome.storage.sync.get.mockImplementation((keys) => {
      if (keys === 'collections' || (Array.isArray(keys) && keys.includes('collections'))) {
        return Promise.resolve({ collections: [mockCollection1] });
      }
      if (keys === 'bookmarks' || (Array.isArray(keys) && keys.includes('bookmarks'))) {
        return Promise.resolve({ bookmarks: [] });
      }
      if (keys === 'settings' || (Array.isArray(keys) && keys.includes('settings'))) {
        return Promise.resolve({ settings: mockSettings });
      }
      return Promise.resolve({});
    });

    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Should show empty state message
    expect(screen.getByText('No bookmarks yet')).toBeInTheDocument();
  });

  it('should sort collections by order property', async () => {
    renderNewTabPage();

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    // Get all collection headers
    const headers = screen.getAllByRole('heading', { level: 2 });
    
    // Filter to just collection names (excluding "Recent", "Frequently Visited", "Bookmarks")
    const collectionHeaders = headers
      .map(h => h.textContent)
      .filter(text => text === 'Work' || text === 'Personal');

    // Work (order: 0) should come before Personal (order: 1)
    const workIndex = collectionHeaders.indexOf('Work');
    const personalIndex = collectionHeaders.indexOf('Personal');
    
    expect(workIndex).toBeLessThan(personalIndex);
  });
});
