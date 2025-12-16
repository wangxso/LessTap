import { Bookmark } from '../types';

/**
 * Sorting and grouping service for bookmarks
 */

/**
 * Sort bookmarks by creation date (most recent first)
 * Used for the "Recent" section
 * 
 * @param bookmarks - Array of bookmarks to sort
 * @param count - Number of recent bookmarks to return (optional)
 * @returns Sorted array of bookmarks by createdAt in descending order
 */
export function sortByRecent(bookmarks: Bookmark[], count?: number): Bookmark[] {
  const sorted = [...bookmarks].sort((a, b) => b.createdAt - a.createdAt);
  return count !== undefined ? sorted.slice(0, count) : sorted;
}

/**
 * Sort bookmarks by visit count (most frequent first)
 * Used for the "Frequently Visited" section
 * 
 * @param bookmarks - Array of bookmarks to sort
 * @param count - Number of frequent bookmarks to return (optional)
 * @returns Sorted array of bookmarks by visitCount in descending order
 */
export function sortByFrequent(bookmarks: Bookmark[], count?: number): Bookmark[] {
  const sorted = [...bookmarks].sort((a, b) => b.visitCount - a.visitCount);
  return count !== undefined ? sorted.slice(0, count) : sorted;
}

/**
 * Group bookmarks by their collection ID
 * Returns a map where keys are collection IDs and values are arrays of bookmarks
 * 
 * @param bookmarks - Array of bookmarks to group
 * @returns Map of collectionId to array of bookmarks
 */
export function groupByCollection(bookmarks: Bookmark[]): Map<string, Bookmark[]> {
  const grouped = new Map<string, Bookmark[]>();
  
  for (const bookmark of bookmarks) {
    const collectionId = bookmark.collectionId;
    
    if (!grouped.has(collectionId)) {
      grouped.set(collectionId, []);
    }
    
    grouped.get(collectionId)!.push(bookmark);
  }
  
  return grouped;
}
