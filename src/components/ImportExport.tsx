import { useState, useRef } from 'react';
import type { Bookmark, Collection } from '../types';
import { ImportExportService } from '../services/import-export-service';
import { useToast, LoadingSpinner } from './';

interface ImportExportProps {
  bookmarks: Bookmark[];
  collections: Collection[];
  onImportComplete: (bookmarks: Bookmark[], collections: Collection[]) => Promise<void>;
}

export default function ImportExport({ 
  bookmarks, 
  collections, 
  onImportComplete 
}: ImportExportProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showSuccess, showError } = useToast();

  const handleExportJSON = async () => {
    try {
      setIsExporting(true);
      
      // Generate JSON export
      const jsonData = ImportExportService.exportToJSON(bookmarks, collections);
      
      // Create blob and download
      const blob = new Blob([jsonData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bookmarks-export-${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      showSuccess(`Successfully exported ${bookmarks.length} bookmarks and ${collections.length} collections`);
    } catch (error) {
      console.error('Export error:', error);
      showError(error instanceof Error ? error.message : 'Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportHTML = async () => {
    try {
      setIsExporting(true);
      
      // Generate HTML export
      const htmlData = ImportExportService.exportToBrowserFormat(bookmarks, collections);
      
      // Create blob and download
      const blob = new Blob([htmlData], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bookmarks-export-${Date.now()}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      showSuccess(`Successfully exported ${bookmarks.length} bookmarks in browser format`);
    } catch (error) {
      console.error('Export error:', error);
      showError(error instanceof Error ? error.message : 'Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsImporting(true);
      
      // Read file content
      const fileContent = await file.text();
      
      // Parse and validate import data
      const importData = ImportExportService.importFromJSON(fileContent);
      
      // Merge with existing data
      const mergedBookmarks = ImportExportService.mergeBookmarks(
        bookmarks,
        importData.bookmarks
      );
      const mergedCollections = ImportExportService.mergeCollections(
        collections,
        importData.collections
      );
      
      // Calculate what was added
      const newBookmarksCount = mergedBookmarks.length - bookmarks.length;
      const newCollectionsCount = mergedCollections.length - collections.length;
      
      // Call the import complete handler
      await onImportComplete(mergedBookmarks, mergedCollections);
      
      showSuccess(
        `Successfully imported ${newBookmarksCount} new bookmarks and ${newCollectionsCount} new collections`
      );
    } catch (error) {
      console.error('Import error:', error);
      showError(error instanceof Error ? error.message : 'Failed to import data');
    } finally {
      setIsImporting(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="import-export-container">
      <h3 className="text-lg font-semibold mb-4">Import/Export</h3>

      {/* Export Section */}
      <div className="mb-6">
        <h4 className="text-sm font-medium mb-2">Export</h4>
        <p className="text-sm text-gray-600 mb-3">
          Download your bookmarks and collections as a backup or to transfer to another device.
        </p>
        <div className="flex gap-2">
          <button
            onClick={handleExportJSON}
            disabled={isExporting || bookmarks.length === 0}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
            data-testid="export-json-button"
          >
            {isExporting ? (
              <>
                <LoadingSpinner size="sm" />
                <span>Exporting...</span>
              </>
            ) : (
              'Export as JSON'
            )}
          </button>
          <button
            onClick={handleExportHTML}
            disabled={isExporting || bookmarks.length === 0}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
            data-testid="export-html-button"
          >
            {isExporting ? (
              <>
                <LoadingSpinner size="sm" />
                <span>Exporting...</span>
              </>
            ) : (
              'Export as HTML'
            )}
          </button>
        </div>
      </div>

      {/* Import Section */}
      <div>
        <h4 className="text-sm font-medium mb-2">Import</h4>
        <p className="text-sm text-gray-600 mb-3">
          Import bookmarks from a previously exported JSON file. Duplicates will be skipped.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelect}
          className="hidden"
          data-testid="file-input"
        />
        <button
          onClick={handleImportClick}
          disabled={isImporting}
          className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
          data-testid="import-button"
        >
          {isImporting ? (
            <>
              <LoadingSpinner size="sm" />
              <span>Importing...</span>
            </>
          ) : (
            'Import from JSON'
          )}
        </button>
      </div>
    </div>
  );
}
