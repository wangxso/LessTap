import type { Bookmark, Collection } from '../types';
import { isValidURL } from '../utils/validation';

/**
 * Export data format for JSON export
 */
export interface ExportData {
  version: string;
  exportDate: number;
  bookmarks: Bookmark[];
  collections: Collection[];
}

/**
 * Browser bookmark format (Netscape Bookmark File Format)
 */
export interface BrowserBookmark {
  title: string;
  url: string;
  addDate?: number;
  icon?: string;
}

/**
 * Import/Export Service
 * Handles exporting bookmarks to JSON and browser formats
 * Handles importing bookmarks with merge logic
 */
export class ImportExportService {
  private static readonly EXPORT_VERSION = '1.0.0';

  /**
   * Export bookmarks and collections to JSON format
   */
  static exportToJSON(bookmarks: Bookmark[], collections: Collection[]): string {
    const exportData: ExportData = {
      version: ImportExportService.EXPORT_VERSION,
      exportDate: Date.now(),
      bookmarks,
      collections,
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Import bookmarks and collections from JSON format
   * Returns the parsed data after validation
   */
  static importFromJSON(jsonString: string): ExportData {
    try {
      const data = JSON.parse(jsonString);

      // Validate structure
      if (!data.bookmarks || !Array.isArray(data.bookmarks)) {
        throw new Error('Invalid import data: missing or invalid bookmarks array');
      }

      if (!data.collections || !Array.isArray(data.collections)) {
        throw new Error('Invalid import data: missing or invalid collections array');
      }

      // Validate each bookmark
      for (const bookmark of data.bookmarks) {
        this.validateBookmark(bookmark);
      }

      // Validate each collection
      for (const collection of data.collections) {
        this.validateCollection(collection);
      }

      return data as ExportData;
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('Invalid JSON format');
      }
      throw error;
    }
  }

  /**
   * Merge imported bookmarks with existing bookmarks
   * Prevents duplicate URLs
   */
  static mergeBookmarks(
    existingBookmarks: Bookmark[],
    importedBookmarks: Bookmark[]
  ): Bookmark[] {
    const existingUrls = new Set(existingBookmarks.map(b => b.url.toLowerCase()));
    const merged = [...existingBookmarks];

    for (const bookmark of importedBookmarks) {
      // Skip duplicates based on URL (case-insensitive)
      if (!existingUrls.has(bookmark.url.toLowerCase())) {
        merged.push(bookmark);
        existingUrls.add(bookmark.url.toLowerCase());
      }
    }

    return merged;
  }

  /**
   * Merge imported collections with existing collections
   * Prevents duplicate names
   */
  static mergeCollections(
    existingCollections: Collection[],
    importedCollections: Collection[]
  ): Collection[] {
    const existingNames = new Set(
      existingCollections.map(c => c.name.toLowerCase())
    );
    const merged = [...existingCollections];

    for (const collection of importedCollections) {
      // Skip duplicates based on name (case-insensitive)
      if (!existingNames.has(collection.name.toLowerCase())) {
        merged.push(collection);
        existingNames.add(collection.name.toLowerCase());
      }
    }

    return merged;
  }

  /**
   * Export bookmarks to browser bookmark format (HTML)
   * Compatible with Netscape Bookmark File Format
   */
  static exportToBrowserFormat(
    bookmarks: Bookmark[],
    collections: Collection[]
  ): string {
    const collectionMap = new Map(collections.map(c => [c.id, c]));
    
    let html = '<!DOCTYPE NETSCAPE-Bookmark-file-1>\n';
    html += '<!-- This is an automatically generated file.\n';
    html += '     It will be read and overwritten.\n';
    html += '     DO NOT EDIT! -->\n';
    html += '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n';
    html += '<TITLE>Bookmarks</TITLE>\n';
    html += '<H1>Bookmarks</H1>\n';
    html += '<DL><p>\n';

    // Group bookmarks by collection
    const bookmarksByCollection = new Map<string, Bookmark[]>();
    for (const bookmark of bookmarks) {
      const collectionId = bookmark.collectionId;
      if (!bookmarksByCollection.has(collectionId)) {
        bookmarksByCollection.set(collectionId, []);
      }
      bookmarksByCollection.get(collectionId)!.push(bookmark);
    }

    // Export each collection as a folder
    for (const [collectionId, collectionBookmarks] of bookmarksByCollection) {
      const collection = collectionMap.get(collectionId);
      const collectionName = collection?.name || 'Uncategorized';
      const addDate = collection?.createdAt 
        ? Math.floor(collection.createdAt / 1000) 
        : Math.floor(Date.now() / 1000);

      html += `    <DT><H3 ADD_DATE="${addDate}">${this.escapeHtml(collectionName)}</H3>\n`;
      html += '    <DL><p>\n';

      // Export bookmarks in this collection
      for (const bookmark of collectionBookmarks) {
        const addDateSec = Math.floor(bookmark.createdAt / 1000);
        const iconAttr = bookmark.favicon ? ` ICON="${this.escapeHtml(bookmark.favicon)}"` : '';
        
        html += `        <DT><A HREF="${this.escapeHtml(bookmark.url)}" ADD_DATE="${addDateSec}"${iconAttr}>${this.escapeHtml(bookmark.title)}</A>\n`;
      }

      html += '    </DL><p>\n';
    }

    html += '</DL><p>\n';

    return html;
  }

  /**
   * Validate bookmark structure
   */
  private static validateBookmark(bookmark: any): void {
    if (!bookmark.id || typeof bookmark.id !== 'string') {
      throw new Error('Invalid bookmark: missing or invalid id');
    }

    if (!bookmark.url || typeof bookmark.url !== 'string') {
      throw new Error('Invalid bookmark: missing or invalid url');
    }

    if (!isValidURL(bookmark.url)) {
      throw new Error(`Invalid bookmark: invalid URL format for ${bookmark.url}`);
    }

    if (!bookmark.title || typeof bookmark.title !== 'string') {
      throw new Error('Invalid bookmark: missing or invalid title');
    }

    if (!bookmark.collectionId || typeof bookmark.collectionId !== 'string') {
      throw new Error('Invalid bookmark: missing or invalid collectionId');
    }

    if (typeof bookmark.visitCount !== 'number') {
      throw new Error('Invalid bookmark: missing or invalid visitCount');
    }

    if (typeof bookmark.createdAt !== 'number') {
      throw new Error('Invalid bookmark: missing or invalid createdAt');
    }

    if (typeof bookmark.updatedAt !== 'number') {
      throw new Error('Invalid bookmark: missing or invalid updatedAt');
    }

    if (typeof bookmark.order !== 'number') {
      throw new Error('Invalid bookmark: missing or invalid order');
    }
  }

  /**
   * Validate collection structure
   */
  private static validateCollection(collection: any): void {
    if (!collection.id || typeof collection.id !== 'string') {
      throw new Error('Invalid collection: missing or invalid id');
    }

    if (!collection.name || typeof collection.name !== 'string') {
      throw new Error('Invalid collection: missing or invalid name');
    }

    if (typeof collection.order !== 'number') {
      throw new Error('Invalid collection: missing or invalid order');
    }

    if (typeof collection.createdAt !== 'number') {
      throw new Error('Invalid collection: missing or invalid createdAt');
    }

    if (typeof collection.updatedAt !== 'number') {
      throw new Error('Invalid collection: missing or invalid updatedAt');
    }
  }

  /**
   * Escape HTML special characters
   */
  private static escapeHtml(text: string): string {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, char => map[char]);
  }
}
