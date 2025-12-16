import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import * as fc from 'fast-check';
import BookmarkCard from './BookmarkCard';
import type { Bookmark } from '../types';

// Generator for property-based testing
const bookmarkArbitrary = fc.record({
  id: fc.uuid(),
  url: fc.webUrl(),
  title: fc.string({ minLength: 1, maxLength: 100 }),
  favicon: fc.webUrl(),
  collectionId: fc.uuid(),
  notes: fc.option(fc.string({ maxLength: 500 })),
  tags: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 10 })),
  visitCount: fc.nat({ max: 10000 }),
  createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
  order: fc.nat({ max: 1000 }),
}) as fc.Arbitrary<Bookmark>;

describe('BookmarkCard Property-Based Tests', () => {
  afterEach(() => {
    cleanup();
  });

  // Feature: bookmark-tab-manager, Property 9: Bookmark display completeness
  describe('Property 9: Bookmark display completeness', () => {
    it('should display favicon, title, and URL for any bookmark', () => {
      fc.assert(
        fc.property(
          bookmarkArbitrary,
          (bookmark) => {
            // Mock handlers
            const mockOnEdit = vi.fn();
            const mockOnDelete = vi.fn();
            const mockOnClick = vi.fn();

            // Render the component
            const { container, unmount } = render(
              <BookmarkCard
                bookmark={bookmark}
                onEdit={mockOnEdit}
                onDelete={mockOnDelete}
                onClick={mockOnClick}
              />
            );

            try {
              // Query within the specific container
              const faviconElement = container.querySelector('[data-testid="bookmark-favicon"]') as HTMLImageElement;
              const titleElement = container.querySelector('[data-testid="bookmark-title"]') as HTMLElement;
              const urlElement = container.querySelector('[data-testid="bookmark-url"]') as HTMLElement;

              // Verify all elements are present
              expect(faviconElement).not.toBeNull();
              expect(titleElement).not.toBeNull();
              expect(urlElement).not.toBeNull();

              // Verify favicon src
              expect(faviconElement?.getAttribute('src')).toBe(bookmark.favicon);

              // Verify title content
              expect(titleElement?.textContent).toBe(bookmark.title);

              // Verify URL content
              expect(urlElement?.textContent).toBe(bookmark.url);
            } finally {
              // Clean up after each iteration
              unmount();
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should render all required bookmark information regardless of optional fields', () => {
      fc.assert(
        fc.property(
          bookmarkArbitrary,
          (bookmark) => {
            // Mock handlers
            const mockOnEdit = vi.fn();
            const mockOnDelete = vi.fn();
            const mockOnClick = vi.fn();

            // Render the component
            const { container, unmount } = render(
              <BookmarkCard
                bookmark={bookmark}
                onEdit={mockOnEdit}
                onDelete={mockOnDelete}
                onClick={mockOnClick}
              />
            );

            try {
              // Query within the specific container
              const faviconElement = container.querySelector('[data-testid="bookmark-favicon"]') as HTMLImageElement;
              const titleElement = container.querySelector('[data-testid="bookmark-title"]') as HTMLElement;
              const urlElement = container.querySelector('[data-testid="bookmark-url"]') as HTMLElement;

              // Verify all three are present
              expect(faviconElement).not.toBeNull();
              expect(titleElement).not.toBeNull();
              expect(urlElement).not.toBeNull();

              // Verify they contain the correct data
              expect(faviconElement?.getAttribute('src')).toBe(bookmark.favicon);
              expect(titleElement?.textContent).toBe(bookmark.title);
              expect(urlElement?.textContent).toBe(bookmark.url);
            } finally {
              // Clean up after each iteration
              unmount();
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain display completeness even with edge case values', () => {
      // Test with edge cases: very long URLs, special characters, etc.
      const edgeCaseBookmarkArbitrary = fc.record({
        id: fc.uuid(),
        url: fc.oneof(
          fc.webUrl(),
          fc.constant('https://example.com/' + 'a'.repeat(500)), // Very long URL
          fc.constant('https://example.com/?query=<script>alert(1)</script>'), // Special chars
          fc.constant('https://example.com/path?param=value&other=123#fragment')
        ),
        title: fc.oneof(
          fc.string({ minLength: 1, maxLength: 100 }),
          fc.constant('Title with <special> & "characters"'),
          fc.constant('A'.repeat(200)), // Very long title
          fc.constant('Title\nwith\nnewlines')
        ),
        favicon: fc.webUrl(),
        collectionId: fc.uuid(),
        notes: fc.option(fc.string({ maxLength: 500 })),
        tags: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 10 })),
        visitCount: fc.nat({ max: 10000 }),
        createdAt: fc.integer({ min: 1000000000000, max: Date.now() }),
        updatedAt: fc.integer({ min: 1000000000000, max: Date.now() }),
        order: fc.nat({ max: 1000 }),
      }) as fc.Arbitrary<Bookmark>;

      fc.assert(
        fc.property(
          edgeCaseBookmarkArbitrary,
          (bookmark) => {
            // Mock handlers
            const mockOnEdit = vi.fn();
            const mockOnDelete = vi.fn();
            const mockOnClick = vi.fn();

            // Render the component
            const { container, unmount } = render(
              <BookmarkCard
                bookmark={bookmark}
                onEdit={mockOnEdit}
                onDelete={mockOnDelete}
                onClick={mockOnClick}
              />
            );

            try {
              // Query within the specific container
              const faviconElement = container.querySelector('[data-testid="bookmark-favicon"]') as HTMLImageElement;
              const titleElement = container.querySelector('[data-testid="bookmark-title"]') as HTMLElement;
              const urlElement = container.querySelector('[data-testid="bookmark-url"]') as HTMLElement;

              // All three essential elements must be present
              expect(faviconElement).not.toBeNull();
              expect(titleElement).not.toBeNull();
              expect(urlElement).not.toBeNull();

              // Verify content is present (even if truncated or escaped)
              expect(faviconElement?.getAttribute('src')).toBeTruthy();
              expect(titleElement?.textContent).toBeTruthy();
              expect(urlElement?.textContent).toBeTruthy();
            } finally {
              // Clean up after each iteration
              unmount();
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
