import { useState, useEffect, useMemo } from 'react';

interface UseLazyLoadOptions<T> {
  items: T[];
  initialCount?: number;
  incrementCount?: number;
  threshold?: number;
}

interface UseLazyLoadResult<T> {
  visibleItems: T[];
  hasMore: boolean;
  loadMore: () => void;
  reset: () => void;
}

/**
 * Hook for lazy loading items in a list
 * Loads items incrementally to improve performance with large datasets
 */
export function useLazyLoad<T>({
  items,
  initialCount = 20,
  incrementCount = 20,
}: UseLazyLoadOptions<T>): UseLazyLoadResult<T> {
  const [visibleCount, setVisibleCount] = useState(initialCount);

  // Reset visible count when items change
  useEffect(() => {
    setVisibleCount(initialCount);
  }, [items, initialCount]);

  const visibleItems = useMemo(() => {
    return items.slice(0, visibleCount);
  }, [items, visibleCount]);

  const hasMore = visibleCount < items.length;

  const loadMore = () => {
    if (hasMore) {
      setVisibleCount(prev => Math.min(prev + incrementCount, items.length));
    }
  };

  const reset = () => {
    setVisibleCount(initialCount);
  };

  return {
    visibleItems,
    hasMore,
    loadMore,
    reset,
  };
}
