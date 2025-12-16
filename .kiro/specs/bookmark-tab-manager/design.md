# Design Document

## Overview

本设计文档描述了一个Chrome浏览器扩展插件的技术架构，该插件提供网站书签收藏和可视化展示功能。系统采用Manifest V3规范，使用现代Web技术栈（React + TypeScript），并通过Chrome Storage API实现数据持久化和跨设备同步。

核心设计理念：
- 轻量级架构，快速响应
- 模块化组件设计，易于维护和扩展
- 用户数据优先，本地存储为主，云同步为辅
- 优雅的UI/UX，流畅的交互体验

## Architecture

### 系统架构

```
┌─────────────────────────────────────────────────────────┐
│                    Chrome Extension                      │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Popup UI   │  │  New Tab UI  │  │  Background  │  │
│  │   (React)    │  │   (React)    │  │   Service    │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  │
│         │                  │                  │          │
│         └──────────────────┼──────────────────┘          │
│                            │                             │
│                   ┌────────▼────────┐                    │
│                   │  Storage Layer  │                    │
│                   │  (chrome.storage)│                   │
│                   └─────────────────┘                    │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

### 技术栈

- **前端框架**: React 18 + TypeScript
- **状态管理**: React Context API + Custom Hooks
- **样式方案**: CSS Modules + Tailwind CSS
- **构建工具**: Vite
- **存储**: Chrome Storage Sync API
- **图标处理**: Chrome Favicon Service
- **测试**: Vitest + React Testing Library + fast-check (Property-Based Testing)

## Components and Interfaces

### 1. Background Service Worker

后台服务工作线程，处理扩展的核心逻辑和事件监听。

```typescript
// background/service-worker.ts
interface BackgroundService {
  // 监听扩展安装事件
  onInstalled(): void;
  
  // 监听书签点击事件
  onBookmarkClick(bookmarkId: string): void;
  
  // 处理消息传递
  onMessage(message: Message, sender: chrome.runtime.MessageSender): Promise<any>;
}
```

### 2. Storage Manager

封装Chrome Storage API，提供统一的数据访问接口。

```typescript
// storage/storage-manager.ts
interface StorageManager {
  // 获取所有书签
  getAllBookmarks(): Promise<Bookmark[]>;
  
  // 保存书签
  saveBookmark(bookmark: Bookmark): Promise<void>;
  
  // 更新书签
  updateBookmark(id: string, updates: Partial<Bookmark>): Promise<void>;
  
  // 删除书签
  deleteBookmark(id: string): Promise<void>;
  
  // 获取所有收藏夹
  getAllCollections(): Promise<Collection[]>;
  
  // 保存收藏夹
  saveCollection(collection: Collection): Promise<void>;
  
  // 更新收藏夹
  updateCollection(id: string, updates: Partial<Collection>): Promise<void>;
  
  // 删除收藏夹
  deleteCollection(id: string): Promise<void>;
  
  // 获取设置
  getSettings(): Promise<Settings>;
  
  // 保存设置
  saveSettings(settings: Settings): Promise<void>;
}
```

### 3. Popup Component

扩展图标点击时显示的弹出窗口，用于快速添加书签。

```typescript
// popup/Popup.tsx
interface PopupProps {}

interface PopupState {
  currentTab: chrome.tabs.Tab | null;
  bookmark: Partial<Bookmark>;
  collections: Collection[];
  isSaving: boolean;
}
```

### 4. New Tab Page Component

覆盖默认新标签页的主界面组件。

```typescript
// newtab/NewTabPage.tsx
interface NewTabPageProps {}

