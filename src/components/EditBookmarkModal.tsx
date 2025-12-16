import { useState, useEffect } from 'react';
import { useBookmarks } from '../contexts/BookmarkContext';
import { useCollections } from '../contexts/CollectionContext';
import { isValidURL } from '../utils/validation';
import type { Bookmark } from '../types';

interface EditBookmarkModalProps {
  bookmark: Bookmark;
  onClose: () => void;
}

export default function EditBookmarkModal({ bookmark, onClose }: EditBookmarkModalProps) {
  const { updateBookmark } = useBookmarks();
  const { collections } = useCollections();
  
  const [formData, setFormData] = useState({
    title: bookmark.title,
    url: bookmark.url,
    collectionId: bookmark.collectionId,
    notes: bookmark.notes || '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validate title
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    // Validate URL
    if (!formData.url.trim()) {
      newErrors.url = 'URL is required';
    } else if (!isValidURL(formData.url.trim())) {
      newErrors.url = 'Please enter a valid URL (http:// or https://)';
    }

    // Validate collection
    if (!formData.collectionId) {
      newErrors.collectionId = 'Please select a collection';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSaving(true);

    try {
      await updateBookmark(bookmark.id, {
        title: formData.title.trim(),
        url: formData.url.trim(),
        collectionId: formData.collectionId,
        notes: formData.notes.trim() || undefined,
        updatedAt: Date.now(),
      });

      onClose();
    } catch (err) {
      console.error('Error updating bookmark:', err);
      setErrors({
        submit: err instanceof Error ? err.message : 'Failed to update bookmark',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Focus trap for modal
  useEffect(() => {
    const modalElement = document.querySelector('[role="dialog"]');
    if (modalElement) {
      const focusableElements = modalElement.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

      const handleTabKey = (e: KeyboardEvent) => {
        if (e.key === 'Tab') {
          if (e.shiftKey && document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          } else if (!e.shiftKey && document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      };

      document.addEventListener('keydown', handleTabKey);
      firstElement?.focus();

      return () => document.removeEventListener('keydown', handleTabKey);
    }
  }, []);

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
      role="presentation"
      data-testid="edit-bookmark-modal"
    >
      <div 
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6"
        role="dialog"
        aria-labelledby="edit-bookmark-title"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 
            id="edit-bookmark-title"
            className="text-xl font-bold text-gray-900 dark:text-white"
          >
            Edit Bookmark
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Close edit bookmark dialog"
            data-testid="close-button"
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
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Submit Error */}
          {errors.submit && (
            <div
              className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-red-700 dark:text-red-400 text-sm"
              data-testid="submit-error"
            >
              {errors.submit}
            </div>
          )}

          {/* Title Field */}
          <div>
            <label
              htmlFor="edit-title"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Title *
            </label>
            <input
              id="edit-title"
              type="text"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              className={`w-full px-3 py-2 bg-white dark:bg-gray-700 border ${
                errors.title
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              } rounded text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500`}
              placeholder="Enter bookmark title"
              disabled={isSaving}
              data-testid="title-input"
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400" data-testid="title-error">
                {errors.title}
              </p>
            )}
          </div>

          {/* URL Field */}
          <div>
            <label
              htmlFor="edit-url"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              URL *
            </label>
            <input
              id="edit-url"
              type="text"
              value={formData.url}
              onChange={(e) => handleChange('url', e.target.value)}
              className={`w-full px-3 py-2 bg-white dark:bg-gray-700 border ${
                errors.url
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              } rounded text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500`}
              placeholder="https://example.com"
              disabled={isSaving}
              data-testid="url-input"
            />
            {errors.url && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400" data-testid="url-error">
                {errors.url}
              </p>
            )}
          </div>

          {/* Collection Field */}
          <div>
            <label
              htmlFor="edit-collection"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Collection *
            </label>
            <select
              id="edit-collection"
              value={formData.collectionId}
              onChange={(e) => handleChange('collectionId', e.target.value)}
              className={`w-full px-3 py-2 bg-white dark:bg-gray-700 border ${
                errors.collectionId
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              } rounded text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500`}
              disabled={isSaving}
              data-testid="collection-select"
            >
              <option value="">Select a collection</option>
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name}
                </option>
              ))}
            </select>
            {errors.collectionId && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400" data-testid="collection-error">
                {errors.collectionId}
              </p>
            )}
          </div>

          {/* Notes Field */}
          <div>
            <label
              htmlFor="edit-notes"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Notes
            </label>
            <textarea
              id="edit-notes"
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="Add notes (optional)"
              disabled={isSaving}
              data-testid="notes-input"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded font-medium hover:bg-gray-300 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              data-testid="cancel-button"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              data-testid="save-button"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
