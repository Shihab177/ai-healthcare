/**
 * AI Healthcare mobile design tokens + React Native Paper (MD3) themes.
 * Same calm teal accent as the admin dashboard (readme §12).
 */
import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

/** Status colors: always paired with an icon + label, never color alone. */
const statusLight = {
  good: '#0aac23',
  onGood: '#006c10',
  goodContainer: '#e3f6e6',
  warning: '#fbb315',
  onWarning: '#7a4f00',
  warningContainer: '#fff4d6',
  critical: '#dc3c3d',
  onCritical: '#a32222',
  criticalContainer: '#fde7e7',
};

const statusDark = {
  good: '#0aac23',
  onGood: '#6fdc80',
  goodContainer: '#123a19',
  warning: '#fbb315',
  onWarning: '#fcd27a',
  warningContainer: '#3d2e06',
  critical: '#eb6263',
  onCritical: '#f6a3a4',
  criticalContainer: '#451617',
};

export type AppTheme = MD3Theme & { colors: MD3Theme['colors'] & typeof statusLight };

export const lightTheme: AppTheme = {
  ...MD3LightTheme,
  roundness: 3,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#0f766e',
    onPrimary: '#ffffff',
    primaryContainer: '#cdeee9',
    onPrimaryContainer: '#053f3a',
    secondary: '#4a6360',
    onSecondary: '#ffffff',
    secondaryContainer: '#dde8e6',
    onSecondaryContainer: '#1c2b29',
    tertiary: '#3d6383',
    onTertiary: '#ffffff',
    tertiaryContainer: '#d6e7f7',
    onTertiaryContainer: '#0f2a40',
    background: '#f6f8f7',
    onBackground: '#171a1c',
    surface: '#ffffff',
    onSurface: '#171a1c',
    surfaceVariant: '#eef2f1',
    onSurfaceVariant: '#55615f',
    outline: '#c5cfcd',
    outlineVariant: '#e3e7e6',
    error: '#c62f30',
    onError: '#ffffff',
    errorContainer: '#fde7e7',
    onErrorContainer: '#5c1112',
    elevation: {
      level0: 'transparent',
      level1: '#ffffff',
      level2: '#f9fbfa',
      level3: '#f3f7f6',
      level4: '#f1f5f4',
      level5: '#eef3f2',
    },
    ...statusLight,
  },
};

export const darkTheme: AppTheme = {
  ...MD3DarkTheme,
  roundness: 3,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#5fd3c5',
    onPrimary: '#003732',
    primaryContainer: '#0b4f49',
    onPrimaryContainer: '#bff0e9',
    secondary: '#b1ccc8',
    onSecondary: '#1c3532',
    secondaryContainer: '#334b48',
    onSecondaryContainer: '#cde8e4',
    tertiary: '#a5cbee',
    onTertiary: '#0d3450',
    tertiaryContainer: '#264b69',
    onTertiaryContainer: '#d2e6f9',
    background: '#111413',
    onBackground: '#e3e6e5',
    surface: '#191c1b',
    onSurface: '#e3e6e5',
    surfaceVariant: '#232827',
    onSurfaceVariant: '#a9b4b2',
    outline: '#4a5452',
    outlineVariant: '#2c3331',
    error: '#ff8a8a',
    onError: '#5c1112',
    errorContainer: '#451617',
    onErrorContainer: '#ffd9d9',
    elevation: {
      level0: 'transparent',
      level1: '#191c1b',
      level2: '#1d2120',
      level3: '#212625',
      level4: '#232827',
      level5: '#262c2a',
    },
    ...statusDark,
  },
};
