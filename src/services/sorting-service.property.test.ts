import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { sortByRecent, sortByFrequent, groupByCollection } from './sorting-service';
import { Bookmark } from '../types';

/**
 * Property-based tests for sorting and grouping service
 */

// Generator for valid bookmarks
const bookmarkArbitrary = fc.record({
  id: fc.uuid(),
  url: fc.webUrl(),
  title: fc.string({ minLength: 1, maxLength: 100 }),
  favicon: fc.webUrl(),
  collectionId: fc.uuid(),
  notes: fc.option(fc.string({ maxLength: 500 })),
  tags: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 10 })),
  visitCount: fc.nat(),
  createdAt: fc.integer({ min: 0 }),
  updatedAt: fc.integer({ min: 0 }),
  order: fc.nat()
}) as fc.Arbitrary<Bookmark>;

describe('Sorting Service - Property Tests', () => {
  describe('sortByRecent', () => {
    // Feature: bookmark-tab-manager, Property 23: Recent bookmarks sorting
    // Validates: Requirements 9.1
    it('should return bookmarks sorted by createdAt in descending order', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          (bookmarks) => {
            const sorted = sortByRecent(bookmarks);
            
            // Check that array is sorted in descending order by createdAt
            for (let i = 0; i < sorted.length - 1; i++) {
              if (sorted[i].createdAt < sorted[i + 1].createdAt) {
                return false;
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return the N most recent bookmarks when count is specified', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 5, maxLength: 50 }),
          fc.integer({ min: 1, max: 10 }),
          (bookmarks, count) => {
            const sorted = sortByRecent(bookmarks, count);
            
            // Should return at most 'count' bookmarks
            if (sorted.length > count) {
              return false;
            }
            
            // Should return exactly 'count' if there are enough bookmarks
            if (bookmarks.length >= count && sorted.length !== count) {
              return false;
            }
            
            // All returned bookmarks should be sorted by createdAt descending
            for (let i = 0; i < sorted.length - 1; i++) {
              if (sorted[i].createdAt < sorted[i + 1].createdAt) {
                return false;
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not modify the original array', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 50 }),
          (bookmarks) => {
            const original = [...bookmarks];
            sortByRecent(bookmarks);
            
            // Original array should be unchanged
            return bookmarks.every((b, i) => b === original[i]);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should contain the same bookmarks as input', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          (bookmarks) => {
            const sorted = sortByRecent(bookmarks);
            
            // Should have same length
            if (sorted.length !== bookmarks.length) {
              return false;
            }
            
            // Every bookmark in input should be in output
            return bookmarks.every(b => sorted.includes(b));
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return the most recent bookmarks when count is specified', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 5, maxLength: 50 }),
          fc.integer({ min: 1, max: 10 }),
          (bookmarks, count) => {
            const sorted = sortByRecent(bookmarks, count);
            const allSorted = sortByRecent(bookmarks);
            
            // The returned bookmarks should be the first N from the fully sorted array
            return sorted.every((b, i) => b === allSorted[i]);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('sortByFrequent', () => {
    // Feature: bookmark-tab-manager, Property 25: Frequent bookmarks sorting
    // Validates: Requirements 9.3, 9.5
    it('should return bookmarks sorted by visitCount in descending order', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          (bookmarks) => {
            const sorted = sortByFrequent(bookmarks);
            
            // Check that array is sorted in descending order by visitCount
            for (let i = 0; i < sorted.length - 1; i++) {
              if (sorted[i].visitCount < sorted[i + 1].visitCount) {
                return false;
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return the N most frequent bookmarks when count is specified', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 5, maxLength: 50 }),
          fc.integer({ min: 1, max: 10 }),
          (bookmarks, count) => {
            const sorted = sortByFrequent(bookmarks, count);
            
            // Should return at most 'count' bookmarks
            if (sorted.length > count) {
              return false;
            }
            
            // Should return exactly 'count' if there are enough bookmarks
            if (bookmarks.length >= count && sorted.length !== count) {
              return false;
            }
            
            // All returned bookmarks should be sorted by visitCount descending
            for (let i = 0; i < sorted.length - 1; i++) {
              if (sorted[i].visitCount < sorted[i + 1].visitCount) {
                return false;
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not modify the original array', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 50 }),
          (bookmarks) => {
            const original = [...bookmarks];
            sortByFrequent(bookmarks);
            
            // Original array should be unchanged
            return bookmarks.every((b, i) => b === original[i]);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should contain the same bookmarks as input', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          (bookmarks) => {
            const sorted = sortByFrequent(bookmarks);
            
            // Should have same length
            if (sorted.length !== bookmarks.length) {
              return false;
            }
            
            // Every bookmark in input should be in output
            return bookmarks.every(b => sorted.includes(b));
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return the most frequent bookmarks when count is specified', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 5, maxLength: 50 }),
          fc.integer({ min: 1, max: 10 }),
          (bookmarks, count) => {
            const sorted = sortByFrequent(bookmarks, count);
            const allSorted = sortByFrequent(bookmarks);
            
            // The returned bookmarks should be the first N from the fully sorted array
            return sorted.every((b, i) => b === allSorted[i]);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('groupByCollection', () => {
    // Feature: bookmark-tab-manager, Property 10: Collection-based grouping
    // Validates: Requirements 3.5
    it('should group all bookmarks by their collectionId', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          (bookmarks) => {
            const grouped = groupByCollection(bookmarks);
            
            // Every bookmark should be in exactly one group
            let totalBookmarksInGroups = 0;
            for (const group of grouped.values()) {
              totalBookmarksInGroups += group.length;
            }
            
            return totalBookmarksInGroups === bookmarks.length;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should ensure all bookmarks in a group have the same collectionId', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          (bookmarks) => {
            const grouped = groupByCollection(bookmarks);
            
            // Check each group
            for (const [collectionId, group] of grouped.entries()) {
              // All bookmarks in this group should have this collectionId
              if (!group.every(b => b.collectionId === collectionId)) {
                return false;
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should create a group for each unique collectionId', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          (bookmarks) => {
            const grouped = groupByCollection(bookmarks);
            
            // Get unique collection IDs from bookmarks
            const uniqueCollectionIds = new Set(bookmarks.map(b => b.collectionId));
            
            // Number of groups should equal number of unique collection IDs
            return grouped.size === uniqueCollectionIds.size;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve all bookmarks without loss', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          (bookmarks) => {
            const grouped = groupByCollection(bookmarks);
            
            // Collect all bookmarks from all groups
            const allGroupedBookmarks: Bookmark[] = [];
            for (const group of grouped.values()) {
              allGroupedBookmarks.push(...group);
            }
            
            // Every original bookmark should be in the grouped result
            return bookmarks.every(b => allGroupedBookmarks.includes(b));
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle empty array', () => {
      fc.assert(
        fc.property(
          fc.constant([]),
          (bookmarks) => {
            const grouped = groupByCollection(bookmarks);
            return grouped.size === 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle bookmarks all in the same collection', () => {
      fc.assert(
        fc.property(
          fc.uuid(),
          fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 20 }),
          (collectionId, bookmarks) => {
            // Set all bookmarks to the same collection
            const sameCollectionBookmarks = bookmarks.map(b => ({
              ...b,
              collectionId
            }));
            
            const grouped = groupByCollection(sameCollectionBookmarks);
            
            // Should have exactly one group
            if (grouped.size !== 1) {
              return false;
            }
            
            // That group should contain all bookmarks
            const group = grouped.get(collectionId);
            return group !== undefined && group.length === bookmarks.length;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
