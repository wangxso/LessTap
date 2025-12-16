/**
 * Example usage of the Search component
 * 
 * This file demonstrates how to integrate the Search component
 * into your application.
 */

import { useState } from 'react';
import { Search } from './index';
import { filterBookmarks } from '../services/search-service';
import type { Bookmark, SearchEngine } from '../types';

export function SearchExample() {
  const [bookmarks] = useState<Bookmark[]>([
    // Your bookmarks here
  ]);
  const [filteredBookmarks, setFilteredBookmarks] = useState<Bookmark[]>(bookmarks);
  const [searchEngine, setSearchEngine] = useState<SearchEngine>('google');

  const handleSearch = (query: string) => {
    const results = filterBookmarks(bookmarks, query);
    setFilteredBookmarks(results);
  };

  const handleSearchEngineChange = (engine: SearchEngine) => {
    setSearchEngine(engine);
    console.log('Search engine changed to:', engine);
  };

  return (
    <div className="p-4">
      <Search 
        onSearch={handleSearch}
        searchEngine={searchEngine}
        onSearchEngineChange={handleSearchEngineChange}
        debounceMs={300}
      />
      
      <div className="mt-4">
        {filteredBookmarks.length === 0 ? (
          <p className="text-gray-500 text-center">No bookmarks found</p>
        ) : (
          <div className="grid gap-2">
            {filteredBookmarks.map(bookmark => (
              <div key={bookmark.id} className="p-2 border rounded">
                {bookmark.title}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
