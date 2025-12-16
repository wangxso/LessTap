# Drag and Drop Implementation

This document describes the drag-and-drop functionality for bookmark reordering and collection reassignment.

## Architecture

The drag-and-drop system consists of several components:

### 1. DragDropService (`src/services/drag-drop-service.ts`)
Core business logic for handling bookmark reordering and collection reassignment.

**Key Methods:**
- `reorderBookmarks(bookmarkId, newOrder, collectionId)` - Reorder bookmarks within a collection
- `moveBookmarkToCollection(bookmarkId, targetCollectionId, targetOrder?)` - Move bookmark to different collection
- `getBookmarkOrder(collectionId)` - Get current bookmark order for verification

### 2. BookmarkCollection Component (`src/components/BookmarkCollection.tsx`)
Container component that provides drag-and-drop context using @dnd-kit.

**Features:**
- Wraps bookmarks in a DndContext
- Handles drag start/end events
- Persists order changes immediately to storage
- Supports different layouts (grid, list, compact)
- Shows drag overlay for visual feedback

### 3. DraggableBookmarkCard Component (`src/components/DraggableBookmarkCard.tsx`)
Wrapper around BookmarkCard that makes it draggable using @dnd-kit's useSortable hook.

**Features:**
- Provides drag handles
- Shows visual feedback during drag (opacity change)
- Smooth animations during reordering

### 4. useDragDrop Hook (`src/hooks/useDragDrop.ts`)
Custom React hook for managing drag-and-drop state (alternative approach).

**Note:** Currently, the BookmarkCollection component uses @dnd-kit directly. This hook provides an alternative implementation using native HTML5 drag-and-drop if needed.

## Usage

### Basic Usage

```tsx
import { BookmarkCollection } from './components';

function MyPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  const handleBookmarksChange = async () => {
    // Refresh bookmarks from storage
    const updated = await storageManager.getAllBookmarks();
    setBookmarks(updated);
  };

  return (
    <div>
      {collections.map(collection => (
        <BookmarkCollection
          key={collection.id}
          collection={collection}
          bookmarks={bookmarks.filter(b => b.collectionId === collection.id)}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onClick={handleClick}
          layout="grid"
          onBookmarksChange={handleBookmarksChange}
        />
      ))}
    </div>
  );
}
```

### Customizing Drag Behavior

The drag activation requires 8px of movement to prevent accidental drags:

```tsx
const sensors = useSensors(
  useSensor(PointerSensor, {
    activationConstraint: {
      distance: 8, // Adjust this value
    },
  })
);
```

### Layouts

The component supports three layout modes:
- `grid` - Responsive grid layout (default)
- `list` - Vertical list layout
- `compact` - Dense grid layout with more columns

## Property-Based Tests

Two property tests validate the drag-and-drop functionality:

### Property 21: Drag-drop order persistence
**Validates:** Requirements 8.2, 8.5

Tests that for any bookmark reordering via drag-drop, the new order is immediately persisted to storage.

### Property 22: Drag-drop collection reassignment
**Validates:** Requirements 8.3

Tests that for any bookmark dragged to a different collection, the collectionId is updated to the target collection.

## Dependencies

- `@dnd-kit/core` - Core drag-and-drop functionality
- `@dnd-kit/sortable` - Sortable list utilities
- `@dnd-kit/utilities` - Helper utilities for transforms

## Implementation Details

### Order Management

Bookmarks have an `order` property (number) that determines their position within a collection. When reordering:

1. The dragged bookmark's order is updated to the target position
2. Other bookmarks are shifted up or down to maintain sequential ordering
3. All changes are persisted immediately to storage

### Collection Reassignment

When moving a bookmark to a different collection:

1. The bookmark's `collectionId` is updated
2. The bookmark is assigned a new order in the target collection
3. Bookmarks in the target collection are shifted to make room
4. Bookmarks in the source collection are reordered to fill the gap

### Performance Considerations

- Order updates are batched when possible
- Only affected bookmarks are updated in storage
- Visual feedback is immediate (optimistic updates)
- Storage operations are asynchronous and don't block UI

## Troubleshooting

### Drag not working
- Ensure the bookmark has a valid `id` property
- Check that the `order` property is set correctly
- Verify that drag sensors are properly configured

### Order not persisting
- Check browser console for storage errors
- Verify that `onBookmarksChange` callback is provided
- Ensure storage quota is not exceeded

### Visual glitches during drag
- Check that CSS transitions are not conflicting
- Verify that the drag overlay is rendering correctly
- Ensure z-index values are appropriate

## Future Enhancements

Potential improvements for the drag-and-drop system:

1. **Multi-select drag** - Drag multiple bookmarks at once
2. **Drag between collections** - Visual drop zones for collections
3. **Keyboard shortcuts** - Reorder using keyboard
4. **Undo/redo** - Revert order changes
5. **Drag animations** - More sophisticated animations
6. **Touch support** - Better mobile/tablet support
