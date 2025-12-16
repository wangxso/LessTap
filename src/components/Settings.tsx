import { useState, useEffect } from 'react';
import type { Settings as SettingsType, Bookmark, Collection } from '../types';
import ImportExport from './ImportExport';

interface SettingsProps {
  settings: SettingsType;
  onUpdateSettings: (settings: SettingsType) => void;
  bookmarks?: Bookmark[];
  collections?: Collection[];
  onImportComplete?: (bookmarks: Bookmark[], collections: Collection[]) => Promise<void>;
}

export default function Settings({ 
  settings, 
  onUpdateSettings,
  bookmarks = [],
  collections = [],
  onImportComplete
}: SettingsProps) {
  const [localSettings, setLocalSettings] = useState<SettingsType>(settings);

  // Update local state when settings prop changes
  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleChange = <K extends keyof SettingsType>(
    key: K,
    value: SettingsType[K]
  ) => {
    const updatedSettings = { ...localSettings, [key]: value };
    setLocalSettings(updatedSettings);
    onUpdateSettings(updatedSettings);
  };

  return (
    <div className="settings-container p-6 max-w-2xl mx-auto">
      <h2 id="settings-title" className="text-2xl font-bold mb-6">Settings</h2>

      {/* Theme Selector - iOS Style */}
      <div className="setting-group mb-6" role="group" aria-labelledby="theme-label">
        <label id="theme-label" className="block text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">
          Theme
        </label>
        <div className="flex gap-3">
          {(['light', 'dark', 'auto'] as const).map((theme) => (
            <button
              key={theme}
              onClick={() => handleChange('theme', theme)}
              className={`flex-1 px-5 py-3 rounded-xl font-medium transition-all duration-300 ${
                localSettings.theme === theme
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30 scale-105'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 hover:scale-105 active:scale-95'
              }`}
              data-testid={`theme-${theme}`}
            >
              {theme.charAt(0).toUpperCase() + theme.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Layout Selector - iOS Style */}
      <div className="setting-group mb-6" role="group" aria-labelledby="layout-label">
        <label id="layout-label" className="block text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">
          Layout
        </label>
        <div className="flex gap-3">
          {(['grid', 'list', 'compact'] as const).map((layout) => (
            <button
              key={layout}
              onClick={() => handleChange('layout', layout)}
              className={`flex-1 px-5 py-3 rounded-xl font-medium transition-all duration-300 ${
                localSettings.layout === layout
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30 scale-105'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 hover:scale-105 active:scale-95'
              }`}
              data-testid={`layout-${layout}`}
            >
              {layout.charAt(0).toUpperCase() + layout.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Columns Slider */}
      <div className="setting-group mb-6">
        <label htmlFor="grid-columns-slider" className="block text-sm font-medium mb-2">
          Grid Columns: {localSettings.gridColumns}
        </label>
        <input
          id="grid-columns-slider"
          type="range"
          min="2"
          max="6"
          value={localSettings.gridColumns}
          onChange={(e) => handleChange('gridColumns', parseInt(e.target.value))}
          className="w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-valuemin={2}
          aria-valuemax={6}
          aria-valuenow={localSettings.gridColumns}
          aria-label={`Grid columns: ${localSettings.gridColumns}`}
          data-testid="grid-columns-slider"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>2</span>
          <span>6</span>
        </div>
      </div>

      {/* Recent Section Toggle */}
      <div className="setting-group mb-4">
        <label htmlFor="show-recent-toggle" className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium">Show Recent Section</span>
          <input
            id="show-recent-toggle"
            type="checkbox"
            checked={localSettings.showRecentSection}
            onChange={(e) => handleChange('showRecentSection', e.target.checked)}
            className="w-5 h-5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-label="Toggle recent bookmarks section"
            data-testid="show-recent-toggle"
          />
        </label>
      </div>

      {/* Frequent Section Toggle */}
      <div className="setting-group mb-4">
        <label htmlFor="show-frequent-toggle" className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium">Show Frequent Section</span>
          <input
            id="show-frequent-toggle"
            type="checkbox"
            checked={localSettings.showFrequentSection}
            onChange={(e) => handleChange('showFrequentSection', e.target.checked)}
            className="w-5 h-5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-label="Toggle frequently visited bookmarks section"
            data-testid="show-frequent-toggle"
          />
        </label>
      </div>

      {/* Show Favicons Toggle */}
      <div className="setting-group mb-4">
        <label htmlFor="show-favicons-toggle" className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium">Show Favicons</span>
          <input
            id="show-favicons-toggle"
            type="checkbox"
            checked={localSettings.showFavicons}
            onChange={(e) => handleChange('showFavicons', e.target.checked)}
            className="w-5 h-5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-label="Toggle favicon display"
            data-testid="show-favicons-toggle"
          />
        </label>
      </div>

      {/* Search Engine Selector - iOS Style */}
      <div className="setting-group mb-6" role="group" aria-labelledby="search-engine-label">
        <label id="search-engine-label" className="block text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">
          Default Search Engine
        </label>
        <div className="flex gap-3">
          {(['google', 'bing', 'baidu'] as const).map((engine) => (
            <button
              key={engine}
              onClick={() => handleChange('searchEngine', engine)}
              className={`flex-1 px-5 py-3 rounded-xl font-medium transition-all duration-300 ${
                (localSettings.searchEngine || 'google') === engine
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30 scale-105'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 hover:scale-105 active:scale-95'
              }`}
              data-testid={`search-engine-${engine}`}
            >
              {engine === 'google' && 'Google'}
              {engine === 'bing' && 'Bing'}
              {engine === 'baidu' && '百度'}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
          Press Enter in the search box to search the web
        </p>
      </div>

      {/* Enable Bing Wallpaper Toggle */}
      <div className="setting-group mb-4">
        <label htmlFor="enable-bing-wallpaper-toggle" className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium">Enable Bing Daily Wallpaper</span>
          <input
            id="enable-bing-wallpaper-toggle"
            type="checkbox"
            checked={localSettings.enableBingWallpaper !== false}
            onChange={(e) => handleChange('enableBingWallpaper', e.target.checked)}
            className="w-5 h-5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            aria-label="Toggle Bing daily wallpaper background"
            data-testid="enable-bing-wallpaper-toggle"
          />
        </label>
        <p className="text-xs text-gray-500 mt-1">
          Display Bing's daily wallpaper as the background image
        </p>
      </div>

      {/* Import/Export Section */}
      {onImportComplete && (
        <div className="mt-8 pt-6 border-t border-gray-200">
          <ImportExport
            bookmarks={bookmarks}
            collections={collections}
            onImportComplete={onImportComplete}
          />
        </div>
      )}
    </div>
  );
}
