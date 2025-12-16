/**
 * Example usage of BookmarkCollection component with drag-and-drop
 * 
 * This demonstrates how to integrate the drag-and-drop functionality
 * into a page that displays bookmarks organized by collections.
 */

import { useState, useEffect } from 'react';
import BookmarkCollection from './BookmarkCollection';
import type { Bookmark, Collection } from '../types';
import { StorageManager } from '../storage/storage-manager';

export default function BookmarkCollectionExample() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);

  const storageManager = new StorageManager();

  // Load data from storage
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [loadedCollections, loadedBookmarks] = await Promise.all([
        storageManager.getAllCollections(),
        storageManager.getAllBookmarks(),
      ]);
      setCollections(loadedCollections);
      setBookmarks(loadedBookmarks);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (bookmark: Bookmark) => {
    console.log('Edit bookmark:', bookmark);
    // Open edit modal here
  };

  const handleDelete = async (id: string) => {
    try {
      await storageManager.deleteBookmark(id);
      await loadData(); // Refresh data
    } catch (error) {
      console.error('Error deleting bookmark:', error);
    }
  };

  const handleClick = (bookmark: Bookmark) => {
    // Navigate to bookmark URL
    window.open(bookmark.url, '_blank');
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-8">My Bookmarks</h1>
      
      {collections.map((collection) => {
        const collectionBookmarks = bookmarks.filter(
          (b) => b.collectionId === collection.id
        );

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
            onClick={handleClick}
            layout="grid"
            onBookmarksChange={loadData}
          />
        );
      })}
    </div>
  );
}
