import { createContext, useContext, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

type Scheme = 'light' | 'dark';

type ThemeModeValue = {
  /** the scheme currently shown */
  scheme: Scheme;
  /** true while following the phone's setting (no manual choice yet) */
  followsSystem: boolean;
  toggle: () => void;
};

const ThemeModeContext = createContext<ThemeModeValue | null>(null);

/**
 * Light/dark mode: follows the phone until the user taps the toggle,
 * then keeps their choice for this session.
 * TODO: persist the choice (AsyncStorage) once storage is added.
 */
export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const system: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [override, setOverride] = useState<Scheme | null>(null);
  const scheme = override ?? system;

  const value: ThemeModeValue = {
    scheme,
    followsSystem: override === null,
    toggle: () => setOverride(scheme === 'dark' ? 'light' : 'dark'),
  };

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode() {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) throw new Error('useThemeMode must be used inside ThemeModeProvider');
  return ctx;
}
