import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { filterBookmarks, highlightMatches } from './search-service';
import { Bookmark } from '../types';

/**
 * Property-based tests for search service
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

describe('Search Service - Property Tests', () => {
  describe('filterBookmarks', () => {
    // Feature: bookmark-tab-manager, Property 11: Search filtering correctness
    // Validates: Requirements 4.1, 4.5
    it('should only return bookmarks where query appears in title or URL (case-insensitive)', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          fc.string({ minLength: 1, maxLength: 20 }),
          (bookmarks, query) => {
            const results = filterBookmarks(bookmarks, query);
            const normalizedQuery = query.toLowerCase().trim();

            // All results must contain the query in title or URL
            return results.every(bookmark => {
              const titleMatch = bookmark.title.toLowerCase().includes(normalizedQuery);
              const urlMatch = bookmark.url.toLowerCase().includes(normalizedQuery);
              return titleMatch || urlMatch;
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return all bookmarks when query is empty', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          (bookmarks) => {
            const emptyQueries = ['', '   ', '\t', '\n'];
            
            return emptyQueries.every(query => {
              const results = filterBookmarks(bookmarks, query);
              return results.length === bookmarks.length;
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not return bookmarks that do not match the query', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 0, maxLength: 50 }),
          fc.string({ minLength: 1, maxLength: 20 }),
          (bookmarks, query) => {
            const results = filterBookmarks(bookmarks, query);
            const normalizedQuery = query.toLowerCase().trim();
            
            // Check that excluded bookmarks truly don't match
            const excluded = bookmarks.filter(b => !results.includes(b));
            
            return excluded.every(bookmark => {
              const titleMatch = bookmark.title.toLowerCase().includes(normalizedQuery);
              const urlMatch = bookmark.url.toLowerCase().includes(normalizedQuery);
              return !titleMatch && !urlMatch;
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should be case-insensitive', () => {
      fc.assert(
        fc.property(
          fc.array(bookmarkArbitrary, { minLength: 1, maxLength: 20 }),
          fc.string({ minLength: 1, maxLength: 20 }),
          (bookmarks, query) => {
            const lowerResults = filterBookmarks(bookmarks, query.toLowerCase());
            const upperResults = filterBookmarks(bookmarks, query.toUpperCase());
            const mixedResults = filterBookmarks(bookmarks, query);
            
            // All three should return the same results
            return lowerResults.length === upperResults.length &&
                   upperResults.length === mixedResults.length;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('highlightMatches', () => {
    // Feature: bookmark-tab-manager, Property 12: Search highlight accuracy
    // Validates: Requirements 4.2
    it('should wrap all occurrences of query text with <mark> tags', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 10, maxLength: 100 }),
          fc.string({ minLength: 1, maxLength: 10 }),
          (text, query) => {
            // Skip if query is empty after trimming (our implementation trims)
            const trimmedQuery = query.trim();
            if (trimmedQuery === '') {
              return true;
            }

            // Skip if query is not in text
            if (!text.toLowerCase().includes(trimmedQuery.toLowerCase())) {
              return true;
            }

            const highlighted = highlightMatches(text, query);
            
            // Count occurrences in original text (case-insensitive)
            const regex = new RegExp(trimmedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
            const originalMatches = text.match(regex);
            const originalCount = originalMatches ? originalMatches.length : 0;
            
            // Count <mark> tags in highlighted text
            const markCount = (highlighted.match(/<mark>/g) || []).length;
            
            // Should have same number of highlights as matches
            return markCount === originalCount;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return original text when query is empty', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 0, maxLength: 100 }),
          (text) => {
            const emptyQueries = ['', '   ', '\t'];
            
            return emptyQueries.every(query => {
              const result = highlightMatches(text, query);
              return result === text;
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve the original text content', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 100 }),
          fc.string({ minLength: 1, maxLength: 10 }),
          (text, query) => {
            const highlighted = highlightMatches(text, query);
            
            // Remove all <mark> and </mark> tags
            const cleaned = highlighted.replace(/<\/?mark>/g, '');
            
            // Should equal original text
            return cleaned === text;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle special regex characters in query', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\'),
          (specialChar) => {
            const text = `Hello ${specialChar} World`;
            const highlighted = highlightMatches(text, specialChar);
            
            // Should contain the highlighted special character
            return highlighted.includes(`<mark>${specialChar}</mark>`);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should be case-insensitive', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 10, maxLength: 100 }),
          fc.string({ minLength: 1, maxLength: 10 }),
          (text, query) => {
            // Skip if query is not in text
            if (!text.toLowerCase().includes(query.toLowerCase())) {
              return true;
            }

            const lowerHighlight = highlightMatches(text, query.toLowerCase());
            const upperHighlight = highlightMatches(text, query.toUpperCase());
            
            // Count marks in both
            const lowerMarkCount = (lowerHighlight.match(/<mark>/g) || []).length;
            const upperMarkCount = (upperHighlight.match(/<mark>/g) || []).length;
            
            // Should have same number of highlights regardless of case
            return lowerMarkCount === upperMarkCount;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
