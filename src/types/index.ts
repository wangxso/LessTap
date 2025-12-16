// Core data models for the bookmark tab manager extension

export interface Bookmark {
  id: string;                    // Unique identifier (UUID)
  url: string;                   // Website URL
  title: string;                 // Bookmark title
  favicon: string;               // Website icon URL
  collectionId: string;          // Collection reference
  notes?: string;                // User notes
  tags?: string[];               // Tags
  visitCount: number;            // Visit counter
  createdAt: number;             // Creation timestamp
  updatedAt: number;             // Update timestamp
  order: number;                 // Sort order
}

export interface Collection {
  id: string;                    // Unique identifier (UUID)
  name: string;                  // Collection name
  color?: string;                // Theme color
  icon?: string;                 // Icon
  order: number;                 // Sort order
  createdAt: number;             // Creation timestamp
  updatedAt: number;             // Update timestamp
}

export type SearchEngine = 'google' | 'bing' | 'baidu';

export interface Settings {
  theme: 'light' | 'dark' | 'auto';           // Theme mode
  layout: 'grid' | 'list' | 'compact';        // Layout style
  gridColumns: number;                         // Grid columns (2-6)
  showFavicons: boolean;                       // Show icons
  showRecentSection: boolean;                  // Show recent bookmarks
  showFrequentSection: boolean;                // Show frequent bookmarks
  recentCount: number;                         // Recent bookmark count
  frequentCount: number;                       // Frequent bookmark count
  searchPlaceholder: string;                   // Search placeholder
  enableBingWallpaper?: boolean;               // Enable Bing daily wallpaper
  searchEngine?: SearchEngine;                 // Default search engine
  backgroundImage?: string;                    // Background image URL
  customCSS?: string;                          // Custom CSS
}

export type MessageType = 
  | 'GET_BOOKMARKS'
  | 'SAVE_BOOKMARK'
  | 'UPDATE_BOOKMARK'
  | 'DELETE_BOOKMARK'
  | 'GET_COLLECTIONS'
  | 'SAVE_COLLECTION'
  | 'UPDATE_COLLECTION'
  | 'DELETE_COLLECTION'
  | 'GET_SETTINGS'
  | 'SAVE_SETTINGS'
  | 'EXPORT_DATA'
  | 'IMPORT_DATA';

export interface Message {
  type: MessageType;
  payload?: any;
}
