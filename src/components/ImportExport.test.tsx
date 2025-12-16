import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ImportExport from './ImportExport';
import { ToastProvider } from './ToastContainer';
import type { Bookmark, Collection } from '../types';

describe('ImportExport Component', () => {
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

  const mockCollections: Collection[] = [
    {
      id: 'col-1',
      name: 'Test Collection',
      order: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ];

  const mockOnImportComplete = vi.fn();

  it('should render export and import buttons', () => {
    render(
      <ToastProvider>
        <ImportExport
          bookmarks={mockBookmarks}
          collections={mockCollections}
          onImportComplete={mockOnImportComplete}
        />
      </ToastProvider>
    );

    expect(screen.getByTestId('export-json-button')).toBeInTheDocument();
    expect(screen.getByTestId('export-html-button')).toBeInTheDocument();
    expect(screen.getByTestId('import-button')).toBeInTheDocument();
  });

  it('should disable export buttons when no bookmarks', () => {
    render(
      <ToastProvider>
        <ImportExport
          bookmarks={[]}
          collections={mockCollections}
          onImportComplete={mockOnImportComplete}
        />
      </ToastProvider>
    );

    expect(screen.getByTestId('export-json-button')).toBeDisabled();
    expect(screen.getByTestId('export-html-button')).toBeDisabled();
  });

  it('should trigger file input when import button is clicked', () => {
    render(
      <ToastProvider>
        <ImportExport
          bookmarks={mockBookmarks}
          collections={mockCollections}
          onImportComplete={mockOnImportComplete}
        />
      </ToastProvider>
    );

    const fileInput = screen.getByTestId('file-input') as HTMLInputElement;
    const clickSpy = vi.spyOn(fileInput, 'click');

    fireEvent.click(screen.getByTestId('import-button'));

    expect(clickSpy).toHaveBeenCalled();
  });

  it('should show success notification after successful import', async () => {
    const fileContent = JSON.stringify({
      version: '1.0.0',
      exportDate: Date.now(),
      bookmarks: [{
        id: 'new-bookmark',
        url: 'https://new.com',
        title: 'New Bookmark',
        favicon: 'https://new.com/favicon.ico',
        collectionId: 'col-1',
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        order: 1,
      }],
      collections: [],
    });

    const mockFile = new File([fileContent], 'test.json', { type: 'application/json' });
    
    // Mock the text() method
    mockFile.text = vi.fn().mockResolvedValue(fileContent);

    mockOnImportComplete.mockResolvedValue(undefined);

    render(
      <ToastProvider>
        <ImportExport
          bookmarks={mockBookmarks}
          collections={mockCollections}
          onImportComplete={mockOnImportComplete}
        />
      </ToastProvider>
    );

    const fileInput = screen.getByTestId('file-input') as HTMLInputElement;

    // Simulate file selection
    Object.defineProperty(fileInput, 'files', {
      value: [mockFile],
      writable: false,
    });

    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(screen.getByTestId('toast-container')).toBeInTheDocument();
    });

    expect(screen.getByTestId('toast-container')).toHaveTextContent('Successfully imported');
  });

  it('should show error notification on invalid JSON', async () => {
    const mockFile = new File(['invalid json'], 'test.json', { type: 'application/json' });
    
    // Mock the text() method
    mockFile.text = vi.fn().mockResolvedValue('invalid json');

    render(
      <ToastProvider>
        <ImportExport
          bookmarks={mockBookmarks}
          collections={mockCollections}
          onImportComplete={mockOnImportComplete}
        />
      </ToastProvider>
    );

    const fileInput = screen.getByTestId('file-input') as HTMLInputElement;

    Object.defineProperty(fileInput, 'files', {
      value: [mockFile],
      writable: false,
    });

    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(screen.getByTestId('toast-container')).toBeInTheDocument();
    });

    expect(screen.getByTestId('toast-container')).toHaveTextContent('Invalid JSON format');
  });
});
