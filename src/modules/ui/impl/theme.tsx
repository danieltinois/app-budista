import { createContext, type ReactNode, useContext } from 'react';
import { useColorScheme } from 'react-native';

import { type Palette, palettes } from './tokens';

export type Scheme = 'light' | 'dark';

const ThemeContext = createContext<{ scheme: Scheme; colors: Palette }>({ scheme: 'light', colors: palettes.light });

/** Follows the system appearance unless a scheme is forced (settings). */
export function ThemeProvider({ scheme, children }: { scheme?: Scheme; children: ReactNode }) {
  const system = useColorScheme();
  const resolved: Scheme = scheme ?? (system === 'dark' ? 'dark' : 'light');
  return <ThemeContext.Provider value={{ scheme: resolved, colors: palettes[resolved] }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
