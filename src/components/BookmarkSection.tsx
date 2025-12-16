import { memo } from 'react';
import { getDefaultFavicon } from '../utils/favicon';
import type { Bookmark, Settings } from '../types';

interface BookmarkSectionProps {
  title: string;
  headingId: string;
  bookmarks: Bookmark[];
  settings: Settings;
  onBookmarkClick: (bookmark: Bookmark) => void;
}

/**
 * Memoized component for rendering bookmark sections (Recent, Frequent)
 * Prevents unnecessary re-renders when parent state changes
 */
const BookmarkSection = memo(function BookmarkSection({
  title,
  headingId,
  bookmarks,
  settings,
  onBookmarkClick,
}: BookmarkSectionProps) {
  if (bookmarks.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby={headingId} className="mb-8">
      <h2 id={headingId} className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
        {title}
      </h2>
      <div
        className={`
          ${settings.layout === 'grid' ? `grid gap-4 grid-cols-${settings.gridColumns}` : ''}
          ${settings.layout === 'list' ? 'flex flex-col gap-2' : ''}
          ${settings.layout === 'compact' ? 'grid grid-cols-6 gap-2' : ''}
        `}
      >
        {bookmarks.map((bookmark) => (
          <div key={bookmark.id}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => onBookmarkClick(bookmark)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onBookmarkClick(bookmark);
                }
              }}
              className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={`Open ${bookmark.title}`}
            >
              <div className="flex items-center gap-3">
                {settings.showFavicons && (
                  <img
                    src={bookmark.favicon}
                    alt=""
                    className="w-6 h-6"
                    onError={(e) => {
                      e.currentTarget.src = getDefaultFavicon();
                    }}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 dark:text-white truncate">
                    {bookmark.title}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                    {bookmark.url}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
});

export default BookmarkSection;
