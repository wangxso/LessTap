import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { ImportExportService } from './import-export-service';
import type { Bookmark, Collection } from '../types';

/**
 * Generators for property-based testing
 */

// Generate valid URL
const urlArbitrary = fc.webUrl({ withFragments: true, withQueryParameters: true });

// Generate valid bookmark
const bookmarkArbitrary: fc.Arbitrary<Bookmark> = fc.record({
  id: fc.uuid(),
  url: urlArbitrary,
  title: fc.string({ minLength: 1, maxLength: 200 }),
  favicon: fc.oneof(
    fc.constant(''),
    fc.webUrl()
  ),
  collectionId: fc.uuid(),
  notes: fc.option(fc.string({ maxLength: 500 }), { nil: undefined }),
  tags: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 10 }), { nil: undefined }),
  visitCount: fc.nat({ max: 10000 }),
  createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  order: fc.nat({ max: 1000 }),
});

// Generate valid collection
const collectionArbitrary: fc.Arbitrary<Collection> = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  color: fc.option(fc.hexaString({ minLength: 6, maxLength: 6 }).map(s => `#${s}`), { nil: undefined }),
  icon: fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }),
  order: fc.nat({ max: 1000 }),
  createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
});

describe('ImportExportService Property Tests', () => {
  /**
   * Feature: bookmark-tab-manager, Property 15: Export-import round-trip
   * Validates: Requirements 6.1, 6.2
   * 
   * For any set of bookmarks and collections, exporting to JSON then importing
   * should result in an equivalent data set
   */
  it('Property 15: Export-import round-trip preserves data', () => {
    fc.assert(
      fc.property(
        fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
        fc.array(collectionArbitrary, { minLength: 0, maxLength: 20 }),
        (bookmarks, collections) => {
          // Export to JSON
          const jsonString = ImportExportService.exportToJSON(bookmarks, collections);

          // Import from JSON
          const imported = ImportExportService.importFromJSON(jsonString);

          // Verify bookmarks are preserved
          expect(imported.bookmarks).toHaveLength(bookmarks.length);
          expect(imported.bookmarks).toEqual(bookmarks);

          // Verify collections are preserved
          expect(imported.collections).toHaveLength(collections.length);
          expect(imported.collections).toEqual(collections);

          // Verify metadata exists
          expect(imported.version).toBeDefined();
          expect(imported.exportDate).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: bookmark-tab-manager, Property 16: Import merge without duplicates
   * Validates: Requirements 6.3
   * 
   * For any existing bookmark set and imported bookmark set with overlapping URLs,
   * the merged result should contain no duplicate URLs
   */
  it('Property 16: Import merge prevents duplicate URLs', () => {
    fc.assert(
      fc.property(
        fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 30 }),
        fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 30 }),
        (existingBookmarks, importedBookmarks) => {
          // Merge bookmarks
          const merged = ImportExportService.mergeBookmarks(existingBookmarks, importedBookmarks);

          // Extract all URLs (case-insensitive)
          const urls = merged.map(b => b.url.toLowerCase());

          // Verify no duplicates
          const uniqueUrls = new Set(urls);
          expect(urls.length).toBe(uniqueUrls.size);

          // Verify all existing bookmarks are present
          for (const bookmark of existingBookmarks) {
            expect(merged.some(b => b.url.toLowerCase() === bookmark.url.toLowerCase())).toBe(true);
          }

          // Verify merged count is correct
          const existingUrls = new Set(existingBookmarks.map(b => b.url.toLowerCase()));
          const newBookmarks = importedBookmarks.filter(
            b => !existingUrls.has(b.url.toLowerCase())
          );
          expect(merged.length).toBe(existingBookmarks.length + newBookmarks.length);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: bookmark-tab-manager, Property 17: Browser bookmark format compatibility
   * Validates: Requirements 6.5
   * 
   * For any exported bookmark data, the format should be parseable as valid HTML
   * and contain all bookmark information
   */
  it('Property 17: Browser format export is valid HTML with bookmark data', () => {
    fc.assert(
      fc.property(
        fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 30 }),
        fc.array(collectionArbitrary, { minLength: 1, maxLength: 10 }),
        (bookmarks, collections) => {
          // Ensure bookmarks reference valid collections
          const collectionIds = collections.map(c => c.id);
          const validBookmarks = bookmarks.map(b => ({
            ...b,
            collectionId: collectionIds[Math.floor(Math.random() * collectionIds.length)],
          }));

          // Export to browser format
          const html = ImportExportService.exportToBrowserFormat(validBookmarks, collections);

          // Verify HTML structure
          expect(html).toContain('<!DOCTYPE NETSCAPE-Bookmark-file-1>');
          expect(html).toContain('<TITLE>Bookmarks</TITLE>');
          expect(html).toContain('<H1>Bookmarks</H1>');

          // Verify all bookmarks are present in HTML (URLs should be in HREF attributes, possibly escaped)
          for (const bookmark of validBookmarks) {
            // URL should appear in HREF attribute (with HTML escaping)
            const escapedUrl = bookmark.url
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
            expect(html).toContain(`HREF="${escapedUrl}"`);
          }

          // Verify collections with bookmarks are present as folders (names may be escaped)
          const collectionsWithBookmarks = collections.filter(c =>
            validBookmarks.some(b => b.collectionId === c.id)
          );
          for (const collection of collectionsWithBookmarks) {
            // Collection name should appear in H3 tags (possibly escaped)
            const escapedName = collection.name
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
            expect(html).toContain(escapedName);
          }

          // Verify HTML special characters are properly escaped
          // Check that dangerous characters in titles are escaped
          const titlesWithSpecialChars = validBookmarks.filter(b => 
            b.title.includes('&') || b.title.includes('<') || b.title.includes('>') || 
            b.title.includes('"') || b.title.includes("'")
          );
          for (const bookmark of titlesWithSpecialChars) {
            // Escaped version should be present
            const escapedTitle = bookmark.title
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
            expect(html).toContain(escapedTitle);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Additional property: Collection merge prevents adding duplicate names from import
   */
  it('Property: Collection merge prevents adding duplicate names from import', () => {
    fc.assert(
      fc.property(
        fc.array(collectionArbitrary, { minLength: 1, maxLength: 20 }),
        fc.array(collectionArbitrary, { minLength: 1, maxLength: 20 }),
        (existingCollections, importedCollections) => {
          // Merge collections
          const merged = ImportExportService.mergeCollections(existingCollections, importedCollections);

          // All existing collections should be present
          expect(merged.length).toBeGreaterThanOrEqual(existingCollections.length);

          // Verify all existing collections are present (preserving duplicates if any)
          for (const collection of existingCollections) {
            expect(merged.some(c => c.id === collection.id)).toBe(true);
          }

          // Verify that imported collections with names matching existing ones are NOT added
          const existingNames = new Set(existingCollections.map(c => c.name.toLowerCase()));
          for (const importedCollection of importedCollections) {
            if (existingNames.has(importedCollection.name.toLowerCase())) {
              // This imported collection should NOT be in merged (beyond existing ones)
              const countInMerged = merged.filter(c => c.id === importedCollection.id).length;
              const countInExisting = existingCollections.filter(c => c.id === importedCollection.id).length;
              expect(countInMerged).toBe(countInExisting);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Additional property: Import validation rejects invalid data
   */
  it('Property: Import validation rejects invalid JSON structure', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant('not json'),
          fc.constant('{"invalid": "structure"}'),
          fc.constant('{"bookmarks": "not an array"}'),
          fc.constant('{"bookmarks": [], "collections": "not an array"}'),
        ),
        (invalidJson) => {
          expect(() => {
            ImportExportService.importFromJSON(invalidJson);
          }).toThrow();
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Additional property: Import validation rejects bookmarks with invalid URLs
   */
  it('Property: Import validation rejects invalid bookmark URLs', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 100 }).filter(s => {
          // Filter out valid URLs
          try {
            new URL(s);
            return false;
          } catch {
            return true;
          }
        }),
        (invalidUrl) => {
          const invalidData = {
            version: '1.0.0',
            exportDate: Date.now(),
            bookmarks: [{
              id: 'test-id',
              url: invalidUrl,
              title: 'Test',
              favicon: '',
              collectionId: 'test-collection',
              visitCount: 0,
              createdAt: Date.now(),
              updatedAt: Date.now(),
              order: 0,
            }],
            collections: [],
          };

          expect(() => {
            ImportExportService.importFromJSON(JSON.stringify(invalidData));
          }).toThrow();
        }
      ),
      { numRuns: 50 }
    );
  });
});
