import { useState, useEffect, useRef, memo } from 'react';
import { performWebSearch, getSearchEngineConfig, getAllSearchEngines } from '../services/search-engine-service';
import type { SearchEngine } from '../types';

interface SearchProps {
  onSearch: (query: string) => void;
  debounceMs?: number;
  searchEngine?: SearchEngine;
  onSearchEngineChange?: (engine: SearchEngine) => void;
}

const Search = memo(function Search({
  onSearch,
  debounceMs = 300,
  searchEngine = 'google',
  onSearchEngineChange,
}: SearchProps) {
  const [inputValue, setInputValue] = useState('');
  const [showEngineMenu, setShowEngineMenu] = useState(false);
  const debounceTimerRef = useRef<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentEngine = getSearchEngineConfig(searchEngine);
  const allEngines = getAllSearchEngines();

  // Debounced search effect
  useEffect(() => {
    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new timer
    debounceTimerRef.current = setTimeout(() => {
      onSearch(inputValue);
    }, debounceMs);

    // Cleanup on unmount or when inputValue changes
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [inputValue, debounceMs, onSearch]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleClear = () => {
    setInputValue('');
    // onSearch will be called automatically via useEffect
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow Escape key to clear the search
    if (e.key === 'Escape') {
      handleClear();
    }
    // Enter key performs web search
    if (e.key === 'Enter' && inputValue.trim()) {
      e.preventDefault();
      performWebSearch(inputValue, searchEngine);
    }
  };

  const handleEngineSelect = (engine: SearchEngine) => {
    if (onSearchEngineChange) {
      onSearchEngineChange(engine);
    }
    setShowEngineMenu(false);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowEngineMenu(false);
      }
    };

    if (showEngineMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showEngineMenu]);

  return (
    <div className="relative w-full max-w-2xl mx-auto" data-testid="search-container">
      <div className="relative flex items-center gap-3">
        {/* Search Engine Selector - iOS Style */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowEngineMenu(!showEngineMenu)}
            className="group flex items-center gap-2 px-4 py-3.5 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 rounded-2xl hover:bg-white/90 dark:hover:bg-gray-800/90 hover:shadow-lg hover:scale-105 active:scale-95 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2"
            data-testid="search-engine-button"
            aria-label={`Current search engine: ${currentEngine.displayName}`}
            aria-expanded={showEngineMenu}
            aria-haspopup="true"
          >
            <span className="text-xl group-hover:scale-110 transition-transform duration-300">{currentEngine.icon}</span>
            <svg
              className={`w-4 h-4 text-gray-500 dark:text-gray-400 transition-all duration-300 ${
                showEngineMenu ? 'rotate-180' : ''
              } group-hover:text-blue-500`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {/* Engine Dropdown Menu - iOS Style */}
          {showEngineMenu && (
            <div
              className="absolute top-full left-0 mt-3 w-56 bg-white/95 dark:bg-gray-800/95 backdrop-blur-2xl border border-gray-200/50 dark:border-gray-700/50 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300"
              role="menu"
              aria-label="Select search engine"
            >
              {allEngines.map((engine, index) => (
                <button
                  key={engine.name}
                  onClick={() => handleEngineSelect(engine.name as SearchEngine)}
                  className={`w-full flex items-center gap-3 px-5 py-4 text-left transition-all duration-200 ${
                    index === 0 ? 'rounded-t-2xl' : ''
                  } ${
                    index === allEngines.length - 1 ? 'rounded-b-2xl' : ''
                  } ${
                    engine.name === searchEngine
                      ? 'bg-gradient-to-r from-blue-50 to-blue-100/50 dark:from-blue-900/30 dark:to-blue-800/20 text-blue-600 dark:text-blue-400 shadow-inner'
                      : 'text-gray-900 dark:text-white hover:bg-gray-100/80 dark:hover:bg-gray-700/50'
                  }`}
                  role="menuitem"
                  data-testid={`search-engine-${engine.name}`}
                >
                  <span className="text-2xl">{engine.icon}</span>
                  <span className="font-semibold text-base">{engine.displayName}</span>
                  {engine.name === searchEngine && (
                    <svg
                      className="w-5 h-5 ml-auto animate-in zoom-in duration-300"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search Input Container - iOS Style */}
        <div className="relative flex-1 group">
          {/* Search Icon */}
          <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg
              className="w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors duration-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>

          {/* Input Field - iOS Style */}
          <input
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={currentEngine.placeholder}
            className="w-full pl-12 pr-12 py-4 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 rounded-2xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2 focus:border-blue-500/50 focus:bg-white dark:focus:bg-gray-800 hover:shadow-lg transition-all duration-300 text-base"
            data-testid="search-input"
            aria-label={`Search with ${currentEngine.displayName}`}
          />

          {/* Clear Button - iOS Style */}
          {inputValue && (
            <button
              onClick={handleClear}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-gray-200/80 dark:bg-gray-700/80 hover:bg-gray-300 dark:hover:bg-gray-600 hover:scale-110 active:scale-90 transition-all duration-200"
              data-testid="search-clear-button"
              aria-label="Clear search"
              type="button"
            >
              <svg
                className="w-4 h-4 text-gray-600 dark:text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Search Hint - iOS Style */}
      {inputValue && (
        <div className="mt-3 text-sm text-gray-500 dark:text-gray-400 text-center animate-in fade-in slide-in-from-top-1 duration-300">
          Press <kbd className="px-3 py-1.5 bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm rounded-lg border border-gray-300/50 dark:border-gray-600/50 shadow-sm font-semibold">Enter</kbd> to search with {currentEngine.displayName}
        </div>
      )}
    </div>
  );
});

export default Search;
