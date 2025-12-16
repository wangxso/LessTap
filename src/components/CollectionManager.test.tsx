import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CollectionManager from './CollectionManager';
import { CollectionProvider } from '../contexts/CollectionContext';
import { BookmarkProvider } from '../contexts/BookmarkContext';
// Types imported for test setup

// Mock chrome.storage API
const mockStorage = new Map<string, any>();

(globalThis as any).chrome = {
  storage: {
    sync: {
      get: async (key: string) => {
        return { [key]: mockStorage.get(key) };
      },
      set: async (items: Record<string, any>) => {
        for (const [key, value] of Object.entries(items)) {
          mockStorage.set(key, value);
        }
      },
    },
    local: {
      get: async (key: string) => {
        return { [key]: mockStorage.get(key) };
      },
      set: async (items: Record<string, any>) => {
        for (const [key, value] of Object.entries(items)) {
          mockStorage.set(key, value);
        }
      },
    },
  },
} as any;

describe('CollectionManager Component', () => {
  beforeEach(() => {
    mockStorage.clear();
    // Initialize with default collection
    mockStorage.set('collections', [
      {
        id: 'default',
        name: 'Uncategorized',
        order: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ]);
    mockStorage.set('bookmarks', []);
  });

  const renderWithProviders = (component: React.ReactElement) => {
    return render(
      <BookmarkProvider>
        <CollectionProvider>{component}</CollectionProvider>
      </BookmarkProvider>
    );
  };

  it('should render the collection manager', async () => {
    renderWithProviders(<CollectionManager />);

    await waitFor(() => {
      expect(screen.getByText('Manage Collections')).toBeInTheDocument();
    });
  });

  it('should display create collection form', async () => {
    renderWithProviders(<CollectionManager />);

    await waitFor(() => {
      expect(screen.getByLabelText('Create New Collection')).toBeInTheDocument();
      expect(screen.getByTestId('new-collection-input')).toBeInTheDocument();
      expect(screen.getByTestId('create-collection-button')).toBeInTheDocument();
    });
  });

  it('should display existing collections', async () => {
    // Add a test collection
    mockStorage.set('collections', [
      {
        id: 'default',
        name: 'Uncategorized',
        order: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'test-1',
        name: 'Test Collection',
        order: 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ]);

    renderWithProviders(<CollectionManager />);

    await waitFor(() => {
      expect(screen.getByText('Uncategorized')).toBeInTheDocument();
      expect(screen.getByText('Test Collection')).toBeInTheDocument();
    });
  });

  it('should create a new collection', async () => {
    renderWithProviders(<CollectionManager />);

    await waitFor(() => {
      expect(screen.getByTestId('new-collection-input')).toBeInTheDocument();
    });

    const input = screen.getByTestId('new-collection-input');
    const createButton = screen.getByTestId('create-collection-button');

    fireEvent.change(input, { target: { value: 'New Collection' } });
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('New Collection')).toBeInTheDocument();
    });
  });

  it('should show error for empty collection name', async () => {
    renderWithProviders(<CollectionManager />);

    await waitFor(() => {
      expect(screen.getByTestId('create-collection-button')).toBeInTheDocument();
    });

    const createButton = screen.getByTestId('create-collection-button');

    // Button should be disabled when input is empty
    expect(createButton).toBeDisabled();
  });

  it('should allow renaming a collection', async () => {
    mockStorage.set('collections', [
      {
        id: 'default',
        name: 'Uncategorized',
        order: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'test-1',
        name: 'Old Name',
        order: 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ]);

    renderWithProviders(<CollectionManager />);

    await waitFor(() => {
      expect(screen.getByText('Old Name')).toBeInTheDocument();
    });

    // Find the rename button for the test collection
    const collectionItems = screen.getAllByTestId('collection-item');
    const testCollectionItem = collectionItems.find(item =>
      item.textContent?.includes('Old Name')
    );

    expect(testCollectionItem).toBeDefined();

    const renameButton = testCollectionItem!.querySelector('[data-testid="rename-button"]');
    expect(renameButton).toBeInTheDocument();

    fireEvent.click(renameButton!);

    await waitFor(() => {
      expect(screen.getByTestId('edit-collection-input')).toBeInTheDocument();
    });

    const editInput = screen.getByTestId('edit-collection-input');
    fireEvent.change(editInput, { target: { value: 'New Name' } });

    const saveButton = screen.getByTestId('save-edit-button');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText('New Name')).toBeInTheDocument();
      expect(screen.queryByText('Old Name')).not.toBeInTheDocument();
    });
  });

  it('should show delete confirmation dialog', async () => {
    mockStorage.set('collections', [
      {
        id: 'default',
        name: 'Uncategorized',
        order: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'test-1',
        name: 'Test Collection',
        order: 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ]);

    renderWithProviders(<CollectionManager />);

    await waitFor(() => {
      expect(screen.getByText('Test Collection')).toBeInTheDocument();
    });

    const collectionItems = screen.getAllByTestId('collection-item');
    const testCollectionItem = collectionItems.find(item =>
      item.textContent?.includes('Test Collection')
    );

    const deleteButton = testCollectionItem!.querySelector('[data-testid="delete-button"]');
    fireEvent.click(deleteButton!);

    await waitFor(() => {
      expect(screen.getByText(/Are you sure you want to delete/)).toBeInTheDocument();
      expect(screen.getByTestId('confirm-delete-button')).toBeInTheDocument();
      expect(screen.getByTestId('cancel-delete-button')).toBeInTheDocument();
    });
  });

  it('should prevent deletion of default collection', async () => {
    renderWithProviders(<CollectionManager />);

    await waitFor(() => {
      expect(screen.getByText('Uncategorized')).toBeInTheDocument();
    });

    const collectionItems = screen.getAllByTestId('collection-item');
    const defaultCollectionItem = collectionItems.find(item =>
      item.textContent?.includes('Uncategorized')
    );

    const deleteButton = defaultCollectionItem!.querySelector('[data-testid="delete-button"]');
    
    // Delete button should be disabled for default collection
    expect(deleteButton).toBeDisabled();
  });

  it('should display bookmark count for each collection', async () => {
    mockStorage.set('collections', [
      {
        id: 'default',
        name: 'Uncategorized',
        order: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'test-1',
        name: 'Test Collection',
        order: 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ]);

    mockStorage.set('bookmarks', [
      {
        id: 'bookmark-1',
        url: 'https://example.com',
        title: 'Example',
        favicon: 'https://example.com/favicon.ico',
        collectionId: 'test-1',
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        order: 0,
      },
      {
        id: 'bookmark-2',
        url: 'https://test.com',
        title: 'Test',
        favicon: 'https://test.com/favicon.ico',
        collectionId: 'test-1',
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        order: 1,
      },
    ]);

    renderWithProviders(<CollectionManager />);

    await waitFor(() => {
      expect(screen.getByText('Test Collection')).toBeInTheDocument();
    });

    // Should show "2 bookmarks" for Test Collection
    expect(screen.getByText('2 bookmarks')).toBeInTheDocument();
  });
});
