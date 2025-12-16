import { useState, useCallback } from 'react';
import type { Bookmark } from '../types';
import { DragDropService } from '../services/drag-drop-service';
import { StorageManager } from '../storage/storage-manager';

/**
 * Custom hook for managing drag-and-drop functionality
 */
export function useDragDrop() {
  const [draggedBookmark, setDraggedBookmark] = useState<Bookmark | null>(null);
  const [dragOverBookmark, setDragOverBookmark] = useState<string | null>(null);

  const storageManager = new StorageManager();
  const dragDropService = new DragDropService(storageManager);

  const handleDragStart = useCallback((bookmark: Bookmark) => {
    setDraggedBookmark(bookmark);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggedBookmark(null);
    setDragOverBookmark(null);
  }, []);

  const handleDragOver = useCallback((bookmarkId: string) => {
    setDragOverBookmark(bookmarkId);
  }, []);

  const handleDrop = useCallback(
    async (targetBookmark: Bookmark) => {
      if (!draggedBookmark) return;

      try {
        // If dropping on the same bookmark, do nothing
        if (draggedBookmark.id === targetBookmark.id) {
          return;
        }

        // If dropping in a different collection, move to that collection
        if (draggedBookmark.collectionId !== targetBookmark.collectionId) {
          await dragDropService.moveBookmarkToCollection(
            draggedBookmark.id,
            targetBookmark.collectionId,
            targetBookmark.order
          );
        } else {
          // Same collection, just reorder
          await dragDropService.reorderBookmarks(
            draggedBookmark.id,
            targetBookmark.order,
            targetBookmark.collectionId
          );
        }

        // Trigger a storage change event to update UI
        window.dispatchEvent(new Event('storage-changed'));
      } catch (error) {
        console.error('Drag and drop error:', error);
      }
    },
    [draggedBookmark, dragDropService]
  );

  return {
    draggedBookmark,
    dragOverBookmark,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
  };
}
