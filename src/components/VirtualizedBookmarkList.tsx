import { memo, useRef, useEffect, useState, useMemo } from 'react';
import DraggableBookmarkCard from './DraggableBookmarkCard';
import type { Bookmark } from '../types';

interface VirtualizedBookmarkListProps {
  bookmarks: Bookmark[];
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (id: string) => void;
  onClick: (bookmark: Bookmark) => void;
  layout?: 'grid' | 'list' | 'compact';
  itemHeight?: number;
  overscan?: number;
}

/**
 * Virtualized list component for rendering large bookmark lists efficiently
 * Only renders visible items plus a small overscan buffer
 */
const VirtualizedBookmarkList = memo(function VirtualizedBookmarkList({
  bookmarks,
  onEdit,
  onDelete,
  onClick,
  layout = 'grid',
  itemHeight = 120,
  overscan = 3,
}: VirtualizedBookmarkListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  // Update container height on mount and resize
  useEffect(() => {
    if (!containerRef.current) return;

    const updateHeight = () => {
      if (containerRef.current) {
        setContainerHeight(containerRef.current.clientHeight);
      }
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  // Handle scroll events
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  // Calculate visible range
  const { startIndex, endIndex, offsetY } = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const visibleCount = Math.ceil(containerHeight / itemHeight);
    const end = Math.min(bookmarks.length, start + visibleCount + overscan * 2);
    const offset = start * itemHeight;

    return {
      startIndex: start,
      endIndex: end,
      offsetY: offset,
    };
  }, [scrollTop, containerHeight, itemHeight, overscan, bookmarks.length]);

  // Get visible bookmarks
  const visibleBookmarks = useMemo(() => {
    return bookmarks.slice(startIndex, endIndex);
  }, [bookmarks, startIndex, endIndex]);

  // Total height of all items
  const totalHeight = bookmarks.length * itemHeight;

  // For small lists (< 50 items), don't use virtualization
  if (bookmarks.length < 50) {
    return (
      <div
        className={`
          ${layout === 'grid' ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' : ''}
          ${layout === 'list' ? 'flex flex-col gap-2' : ''}
          ${layout === 'compact' ? 'grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2' : ''}
        `}
      >
        {bookmarks.map((bookmark) => (
          <DraggableBookmarkCard
            key={bookmark.id}
            bookmark={bookmark}
            onEdit={onEdit}
            onDelete={onDelete}
            onClick={onClick}
          />
        ))}
      </div>
    );
  }

  // For large lists, use virtualization
  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="overflow-y-auto"
      style={{ height: '600px', position: 'relative' }}
    >
      <div style={{ height: `${totalHeight}px`, position: 'relative' }}>
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
          }}
          className={`
            ${layout === 'grid' ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' : ''}
            ${layout === 'list' ? 'flex flex-col gap-2' : ''}
            ${layout === 'compact' ? 'grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2' : ''}
          `}
        >
          {visibleBookmarks.map((bookmark) => (
            <DraggableBookmarkCard
              key={bookmark.id}
              bookmark={bookmark}
              onEdit={onEdit}
              onDelete={onDelete}
              onClick={onClick}
            />
          ))}
        </div>
      </div>
    </div>
  );
});

export default VirtualizedBookmarkList;
