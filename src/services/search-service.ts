import { Bookmark } from '../types';

/**
 * Search and filter service for bookmarks
 */

/**
 * Filters bookmarks based on a search query
 * Performs case-insensitive matching on title and URL
 * 
 * @param bookmarks - Array of bookmarks to search
 * @param query - Search query string
 * @returns Filtered array of bookmarks matching the query
 */
export function filterBookmarks(bookmarks: Bookmark[], query: string): Bookmark[] {
  if (!query || query.trim() === '') {
    return bookmarks;
  }

  const normalizedQuery = query.toLowerCase().trim();

  return bookmarks.filter(bookmark => {
    const titleMatch = bookmark.title.toLowerCase().includes(normalizedQuery);
    const urlMatch = bookmark.url.toLowerCase().includes(normalizedQuery);
    return titleMatch || urlMatch;
  });
}

/**
 * Highlights matching text in a string by wrapping it with HTML mark tags
 * 
 * @param text - The text to search and highlight in
 * @param query - The search query to highlight
 * @returns Text with matching portions wrapped in <mark> tags
 */
export function highlightMatches(text: string, query: string): string {
  if (!query || query.trim() === '') {
    return text;
  }

  const normalizedQuery = query.trim();
  
  // Escape special regex characters in the query
  const escapedQuery = normalizedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  
  // Create a case-insensitive regex with global flag
  const regex = new RegExp(`(${escapedQuery})`, 'gi');
  
  // Replace all matches with highlighted version
  return text.replace(regex, '<mark>$1</mark>');
}
