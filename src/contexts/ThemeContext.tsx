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

import { isNachtUur } from '@/lib/nachtmodus';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem('pv-theme');
    return (stored as ThemeMode) || 'auto';
  });

  const [nacht, setNacht] = useState(() => isNachtUur());
  const isDark = mode === 'dark' || (mode === 'auto' && nacht);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    localStorage.setItem('pv-theme', m);
  }, []);

  // Apply dark class to html element
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Elke minuut en bij terugkeer in beeld de tijd opnieuw controleren
  useEffect(() => {
    if (mode !== 'auto') return;
    const check = () => setNacht(isNachtUur());
    check();
    const interval = setInterval(check, 60000);
    const zichtbaar = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', zichtbaar);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', zichtbaar);
      window.removeEventListener('focus', check);
    };
  }, [mode]);

  return (
    <ThemeContext.Provider value={{ mode, setMode, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}
