import { useState, useMemo, memo } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import DraggableBookmarkCard from './DraggableBookmarkCard';
import BookmarkCard from './BookmarkCard';
import type { Bookmark, Collection } from '../types';
import { DragDropService } from '../services/drag-drop-service';
import { StorageManager } from '../storage/storage-manager';

interface BookmarkCollectionProps {
  collection: Collection;
  bookmarks: Bookmark[];
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (id: string) => void;
  onClick: (bookmark: Bookmark) => void;
  layout?: 'grid' | 'list' | 'compact';
  onBookmarksChange?: () => void;
}

const BookmarkCollection = memo(function BookmarkCollection({
  collection,
  bookmarks,
  onEdit,
  onDelete,
  onClick,
  layout = 'grid',
  onBookmarksChange,
}: BookmarkCollectionProps) {
  const [activeBookmark, setActiveBookmark] = useState<Bookmark | null>(null);
  
  // Memoize storage manager and drag drop service to prevent recreation
  const storageManager = useMemo(() => new StorageManager(), []);
  const dragDropService = useMemo(() => new DragDropService(storageManager), [storageManager]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement required to start drag
      },
    })
  );

  // Sort bookmarks by order - memoized to prevent unnecessary recalculations
  const sortedBookmarks = useMemo(() => {
    return [...bookmarks].sort((a, b) => a.order - b.order);
  }, [bookmarks]);
  
  const bookmarkIds = useMemo(() => sortedBookmarks.map(b => b.id), [sortedBookmarks]);

  const handleDragStart = (event: DragStartEvent) => {
    const bookmark = sortedBookmarks.find(b => b.id === event.active.id);
    if (bookmark) {
      setActiveBookmark(bookmark);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveBookmark(null);

    if (!over || active.id === over.id) {
      return;
    }

    try {
      const activeBookmark = sortedBookmarks.find(b => b.id === active.id);
      const overBookmark = sortedBookmarks.find(b => b.id === over.id);

      if (!activeBookmark || !overBookmark) {
        return;
      }

      // Reorder within the same collection
      await dragDropService.reorderBookmarks(
        activeBookmark.id,
        overBookmark.order,
        collection.id
      );

      // Notify parent to refresh bookmarks
      if (onBookmarksChange) {
        onBookmarksChange();
      }
    } catch (error) {
      console.error('Error reordering bookmarks:', error);
    }
  };

  const strategy = layout === 'list' 
    ? verticalListSortingStrategy 
    : horizontalListSortingStrategy;

  return (
    <section aria-labelledby={`collection-${collection.id}-heading`} className="mb-8">
      <h2 
        id={`collection-${collection.id}-heading`}
        className="text-xl font-semibold text-gray-900 dark:text-white mb-4"
      >
        {collection.name}
      </h2>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={bookmarkIds} strategy={strategy}>
          <div
            className={`
              ${layout === 'grid' ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' : ''}
              ${layout === 'list' ? 'flex flex-col gap-2' : ''}
              ${layout === 'compact' ? 'grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2' : ''}
            `}
          >
            {sortedBookmarks.map((bookmark) => (
              <DraggableBookmarkCard
                key={bookmark.id}
                bookmark={bookmark}
                onEdit={onEdit}
                onDelete={onDelete}
                onClick={onClick}
              />
            ))}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeBookmark ? (
            <BookmarkCard
              bookmark={activeBookmark}
              onEdit={onEdit}
              onDelete={onDelete}
              onClick={onClick}
              isDragging={true}
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  );
});

export default BookmarkCollection;
