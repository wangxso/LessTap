import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import type { Bookmark } from '../types';
import { useStorage } from '../hooks/useStorage';

interface BookmarkContextValue {
  bookmarks: Bookmark[];
  loading: boolean;
  error: string | null;
  refreshBookmarks: () => Promise<void>;
  addBookmark: (bookmark: Bookmark) => Promise<void>;
  updateBookmark: (id: string, updates: Partial<Bookmark>) => Promise<void>;
  deleteBookmark: (id: string) => Promise<void>;
}

const BookmarkContext = createContext<BookmarkContextValue | undefined>(undefined);

interface BookmarkProviderProps {
  children: ReactNode;
}

export function BookmarkProvider({ children }: BookmarkProviderProps) {
  const storage = useStorage();
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshBookmarks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await storage.getAllBookmarks();
      setBookmarks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookmarks');
      console.error('Error loading bookmarks:', err);
    } finally {
      setLoading(false);
    }
  }, [storage]);

  const addBookmark = useCallback(async (bookmark: Bookmark) => {
    try {
      setError(null);
      await storage.saveBookmark(bookmark);
      await refreshBookmarks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add bookmark');
      throw err;
    }
  }, [storage, refreshBookmarks]);

  const updateBookmark = useCallback(async (id: string, updates: Partial<Bookmark>) => {
    try {
      setError(null);
      await storage.updateBookmark(id, updates);
      await refreshBookmarks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update bookmark');
      throw err;
    }
  }, [storage, refreshBookmarks]);

  const deleteBookmark = useCallback(async (id: string) => {
    try {
      setError(null);
      await storage.deleteBookmark(id);
      await refreshBookmarks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete bookmark');
      throw err;
    }
  }, [storage, refreshBookmarks]);

  // Load bookmarks on mount
  useEffect(() => {
    refreshBookmarks();
  }, [refreshBookmarks]);

  // Memoize context value to prevent unnecessary re-renders
  const value: BookmarkContextValue = useMemo(() => ({
    bookmarks,
    loading,
    error,
    refreshBookmarks,
    addBookmark,
    updateBookmark,
    deleteBookmark,
  }), [bookmarks, loading, error, refreshBookmarks, addBookmark, updateBookmark, deleteBookmark]);

  return (
    <BookmarkContext.Provider value={value}>
      {children}
    </BookmarkContext.Provider>
  );
}

export function useBookmarks(): BookmarkContextValue {
  const context = useContext(BookmarkContext);
  if (context === undefined) {
    throw new Error('useBookmarks must be used within a BookmarkProvider');
  }
  return context;
}
