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

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem('pv-theme');
    return (stored as ThemeMode) || 'auto';
  });

  const [apparaatDonker, setApparaatDonker] = useState(() => apparaatIsDonker());
  const isDark = mode === 'dark' || (mode === 'auto' && apparaatDonker);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    localStorage.setItem('pv-theme', m);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Automatisch volgt de licht/donker-instelling van het apparaat zelf
  useEffect(() => {
    if (mode !== 'auto') return;
    return volgApparaatThema(setApparaatDonker);
  }, [mode]);

  return (
    <ThemeContext.Provider value={{ mode, setMode, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}
