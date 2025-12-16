import { useState } from 'react';
import { useCollections } from '../contexts/CollectionContext';
import { useBookmarks } from '../contexts/BookmarkContext';
import { CollectionService } from '../services/collection-service';
import { useStorage } from '../hooks/useStorage';
import { generateUUID } from '../utils/uuid';
import type { Collection } from '../types';

interface CollectionManagerProps {
  onClose?: () => void;
}

export default function CollectionManager({ onClose }: CollectionManagerProps) {
  const { collections, addCollection, updateCollection } = useCollections();
  const { bookmarks } = useBookmarks();
  const storage = useStorage();
  
  const [newCollectionName, setNewCollectionName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const collectionService = new CollectionService(storage);

  // Get bookmark count for each collection
  const getBookmarkCount = (collectionId: string): number => {
    return bookmarks.filter(b => b.collectionId === collectionId).length;
  };

  // Check if collection is the default collection
  const isDefaultCollection = (collection: Collection): boolean => {
    return collection.id === 'default' || collection.name === 'Uncategorized';
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newCollectionName.trim()) {
      setError('Collection name cannot be empty');
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      // Validate collection name
      if (!collectionService.validateCollectionName(newCollectionName.trim())) {
        setError('Invalid collection name: must be non-empty and within 50 characters');
        setIsCreating(false);
        return;
      }

      const newCollection: Collection = {
        id: generateUUID(),
        name: newCollectionName.trim(),
        order: Date.now(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await addCollection(newCollection);
      setNewCollectionName('');
    } catch (err) {
      console.error('Error creating collection:', err);
      setError(err instanceof Error ? err.message : 'Failed to create collection');
    } finally {
      setIsCreating(false);
    }
  };

  const handleStartEdit = (collection: Collection) => {
    setEditingId(collection.id);
    setEditingName(collection.name);
    setError(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingName('');
    setError(null);
  };

  const handleSaveEdit = async (collectionId: string) => {
    if (!editingName.trim()) {
      setError('Collection name cannot be empty');
      return;
    }

    setError(null);

    try {
      // Validate collection name
      if (!collectionService.validateCollectionName(editingName.trim())) {
        setError('Invalid collection name: must be non-empty and within 50 characters');
        return;
      }

      await updateCollection(collectionId, {
        name: editingName.trim(),
        updatedAt: Date.now(),
      });
      
      setEditingId(null);
      setEditingName('');
    } catch (err) {
      console.error('Error updating collection:', err);
      setError(err instanceof Error ? err.message : 'Failed to update collection');
    }
  };

  const handleStartDelete = (collectionId: string) => {
    setDeletingId(collectionId);
    setError(null);
  };

  const handleCancelDelete = () => {
    setDeletingId(null);
  };

  const handleConfirmDelete = async (collectionId: string) => {
    setError(null);

    try {
      await collectionService.deleteCollection(collectionId);
      setDeletingId(null);
    } catch (err) {
      console.error('Error deleting collection:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete collection');
    }
  };

  return (
    <div 
      className="w-full max-w-2xl mx-auto p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg"
      role="dialog"
      aria-labelledby="collection-manager-title"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 
          id="collection-manager-title"
          className="text-2xl font-bold text-gray-900 dark:text-white"
        >
          Manage Collections
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Close collection manager"
          >
            <svg
              className="w-5 h-5 text-gray-500 dark:text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Create Collection Form */}
      <form onSubmit={handleCreateCollection} className="mb-6">
        <label htmlFor="new-collection" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Create New Collection
        </label>
        <div className="flex gap-2">
          <input
            id="new-collection"
            type="text"
            value={newCollectionName}
            onChange={(e) => setNewCollectionName(e.target.value)}
            placeholder="Enter collection name"
            className="flex-1 px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isCreating}
            maxLength={50}
            data-testid="new-collection-input"
          />
          <button
            type="submit"
            disabled={isCreating || !newCollectionName.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
            data-testid="create-collection-button"
          >
            {isCreating ? 'Creating...' : 'Create'}
          </button>
        </div>
      </form>

      {/* Collections List */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          Your Collections ({collections.length})
        </h3>
        
        {collections.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
            No collections yet. Create your first collection above.
          </p>
        ) : (
          <div className="space-y-2">
            {collections.map((collection) => {
              const bookmarkCount = getBookmarkCount(collection.id);
              const isDefault = isDefaultCollection(collection);
              const isEditing = editingId === collection.id;
              const isDeleting = deletingId === collection.id;

              return (
                <div
                  key={collection.id}
                  className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600"
                  data-testid="collection-item"
                  data-collection-id={collection.id}
                >
                  {isEditing ? (
                    /* Edit Mode */
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 px-3 py-1 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                        maxLength={50}
                        data-testid="edit-collection-input"
                      />
                      <button
                        onClick={() => handleSaveEdit(collection.id)}
                        className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                        data-testid="save-edit-button"
                      >
                        Save
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="px-3 py-1 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 text-sm rounded hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                        data-testid="cancel-edit-button"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : isDeleting ? (
                    /* Delete Confirmation */
                    <div>
                      <p className="text-sm text-gray-900 dark:text-white mb-3">
                        Are you sure you want to delete "{collection.name}"?
                        {bookmarkCount > 0 && (
                          <span className="block text-xs text-gray-600 dark:text-gray-400 mt-1">
                            {bookmarkCount} bookmark{bookmarkCount !== 1 ? 's' : ''} will be moved to the default collection.
                          </span>
                        )}
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleConfirmDelete(collection.id)}
                          className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
                          data-testid="confirm-delete-button"
                        >
                          Delete
                        </button>
                        <button
                          onClick={handleCancelDelete}
                          className="px-3 py-1 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 text-sm rounded hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                          data-testid="cancel-delete-button"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Normal Display */
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                          {collection.name}
                          {isDefault && (
                            <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                              (Default)
                            </span>
                          )}
                        </h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {bookmarkCount} bookmark{bookmarkCount !== 1 ? 's' : ''}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleStartEdit(collection)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                          aria-label={`Rename ${collection.name} collection`}
                          data-testid="rename-button"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleStartDelete(collection.id)}
                          disabled={isDefault}
                          className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500"
                          aria-label={`Delete ${collection.name} collection`}
                          aria-disabled={isDefault}
                          data-testid="delete-button"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
