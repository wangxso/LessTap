import { useState, useMemo, useCallback } from 'react';
import {
  BookmarkCollection,
  BookmarkSection,
  Search,
  Settings,
  EditBookmarkModal,
  LoadingSpinner,
  EmptyState,
  useToast,
} from '../components';
import { useBookmarks } from '../contexts/BookmarkContext';
import { useCollections } from '../contexts/CollectionContext';
import { useSettings } from '../contexts/SettingsContext';
import { useBingWallpaper } from '../hooks/useBingWallpaper';
import { filterBookmarks } from '../services/search-service';
import { sortByRecent, sortByFrequent, groupByCollection } from '../services/sorting-service';
import type { Bookmark } from '../types';

export default function NewTabPage() {
  const { bookmarks, loading: bookmarksLoading, refreshBookmarks, updateBookmark, deleteBookmark, addBookmark } = useBookmarks();
  const { collections, loading: collectionsLoading, refreshCollections, addCollection } = useCollections();
  const { settings, loading: settingsLoading, updateSettings } = useSettings();
  const { wallpaper, isLoading: wallpaperLoading, refresh: refreshWallpaper } = useBingWallpaper();
  const { showError, showSuccess } = useToast();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);

  const loading = bookmarksLoading || collectionsLoading || settingsLoading;

  // Filter bookmarks based on search query
  const filteredBookmarks = useMemo(() => {
    return filterBookmarks(bookmarks, searchQuery);
  }, [bookmarks, searchQuery]);

  // Group bookmarks by collection
  const groupedBookmarks = useMemo(() => {
    return groupByCollection(filteredBookmarks);
  }, [filteredBookmarks]);

  // Get recent bookmarks
  const recentBookmarks = useMemo(() => {
    if (!settings?.showRecentSection) return [];
    return sortByRecent(bookmarks, settings.recentCount);
  }, [bookmarks, settings]);

  // Get frequent bookmarks
  const frequentBookmarks = useMemo(() => {
    if (!settings?.showFrequentSection) return [];
    return sortByFrequent(bookmarks, settings.frequentCount);
  }, [bookmarks, settings]);

  // Sort collections by order
  const sortedCollections = useMemo(() => {
    return [...collections].sort((a, b) => a.order - b.order);
  }, [collections]);

  // Memoize callbacks to prevent unnecessary re-renders
  const handleBookmarkClick = useCallback(async (bookmark: Bookmark) => {
    // Increment visit count
    try {
      await updateBookmark(bookmark.id, {
        visitCount: bookmark.visitCount + 1,
      });
    } catch (error) {
      console.error('Error updating visit count:', error);
      showError('Failed to update visit count');
    }
    
    // Navigate to URL
    window.location.href = bookmark.url;
  }, [updateBookmark, showError]);

  const handleEdit = useCallback((bookmark: Bookmark) => {
    setEditingBookmark(bookmark);
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    if (confirm('Are you sure you want to delete this bookmark?')) {
      try {
        await deleteBookmark(id);
        showSuccess('Bookmark deleted successfully');
      } catch (error) {
        console.error('Error deleting bookmark:', error);
        showError('Failed to delete bookmark');
      }
    }
  }, [deleteBookmark, showSuccess, showError]);

  const handleImportComplete = useCallback(async (importedBookmarks: Bookmark[], importedCollections: typeof collections) => {
    try {
      // Save all imported collections
      for (const collection of importedCollections) {
        // Check if collection already exists
        const exists = collections.some(c => c.id === collection.id);
        if (!exists) {
          await addCollection(collection);
        }
      }

      // Save all imported bookmarks
      for (const bookmark of importedBookmarks) {
        // Check if bookmark already exists
        const exists = bookmarks.some(b => b.id === bookmark.id);
        if (!exists) {
          await addBookmark(bookmark);
        }
      }

      // Refresh data
      await refreshCollections();
      await refreshBookmarks();
      showSuccess('Import completed successfully');
    } catch (error) {
      console.error('Error completing import:', error);
      showError('Failed to complete import');
      throw error;
    }
  }, [collections, bookmarks, addCollection, addBookmark, refreshCollections, refreshBookmarks, showSuccess, showError]);

  // Apply theme
  const theme = settings?.theme || 'light';
  const isDark = theme === 'dark' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (loading) {
    return <LoadingSpinner fullScreen message="Loading bookmarks..." />;
  }

  const enableWallpaper = settings?.enableBingWallpaper !== false; // Default to true

  return (
    <div className={`min-h-screen ${isDark ? 'dark' : ''}`}>
      {/* Bing Wallpaper Background */}
      {enableWallpaper && wallpaper?.url && (
        <>
          <div
            className="fixed inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700"
            style={{
              backgroundImage: `url(${wallpaper.url})`,
              zIndex: 0,
            }}
          />
          <div
            className="fixed inset-0 bg-gradient-to-b from-transparent via-white/20 dark:via-black/20 to-white/40 dark:to-black/40"
            style={{ zIndex: 0 }}
          />
        </>
      )}
      
      {/* Wallpaper Refresh Button - iOS Style */}
      {enableWallpaper && (
        <button
          onClick={refreshWallpaper}
          disabled={wallpaperLoading}
          className="fixed bottom-8 right-8 z-50 group p-5 bg-white/95 dark:bg-gray-800/95 backdrop-blur-2xl rounded-3xl shadow-2xl hover:shadow-blue-500/20 hover:shadow-3xl border border-gray-200/50 dark:border-gray-700/50 transition-all duration-500 hover:scale-110 active:scale-95 focus:outline-none focus:ring-4 focus:ring-blue-500/30 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 hover:bg-gradient-to-br hover:from-white hover:to-blue-50/30 dark:hover:from-gray-800 dark:hover:to-blue-900/20"
          aria-label="Refresh background image"
          title="Refresh background image"
        >
          <svg
            className={`w-7 h-7 text-gray-700 dark:text-gray-300 transition-all duration-500 ${
              wallpaperLoading ? 'animate-spin' : 'group-hover:rotate-180 group-hover:text-blue-500 dark:group-hover:text-blue-400'
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          {/* Glow effect */}
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-400/0 to-purple-400/0 group-hover:from-blue-400/20 group-hover:to-purple-400/20 transition-all duration-500 -z-10 blur-xl" />
        </button>
      )}

      <div className="relative min-h-screen bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm p-8" style={{ zIndex: 1 }}>
        {/* Skip Links for Keyboard Navigation */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Skip to main content
        </a>
        <a
          href="#search"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-40 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Skip to search
        </a>

        {/* Header with Search and Settings - iOS Style */}
        <div className="max-w-7xl mx-auto mb-12">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
              LessTap
            </h1>
            <button
              onClick={() => setShowSettings(true)}
              className="group p-3 rounded-2xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 hover:bg-white dark:hover:bg-gray-800 hover:shadow-lg hover:scale-110 active:scale-95 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2"
              aria-label="Open settings"
            >
              <svg
                className="w-6 h-6 text-gray-600 dark:text-gray-400 group-hover:text-blue-500 dark:group-hover:text-blue-400 group-hover:rotate-90 transition-all duration-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </button>
          </div>

          <div id="search">
            <Search
              onSearch={setSearchQuery}
              searchEngine={settings?.searchEngine || 'google'}
              onSearchEngineChange={async (engine) => {
                await updateSettings({ ...settings!, searchEngine: engine });
              }}
            />
          </div>
        </div>

        {/* Main Content */}
        <main id="main-content" className="max-w-7xl mx-auto">
          {/* Recent Bookmarks Section */}
          {settings?.showRecentSection && (
            <BookmarkSection
              title="Recent"
              headingId="recent-bookmarks-heading"
              bookmarks={recentBookmarks}
              settings={settings}
              onBookmarkClick={handleBookmarkClick}
            />
          )}

          {/* Frequently Visited Section */}
          {settings?.showFrequentSection && (
            <BookmarkSection
              title="Frequently Visited"
              headingId="frequent-bookmarks-heading"
              bookmarks={frequentBookmarks}
              settings={settings}
              onBookmarkClick={handleBookmarkClick}
            />
          )}

          {/* Collections */}
          {sortedCollections.map((collection) => {
            const collectionBookmarks = groupedBookmarks.get(collection.id) || [];
            
            if (collectionBookmarks.length === 0) {
              return null;
            }

            return (
              <BookmarkCollection
                key={collection.id}
                collection={collection}
                bookmarks={collectionBookmarks}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onClick={handleBookmarkClick}
                layout={settings?.layout}
                onBookmarksChange={refreshBookmarks}
              />
            );
          })}

          {/* Empty State */}
          {filteredBookmarks.length === 0 && (
            <EmptyState
              icon={
                searchQuery ? (
                  <svg
                    className="w-16 h-16 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-16 h-16 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                    />
                  </svg>
                )
              }
              title={searchQuery ? 'No bookmarks found' : 'No bookmarks yet'}
              description={
                searchQuery
                  ? 'Try adjusting your search query or clear the search to see all bookmarks.'
                  : 'Start adding bookmarks by clicking the extension icon when visiting a website.'
              }
              action={
                searchQuery
                  ? {
                      label: 'Clear Search',
                      onClick: () => setSearchQuery(''),
                    }
                  : undefined
              }
            />
          )}
        </main>

        {/* Settings Modal - iOS Style */}
        {showSettings && settings && (
          <div 
            className="fixed inset-0 bg-black/40 backdrop-blur-md flex items-center justify-center z-50 animate-in fade-in duration-300"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowSettings(false);
              }
            }}
          >
            <div 
              className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-2xl rounded-3xl p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto border border-gray-200/50 dark:border-gray-700/50 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-500"
              role="dialog"
              aria-labelledby="settings-title"
              aria-modal="true"
            >
              <Settings
                settings={settings}
                onUpdateSettings={async (newSettings) => {
                  await updateSettings(newSettings);
                  setShowSettings(false);
                }}
                bookmarks={bookmarks}
                collections={collections}
                onImportComplete={handleImportComplete}
              />
              <button
                onClick={() => setShowSettings(false)}
                className="mt-6 w-full px-6 py-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-blue-500/30"
                aria-label="Close settings"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Edit Bookmark Modal */}
        {editingBookmark && (
          <EditBookmarkModal
            bookmark={editingBookmark}
            onClose={() => setEditingBookmark(null)}
          />
        )}
      </div>
    </div>
  );
}
