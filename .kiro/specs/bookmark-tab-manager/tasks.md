# Implementation Plan

- [x] 1. Initialize project structure and configuration




  - Create Chrome extension project with Vite + React + TypeScript
  - Configure manifest.json with Manifest V3 format
  - Set up build scripts for extension packaging
  - Configure Tailwind CSS and CSS Modules
  - Set up Vitest and fast-check for testing
  - _Requirements: 10.1, 10.2_

- [x] 2. Implement core data models and utilities





  - Define TypeScript interfaces for Bookmark, Collection, Settings, and Message types
  - Create UUID generation utility
  - Implement URL validation function
  - Implement input sanitization function for XSS prevention
  - _Requirements: 1.2, 10.5_

- [x] 2.1 Write property test for URL validation


  - **Property 1: URL validation before storage**
  - **Validates: Requirements 1.2, 5.3**

- [x] 2.2 Write property test for XSS sanitization


  - **Property 27: XSS input sanitization**
  - **Validates: Requirements 10.5**

- [x] 3. Implement Storage Manager




  - Create StorageManager class with chrome.storage.sync API integration
  - Implement getAllBookmarks, saveBookmark, updateBookmark, deleteBookmark methods
  - Implement getAllCollections, saveCollection, updateCollection, deleteCollection methods
  - Implement getSettings and saveSettings methods
  - Add error handling for storage quota and sync failures
  - Implement fallback to chrome.storage.local when sync is unavailable
  - _Requirements: 1.2, 1.3, 2.1, 5.3, 5.4, 10.3, 10.4_

- [x] 3.1 Write property test for bookmark storage round-trip


  - **Property 2: Bookmark data round-trip**
  - **Validates: Requirements 1.3, 1.5**

- [x] 3.2 Write property test for settings persistence

  - **Property 20: Settings persistence**
  - **Validates: Requirements 7.5**

- [x] 3.3 Write property test for async error handling

  - **Property 26: Async error handling**
  - **Validates: Requirements 10.4**

- [x] 3.4 Write unit tests for Storage Manager


  - Test CRUD operations with mocked chrome.storage API
  - Test error handling for quota exceeded and sync disabled
  - _Requirements: 1.2, 1.3, 2.1, 5.3, 5.4, 10.3, 10.4_

- [x] 4. Implement default collection initialization




  - Create initialization logic to ensure default "Uncategorized" collection exists
  - Add check on extension install/update to create default collection
  - _Requirements: 2.5_

- [x] 4.1 Write property test for default collection existence


  - **Property 7: Default collection existence**
  - **Validates: Requirements 2.5**

- [x] 5. Implement bookmark business logic




  - Create bookmark service with duplicate detection logic
  - Implement bookmark-collection reference management
  - Implement visit count tracking and increment logic
  - Create undo buffer for deleted bookmarks (5-second retention)
  - _Requirements: 1.4, 2.2, 9.2, 9.4, 5.5_

- [x] 5.1 Write property test for duplicate detection


  - **Property 3: Duplicate URL detection**
  - **Validates: Requirements 1.4**

- [x] 5.2 Write property test for bookmark-collection reference integrity


  - **Property 5: Bookmark-collection reference integrity**
  - **Validates: Requirements 2.2**

- [x] 5.3 Write property test for visit count tracking


  - **Property 24: Visit count tracking**
  - **Validates: Requirements 9.2, 9.4**

- [x] 5.4 Write property test for deletion and undo


  - **Property 13: Deletion removes from storage**
  - **Property 14: Undo buffer preservation**
  - **Validates: Requirements 5.4, 5.5**

- [x] 6. Implement collection business logic




  - Create collection service with validation
  - Implement collection rename with bookmark reference updates
  - Implement collection deletion with bookmark orphan prevention
  - _Requirements: 2.1, 2.3, 2.4_

- [x] 6.1 Write property test for collection name validation


  - **Property 4: Collection name validation**
  - **Validates: Requirements 2.1**

- [x] 6.2 Write property test for collection rename propagation


  - **Property 6: Collection rename propagation**
  - **Validates: Requirements 2.3**

