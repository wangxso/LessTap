import { useMemo } from 'react';
import { StorageManager } from '../storage/storage-manager';

/**
 * Hook for accessing StorageManager instance
 * Creates a singleton instance that persists across component renders
 */
export function useStorage(): StorageManager {
  const storageManager = useMemo(() => new StorageManager(), []);
  return storageManager;
}
