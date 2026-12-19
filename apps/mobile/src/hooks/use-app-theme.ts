import { useTheme } from 'react-native-paper';

import type { AppTheme } from '@/theme';

/** Paper theme with the project's extra status colors typed in. */
export const useAppTheme = () => useTheme<AppTheme>();
