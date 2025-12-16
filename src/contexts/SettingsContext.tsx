import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import type { Settings } from '../types';
import { useStorage } from '../hooks/useStorage';
import { useTheme } from '../hooks/useTheme';

interface SettingsContextValue {
  settings: Settings | null;
  loading: boolean;
  error: string | null;
  updateSettings: (settings: Settings) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

interface SettingsProviderProps {
  children: ReactNode;
}

export function SettingsProvider({ children }: SettingsProviderProps) {
  const storage = useStorage();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Apply theme whenever settings change
  useTheme(settings?.theme || 'auto');

  const refreshSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await storage.getSettings();
      setSettings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
      console.error('Error loading settings:', err);
    } finally {
      setLoading(false);
    }
  }, [storage]);

  const updateSettings = useCallback(async (newSettings: Settings) => {
    try {
      setError(null);
      await storage.saveSettings(newSettings);
      setSettings(newSettings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings');
      throw err;
    }
  }, [storage]);

  // Load settings on mount
  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  // Memoize context value to prevent unnecessary re-renders
  const value: SettingsContextValue = useMemo(() => ({
    settings,
    loading,
    error,
    updateSettings,
    refreshSettings,
  }), [settings, loading, error, updateSettings, refreshSettings]);

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
