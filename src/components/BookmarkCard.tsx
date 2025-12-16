import { useState, useRef, useEffect, memo } from 'react';
import { getDefaultFavicon } from '../utils/favicon';
import type { Bookmark } from '../types';

interface BookmarkCardProps {
  bookmark: Bookmark;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (id: string) => void;
  onClick: (bookmark: Bookmark) => void;
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent, bookmark: Bookmark) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent, bookmark: Bookmark) => void;
}

const BookmarkCard = memo(function BookmarkCard({
  bookmark,
  onEdit,
  onDelete,
  onClick,
  isDragging = false,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: BookmarkCardProps) {
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });
  const contextMenuRef = useRef<HTMLDivElement>(null);

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
        setShowContextMenu(false);
      }
    };

    if (showContextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showContextMenu]);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onClick(bookmark);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenuPosition({ x: e.clientX, y: e.clientY });
    setShowContextMenu(true);
  };

  const handleEdit = () => {
    setShowContextMenu(false);
    onEdit(bookmark);
  };

  const handleDelete = () => {
    setShowContextMenu(false);
    onDelete(bookmark.id);
  };

  const handleDragStart = (e: React.DragEvent) => {
    if (onDragStart) {
      onDragStart(e, bookmark);
    }
  };

  const handleDragEnd = (e: React.DragEvent) => {
    if (onDragEnd) {
      onDragEnd(e);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (onDragOver) {
      e.preventDefault();
      onDragOver(e);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (onDrop) {
      e.preventDefault();
      onDrop(e, bookmark);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Handle Enter and Space for activation
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(bookmark);
    }
    // Handle context menu key
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      setContextMenuPosition({ x: rect.left, y: rect.bottom });
      setShowContextMenu(true);
    }
  };

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        aria-label={`${bookmark.title} - ${bookmark.url}`}
        className={`
          group relative bg-white dark:bg-gray-800 rounded-lg border border-gray-200 
          dark:border-gray-700 p-4 hover:shadow-md transition-all cursor-pointer
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          ${isDragging ? 'opacity-50' : 'opacity-100'}
        `}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onContextMenu={handleContextMenu}
        draggable={!!onDragStart}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        data-testid="bookmark-card"
        data-bookmark-id={bookmark.id}
      >
        <div className="flex items-start gap-3">
          {/* Favicon */}
          <img
            src={bookmark.favicon}
            alt=""
            className="w-6 h-6 flex-shrink-0 mt-1"
            onError={(e) => {
              e.currentTarget.src = getDefaultFavicon();
            }}
            data-testid="bookmark-favicon"
          />

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 
              className="text-sm font-medium text-gray-900 dark:text-white truncate mb-1"
              data-testid="bookmark-title"
            >
              {bookmark.title}
            </h3>
            <p 
              className="text-xs text-gray-500 dark:text-gray-400 truncate"
              data-testid="bookmark-url"
            >
              {bookmark.url}
            </p>
            {bookmark.notes && (
              <p className="text-xs text-gray-600 dark:text-gray-300 mt-2 line-clamp-2">
                {bookmark.notes}
              </p>
            )}
          </div>

          {/* Drag handle indicator */}
          {onDragStart && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <svg 
                className="w-4 h-4 text-gray-400" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M4 8h16M4 16h16" 
                />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Context Menu */}
      {showContextMenu && (
        <div
          ref={contextMenuRef}
          role="menu"
          aria-label="Bookmark actions"
          className="fixed bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50 min-w-[150px]"
          style={{
            left: `${contextMenuPosition.x}px`,
            top: `${contextMenuPosition.y}px`,
          }}
          data-testid="context-menu"
        >
          <button
            role="menuitem"
            onClick={handleEdit}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-700"
            data-testid="context-menu-edit"
          >
            Edit
          </button>
          <button
            role="menuitem"
            onClick={handleDelete}
            className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-700"
            data-testid="context-menu-delete"
          >
            Delete
          </button>
        </div>
      )}
    </>
  );
});

export default BookmarkCard;
