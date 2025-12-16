import { useState, useEffect } from 'react';
import { getCachedOrFetchWallpaper, refreshWallpaper, type BingImage } from '../services/bing-wallpaper-service';

export function useBingWallpaper() {
  const [wallpaper, setWallpaper] = useState<BingImage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWallpaper = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const image = await getCachedOrFetchWallpaper();
      setWallpaper(image);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load wallpaper');
      console.error('Error loading wallpaper:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const refresh = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const image = await refreshWallpaper();
      setWallpaper(image);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh wallpaper');
      console.error('Error refreshing wallpaper:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWallpaper();
  }, []);

  return {
    wallpaper,
    isLoading,
    error,
    refresh,
  };
}
