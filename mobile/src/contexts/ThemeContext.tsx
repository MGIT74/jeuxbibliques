import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { palettes, type Palette } from '../theme';

type Mode = 'light' | 'dark';
const KEY = 'jb_theme';
const ThemeContext = createContext<{ colors: Palette; mode: Mode; toggle: () => void }>({ colors: palettes.dark, mode: 'dark', toggle: () => {} });
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreference] = useState<Mode | null>(null);
  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(KEY).then((value) => {
      if (active && (value === 'dark' || value === 'light')) setPreference((old) => old ?? value);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  const mode = preference ?? (system === 'light' ? 'light' : 'dark');
  const toggle = () => {
    const next = mode === 'dark' ? 'light' : 'dark';
    setPreference(next);
    SecureStore.setItemAsync(KEY, next).catch(() => {});
  };
  return <ThemeContext.Provider value={{ mode, colors: palettes[mode], toggle }}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