- [x] 6.3 Write property test for orphan prevention


  - **Property 8: Bookmark orphan prevention**
  - **Validates: Requirements 2.4**

- [x] 7. Implement search and filter logic




  - Create search function with case-insensitive matching on title and URL
  - Implement highlight function to wrap matching text
  - _Requirements: 4.1, 4.2, 4.5_

- [x] 7.1 Write property test for search filtering


  - **Property 11: Search filtering correctness**
  - **Validates: Requirements 4.1, 4.5**

- [x] 7.2 Write property test for search highlighting


  - **Property 12: Search highlight accuracy**
  - **Validates: Requirements 4.2**

- [x] 8. Implement sorting and grouping logic




  - Create function to sort bookmarks by createdAt for recent section
  - Create function to sort bookmarks by visitCount for frequent section
  - Create function to group bookmarks by collectionId
  - _Requirements: 9.1, 9.3, 9.5, 3.5_

- [x] 8.1 Write property test for recent bookmarks sorting


  - **Property 23: Recent bookmarks sorting**
  - **Validates: Requirements 9.1**

- [x] 8.2 Write property test for frequent bookmarks sorting

  - **Property 25: Frequent bookmarks sorting**
  - **Validates: Requirements 9.3, 9.5**

- [x] 8.3 Write property test for collection grouping

  - **Property 10: Collection-based grouping**
  - **Validates: Requirements 3.5**

- [x] 9. Implement import/export functionality





  - Create export function to generate JSON from bookmarks and collections
  - Create import function to parse and validate JSON
  - Implement merge logic to prevent duplicate URLs during import
  - Add browser bookmark format export compatibility
  - _Requirements: 6.1, 6.2, 6.3, 6.5_

- [x] 9.1 Write property test for export-import round-trip


  - **Property 15: Export-import round-trip**
  - **Validates: Requirements 6.1, 6.2**

- [x] 9.2 Write property test for import merge

  - **Property 16: Import merge without duplicates**
  - **Validates: Requirements 6.3**


- [x] 9.3 Write property test for browser format compatibility

  - **Property 17: Browser bookmark format compatibility**
  - **Validates: Requirements 6.5**

- [x] 10. Implement Background Service Worker




  - Create background service worker script
  - Add extension install/update event handlers
  - Implement message passing handler for communication with UI
  - Add bookmark click tracking to increment visit count
  - _Requirements: 9.2, 10.4_

- [x] 10.1 Write unit tests for background service worker


  - Test message handling
  - Test visit count increment on bookmark click
  - _Requirements: 9.2_

- [x] 11. Create shared React hooks and context





  - Create useStorage hook for accessing StorageManager
  - Create BookmarkContext for global bookmark state
  - Create SettingsContext for global settings state
  - Implement custom hooks for bookmarks, collections, and settings
  - _Requirements: 1.3, 2.1, 7.5_

- [x] 12. Implement Popup UI component





  - Create Popup component with form for adding bookmarks
  - Implement current tab info capture (URL, title, favicon)
  - Add collection selector dropdown
  - Add custom title and notes input fields
  - Implement save button with validation and duplicate detection
  - Add visual confirmation on successful save
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 12.1 Write integration test for popup bookmark creation

  - Test end-to-end flow from form submission to storage
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 13. Implement BookmarkCard component




  - Create BookmarkCard component with favicon, title, and URL display
  - Add click handler to navigate to bookmark URL
  - Implement right-click context menu with edit and delete options
  - Add drag-and-drop support for reordering
  - _Requirements: 3.3, 3.4, 5.1, 8.1_

- [x] 13.1 Write property test for bookmark display completeness


  - **Property 9: Bookmark display completeness**
  - **Validates: Requirements 3.3**

- [x] 14. Implement Search component





  - Create Search component with input field
  - Add debounced search to optimize performance
  - Implement clear button
  - _Requirements: 4.1, 4.3, 4.4_

- [x] 15. Implement CollectionManager component




  - Create CollectionManager component for managing collections
  - Add create collection form with validation
  - Implement collection list with rename and delete actions
  - Add confirmation dialog for collection deletion
  - _Requirements: 2.1, 2.3, 2.4_

