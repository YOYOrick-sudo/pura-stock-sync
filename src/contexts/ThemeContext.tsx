import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

type ThemeMode = 'auto' | 'light' | 'dark';

interface ThemeContextType {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  mode: 'auto',
  setMode: () => {},
  isDark: false,
});

export const useTheme = () => useContext(ThemeContext);

import { apparaatIsDonker, volgApparaatThema } from '@/lib/apparaatThema';
import { isNachtUur } from '@/lib/nachtmodus';
import { useUserLocation } from '@/contexts/UserLocationContext';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem('pv-theme');
    return (stored as ThemeMode) || 'auto';
  });

  const { userLocation } = useUserLocation();
  const isMidsland = userLocation === 'Midsland';
  const [automatischDonker, setAutomatischDonker] = useState(isNachtUur);
  const isDark = mode === 'dark' || (mode === 'auto' && automatischDonker);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    localStorage.setItem('pv-theme', m);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    if (mode !== 'auto') return;
    if (isMidsland) {
      setAutomatischDonker(apparaatIsDonker());
      return volgApparaatThema(setAutomatischDonker);
    }
    const controleerNacht = () => setAutomatischDonker(isNachtUur());
    const bijTerugkeer = () => { if (!document.hidden) controleerNacht(); };
    controleerNacht();
    const interval = window.setInterval(controleerNacht, 60_000);
    document.addEventListener('visibilitychange', bijTerugkeer);
    window.addEventListener('focus', controleerNacht);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', bijTerugkeer);
      window.removeEventListener('focus', controleerNacht);
    };
  }, [isMidsland, mode]);

  return (
    <ThemeContext.Provider value={{ mode, setMode, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}