interface NewTabPageState {
  bookmarks: Bookmark[];
  collections: Collection[];
  filteredBookmarks: Bookmark[];
  searchQuery: string;
  selectedCollection: string | null;
  settings: Settings;
  isLoading: boolean;
}
```

### 5. Bookmark Card Component

单个书签的展示卡片。

```typescript
// components/BookmarkCard.tsx
interface BookmarkCardProps {
  bookmark: Bookmark;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (id: string) => void;
  onClick: (bookmark: Bookmark) => void;
  isDragging: boolean;
}
```

### 6. Collection Manager Component

收藏夹管理界面。

```typescript
// components/CollectionManager.tsx
interface CollectionManagerProps {
  collections: Collection[];
  onCreateCollection: (name: string) => void;
  onUpdateCollection: (id: string, updates: Partial<Collection>) => void;
  onDeleteCollection: (id: string) => void;
}
```

### 7. Search Component

搜索功能组件。

```typescript
// components/Search.tsx
interface SearchProps {
  onSearch: (query: string) => void;
  placeholder?: string;
}
```

### 8. Settings Component

设置界面组件。

```typescript
// components/Settings.tsx
interface SettingsProps {
  settings: Settings;
  onUpdateSettings: (settings: Settings) => void;
}
```

## Data Models

### Bookmark

```typescript
interface Bookmark {
  id: string;                    // 唯一标识符 (UUID)
  url: string;                   // 网站URL
  title: string;                 // 书签标题
  favicon: string;               // 网站图标URL
  collectionId: string;          // 所属收藏夹ID
  notes?: string;                // 用户备注
  tags?: string[];               // 标签
  visitCount: number;            // 访问次数
  createdAt: number;             // 创建时间戳
  updatedAt: number;             // 更新时间戳
  order: number;                 // 排序顺序
}
```

### Collection

```typescript
interface Collection {
  id: string;                    // 唯一标识符 (UUID)
  name: string;                  // 收藏夹名称
  color?: string;                // 主题颜色
  icon?: string;                 // 图标
  order: number;                 // 排序顺序
  createdAt: number;             // 创建时间戳
  updatedAt: number;             // 更新时间戳
}
```

### Settings

```typescript
interface Settings {
  theme: 'light' | 'dark' | 'auto';           // 主题模式
  layout: 'grid' | 'list' | 'compact';        // 布局样式
  gridColumns: number;                         // 网格列数 (2-6)
  showFavicons: boolean;                       // 是否显示图标
  showRecentSection: boolean;                  // 是否显示最近添加
  showFrequentSection: boolean;                // 是否显示常用书签
  recentCount: number;                         // 最近书签数量
  frequentCount: number;                       // 常用书签数量
  searchPlaceholder: string;                   // 搜索框占位符
  backgroundImage?: string;                    // 背景图片URL
  customCSS?: string;                          // 自定义CSS
}
```

### Message

```typescript
interface Message {
  type: 'GET_BOOKMARKS' | 'SAVE_BOOKMARK' | 'UPDATE_BOOKMARK' | 
        'DELETE_BOOKMARK' | 'GET_COLLECTIONS' | 'SAVE_COLLECTION' |
        'UPDATE_COLLECTION' | 'DELETE_COLLECTION' | 'GET_SETTINGS' |
        'SAVE_SETTINGS' | 'EXPORT_DATA' | 'IMPORT_DATA';
  payload?: any;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property Reflection

After reviewing all testable properties from the prework analysis, I've identified several areas where properties can be consolidated:

**Consolidations:**
- Properties 1.3 and 5.4 both test persistence after operations - can be combined into a general "operations persist immediately" property
- Properties 9.2 and 9.4 both test visit count tracking - can be combined into one comprehensive property
- Properties 8.2 and 8.5 both test order persistence - can be combined
- Properties 1.2 and 5.3 both test validation before storage - can be combined into a general validation property

**Redundancies to remove:**
- Property 3.2 (retrieval) is subsumed by the general storage round-trip property
- Property 4.4 (clearing search) is the inverse of 4.1 (filtering) and doesn't need separate testing

### Correctness Properties

Property 1: URL validation before storage
*For any* string input, when attempting to save as a bookmark URL, the system should only accept valid URL formats and reject invalid ones
**Validates: Requirements 1.2, 5.3**

Property 2: Bookmark data round-trip
*For any* valid bookmark with all fields (including custom title and notes), saving then retrieving should return an equivalent bookmark with all fields preserved
**Validates: Requirements 1.3, 1.5**

Property 3: Duplicate URL detection
*For any* bookmark collection, attempting to add a bookmark with a URL that already exists should be detected as a duplicate
**Validates: Requirements 1.4**

Property 4: Collection name validation
*For any* string input, when creating a collection, the system should validate the name is non-empty and within length limits
**Validates: Requirements 2.1**

Property 5: Bookmark-collection reference integrity
*For any* bookmark and collection, when adding a bookmark to a collection, the bookmark's collectionId should match the collection's id
**Validates: Requirements 2.2**

Property 6: Collection rename propagation
*For any* collection with associated bookmarks, renaming the collection should not break the relationship - all bookmarks should still reference the correct collection
**Validates: Requirements 2.3**

Property 7: Default collection existence
*For any* system state, there should always exist at least one default "Uncategorized" collection
**Validates: Requirements 2.5**

Property 8: Bookmark orphan prevention
*For any* collection deletion, all bookmarks in that collection should be moved to the default collection rather than being orphaned
**Validates: Requirements 2.4**

Property 9: Bookmark display completeness
*For any* bookmark, when rendered in the UI, the output should contain the favicon, title, and URL
**Validates: Requirements 3.3**

Property 10: Collection-based grouping
*For any* set of bookmarks across multiple collections, when displayed, bookmarks should be grouped by their collectionId
**Validates: Requirements 3.5**

Property 11: Search filtering correctness
*For any* search query and bookmark set, filtered results should only include bookmarks where the query appears in either the title or URL (case-insensitive)
**Validates: Requirements 4.1, 4.5**

Property 12: Search highlight accuracy
*For any* search query and matching bookmark title, the highlight function should wrap all occurrences of the query text
**Validates: Requirements 4.2**

Property 13: Deletion removes from storage
*For any* bookmark, after deletion, querying storage for that bookmark ID should return null or undefined
**Validates: Requirements 5.4**

Property 14: Undo buffer preservation
*For any* deleted bookmark, the bookmark data should be preserved in an undo buffer for at least 5 seconds
**Validates: Requirements 5.5**

Property 15: Export-import round-trip
*For any* set of bookmarks and collections, exporting to JSON then importing should result in an equivalent data set
**Validates: Requirements 6.1, 6.2**

Property 16: Import merge without duplicates
*For any* existing bookmark set and imported bookmark set with overlapping URLs, the merged result should contain no duplicate URLs
**Validates: Requirements 6.3**

Property 17: Browser bookmark format compatibility
*For any* exported bookmark data, the format should be parseable by standard browser bookmark import functions
**Validates: Requirements 6.5**

Property 18: Theme changes apply immediately
*For any* theme setting change, the UI state should reflect the new theme without requiring a page reload
**Validates: Requirements 7.2**

Property 19: Layout switching rearranges display
*For any* layout setting (grid/list/compact), changing the layout should produce a different visual arrangement of bookmarks
**Validates: Requirements 7.3**

Property 20: Settings persistence
*For any* settings change, the new settings should be immediately saved to storage and retrievable
**Validates: Requirements 7.5**

Property 21: Drag-drop order persistence
*For any* bookmark reordering via drag-drop, the new order should be immediately persisted to storage
**Validates: Requirements 8.2, 8.5**

Property 22: Drag-drop collection reassignment
*For any* bookmark dragged to a different collection, the bookmark's collectionId should be updated to the target collection
**Validates: Requirements 8.3**

Property 23: Recent bookmarks sorting
*For any* set of bookmarks, the "Recent" section should contain the N bookmarks with the most recent createdAt timestamps, sorted in descending order
**Validates: Requirements 9.1**

Property 24: Visit count tracking
*For any* bookmark, each access should increment its visitCount by 1 and persist the updated count to storage
**Validates: Requirements 9.2, 9.4**

Property 25: Frequent bookmarks sorting
*For any* set of bookmarks, the "Frequently Visited" section should contain bookmarks sorted by visitCount in descending order
**Validates: Requirements 9.3, 9.5**

Property 26: Async error handling
*For any* asynchronous storage operation that fails, the system should catch the error and not crash
**Validates: Requirements 10.4**

Property 27: XSS input sanitization
*For any* user input string containing HTML/script tags, the sanitized output should have dangerous tags removed or escaped
**Validates: Requirements 10.5**

## Error Handling

### Storage Errors

1. **Storage Quota Exceeded**
   - Detection: Catch `QuotaExceededError` from chrome.storage API
   - Response: Notify user, suggest cleanup or export old bookmarks
   - Recovery: Provide option to delete old/unused bookmarks

2. **Storage Sync Disabled**
   - Detection: Check chrome.storage.sync availability
   - Response: Fall back to chrome.storage.local
   - Recovery: Notify user that sync is unavailable

3. **Data Corruption**
   - Detection: JSON parse errors or schema validation failures
   - Response: Log error, attempt to recover partial data
   - Recovery: Offer to reset to default state or restore from backup

### Network Errors

1. **Favicon Fetch Failure**
   - Detection: Failed HTTP request for favicon
   - Response: Use default placeholder icon
   - Recovery: Retry on next bookmark access

2. **Import File Read Error**
   - Detection: File API errors during import
   - Response: Show user-friendly error message
   - Recovery: Allow user to retry with different file

### Validation Errors

1. **Invalid URL Format**
   - Detection: URL validation regex fails
   - Response: Show inline error message
   - Recovery: Allow user to correct the URL

2. **Empty Required Fields**
   - Detection: Field validation on form submission
   - Response: Highlight missing fields
   - Recovery: Prevent submission until fields are filled

3. **Duplicate Detection**
   - Detection: URL already exists in bookmark list
   - Response: Show confirmation dialog
   - Recovery: Allow user to update existing or cancel

### Runtime Errors

1. **Chrome API Unavailable**
   - Detection: Check for chrome.* API existence
   - Response: Show compatibility error
   - Recovery: Graceful degradation or disable feature

2. **Unexpected Exceptions**
   - Detection: Global error handlers
   - Response: Log to console, show generic error message
   - Recovery: Attempt to continue operation or reload extension

## Testing Strategy

### Unit Testing

Unit tests will verify specific functionality and edge cases:

- **Storage Manager**: Test CRUD operations with mock chrome.storage API
- **URL Validation**: Test valid and invalid URL formats
- **Search/Filter Logic**: Test search algorithm with various queries
- **Sorting Functions**: Test recent and frequent bookmark sorting
- **Sanitization**: Test XSS prevention with malicious inputs
- **Collection Management**: Test collection CRUD and bookmark relationships

Unit tests will use Vitest and will mock Chrome APIs using a custom mock implementation.

### Property-Based Testing

Property-based tests will verify universal properties across all inputs using fast-check library:

**Configuration:**
- Each property test will run a minimum of 100 iterations
- Tests will use fast-check's built-in generators and custom generators for domain models
- Each test will be tagged with a comment referencing the design document property

**Test Tagging Format:**
```typescript
// Feature: bookmark-tab-manager, Property 1: URL validation before storage
```

**Property Test Coverage:**
- Each correctness property listed above will be implemented as a single property-based test
- Tests will generate random valid and invalid inputs to verify properties hold universally
- Custom generators will be created for Bookmark, Collection, and Settings types

**Generator Strategy:**
- URL generator: mix of valid URLs (http/https) and invalid strings
- Bookmark generator: random valid bookmarks with all fields
- Collection generator: random collections with valid names
- Settings generator: random valid settings within constraints
- Search query generator: random strings including edge cases (empty, special chars)

### Integration Testing

Integration tests will verify component interactions:

- **Popup to Storage**: Test bookmark creation flow end-to-end
- **New Tab Page Loading**: Test data retrieval and rendering
- **Drag-Drop Operations**: Test reordering and collection reassignment
- **Import/Export**: Test full data export and import cycle
- **Settings Application**: Test settings changes propagate to UI

### Manual Testing Checklist

- Visual regression testing for UI components
- Cross-browser compatibility (Chrome, Edge, Brave)
- Performance testing with large bookmark sets (1000+ bookmarks)
- Accessibility testing (keyboard navigation, screen readers)
- Sync testing across multiple devices

## Performance Considerations

1. **Lazy Loading**: Load bookmarks in batches for large collections
2. **Debounced Search**: Debounce search input to reduce filtering operations
3. **Memoization**: Cache computed values (filtered bookmarks, sorted lists)
4. **Virtual Scrolling**: Use virtual scrolling for large bookmark lists
5. **Optimistic Updates**: Update UI immediately, sync to storage asynchronously
6. **Icon Caching**: Cache favicons in memory to reduce network requests

## Security Considerations

1. **Input Sanitization**: Sanitize all user inputs to prevent XSS
2. **CSP Headers**: Use Content Security Policy in manifest
3. **Minimal Permissions**: Request only necessary Chrome permissions
4. **HTTPS Only**: Only allow HTTPS URLs for bookmarks (with http fallback warning)
5. **Data Validation**: Validate all data from storage before use
6. **No eval()**: Avoid eval() and similar dangerous functions

## Accessibility

1. **Keyboard Navigation**: Full keyboard support for all interactions
2. **ARIA Labels**: Proper ARIA labels for screen readers
3. **Focus Management**: Clear focus indicators and logical tab order
4. **Color Contrast**: WCAG AA compliant color contrast ratios
5. **Alt Text**: Descriptive alt text for all images and icons
6. **Reduced Motion**: Respect prefers-reduced-motion setting

## Future Enhancements

1. **Cloud Sync**: Optional cloud backup beyond Chrome sync
2. **Browser Bookmarks Import**: Import from browser's native bookmarks
3. **Bookmark Sharing**: Share collections with other users
4. **Advanced Search**: Tags, date ranges, regex support
5. **Themes Marketplace**: User-created themes
6. **Productivity Features**: Time tracking, focus mode
7. **Mobile Companion**: Mobile app for bookmark access
8. **AI Suggestions**: Smart bookmark recommendations