- [x] 16. Implement Settings component





  - Create Settings component with theme, layout, and display options
  - Add theme selector (light/dark/auto)
  - Add layout selector (grid/list/compact)
  - Add grid columns slider
  - Add toggles for recent and frequent sections
  - Implement settings save with immediate application
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 16.1 Write property test for theme changes


  - **Property 18: Theme changes apply immediately**
  - **Validates: Requirements 7.2**

- [x] 16.2 Write property test for layout switching



  - **Property 19: Layout switching rearranges display**
  - **Validates: Requirements 7.3**

- [x] 17. Implement EditBookmarkModal component





  - Create modal component with form for editing bookmarks
  - Pre-fill form with current bookmark data
  - Add validation for URL and required fields
  - Implement save with storage update
  - _Requirements: 5.2, 5.3_

- [x] 18. Implement drag-and-drop functionality





  - Integrate drag-and-drop library (react-beautiful-dnd or dnd-kit)
  - Implement bookmark reordering within collections
  - Implement bookmark movement between collections
  - Add immediate persistence of order changes
  - _Requirements: 8.2, 8.3, 8.5_

- [x] 18.1 Write property test for drag-drop order persistence


  - **Property 21: Drag-drop order persistence**
  - **Validates: Requirements 8.2, 8.5**

- [x] 18.2 Write property test for drag-drop collection reassignment



  - **Property 22: Drag-drop collection reassignment**
  - **Validates: Requirements 8.3**

- [x] 19. Implement New Tab Page main layout




  - Create NewTabPage component as main container
  - Implement collection-based grouping layout
  - Add recent bookmarks section (configurable)
  - Add frequently visited section (configurable)
  - Integrate Search component
  - Add settings button to open Settings modal
  - Ensure page loads and renders within 500ms
  - _Requirements: 3.1, 3.2, 3.5, 9.1, 9.3_

- [x] 19.1 Write integration test for new tab page loading


  - Test data retrieval and rendering
  - Test collection grouping display
  - _Requirements: 3.1, 3.2, 3.5_

- [x] 20. Implement theme system




  - Create theme CSS variables for light and dark modes
  - Implement theme detection for auto mode (system preference)
  - Add theme application logic that updates CSS variables
  - Ensure theme changes apply without page reload
  - _Requirements: 7.2, 7.4_

- [x] 21. Implement import/export UI





  - Add import/export buttons to settings or main menu
  - Create file picker for import
  - Implement download trigger for export
  - Add progress indicators and success/error notifications
  - _Requirements: 6.1, 6.2, 6.4_

- [x] 22. Add error handling and user feedback




  - Implement toast notification system for user feedback
  - Add error boundaries for React components
  - Implement loading states for async operations
  - Add empty states for no bookmarks/search results
  - _Requirements: 4.3, 6.4, 10.4_

- [x] 23. Implement favicon handling




  - Create favicon fetching utility using Chrome Favicon Service
  - Add fallback to default icon on fetch failure
  - Implement favicon caching in memory
  - _Requirements: 1.1, 3.3_

- [x] 24. Add accessibility features





  - Implement keyboard navigation for all interactive elements
  - Add ARIA labels to all components
  - Ensure proper focus management in modals
  - Test with screen reader
  - Verify color contrast meets WCAG AA standards
  - _Requirements: All UI requirements_

- [x] 25. Optimize performance





  - Implement lazy loading for large bookmark lists
  - Add virtual scrolling for collections with many bookmarks
  - Memoize expensive computations (filtering, sorting)
  - Optimize re-renders with React.memo and useMemo
  - _Requirements: 3.2_

- [x] 26. Checkpoint - Ensure all tests pass




  - Ensure all tests pass, ask the user if questions arise.

- [x] 27. Build and package extension




  - Configure Vite build for Chrome extension output
  - Generate production build
  - Test extension loading in Chrome
  - Verify all features work in production build
  - _Requirements: 10.1_

- [x] 27.1 Write end-to-end tests


  - Test complete user flows (add, edit, delete, search, drag-drop)
  - Test import/export flow
  - Test settings changes
  - _Requirements: All requirements_
