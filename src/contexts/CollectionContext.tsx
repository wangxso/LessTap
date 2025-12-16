import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import type { Collection } from '../types';
import { useStorage } from '../hooks/useStorage';

interface CollectionContextValue {
  collections: Collection[];
  loading: boolean;
  error: string | null;
  refreshCollections: () => Promise<void>;
  addCollection: (collection: Collection) => Promise<void>;
  updateCollection: (id: string, updates: Partial<Collection>) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;
}

const CollectionContext = createContext<CollectionContextValue | undefined>(undefined);

interface CollectionProviderProps {
  children: ReactNode;
}

export function CollectionProvider({ children }: CollectionProviderProps) {
  const storage = useStorage();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCollections = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await storage.getAllCollections();
      setCollections(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load collections');
      console.error('Error loading collections:', err);
    } finally {
      setLoading(false);
    }
  }, [storage]);

  const addCollection = useCallback(async (collection: Collection) => {
    try {
      setError(null);
      await storage.saveCollection(collection);
      await refreshCollections();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add collection');
      throw err;
    }
  }, [storage, refreshCollections]);

  const updateCollection = useCallback(async (id: string, updates: Partial<Collection>) => {
    try {
      setError(null);
      await storage.updateCollection(id, updates);
      await refreshCollections();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update collection');
      throw err;
    }
  }, [storage, refreshCollections]);

  const deleteCollection = useCallback(async (id: string) => {
    try {
      setError(null);
      await storage.deleteCollection(id);
      await refreshCollections();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete collection');
      throw err;
    }
  }, [storage, refreshCollections]);

  // Load collections on mount and ensure default collection exists
  useEffect(() => {
    const initialize = async () => {
      await storage.ensureDefaultCollection();
      await refreshCollections();
    };
    initialize();
  }, [storage, refreshCollections]);

  // Memoize context value to prevent unnecessary re-renders
  const value: CollectionContextValue = useMemo(() => ({
    collections,
    loading,
    error,
    refreshCollections,
    addCollection,
    updateCollection,
    deleteCollection,
  }), [collections, loading, error, refreshCollections, addCollection, updateCollection, deleteCollection]);

  return (
    <CollectionContext.Provider value={value}>
      {children}
    </CollectionContext.Provider>
  );
}

export function useCollections(): CollectionContextValue {
  const context = useContext(CollectionContext);
  if (context === undefined) {
    throw new Error('useCollections must be used within a CollectionProvider');
  }
  return context;
}
