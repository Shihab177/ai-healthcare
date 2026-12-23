import { useSyncExternalStore } from 'react';

import type { SugarUnit } from '@/lib/health';

/**
 * Tiny in-memory store for app settings shared between screens.
 * TODO: persist with AsyncStorage and drive i18next once those packages are added.
 */
export type Language = 'en' | 'bn';
export const languageNames: Record<Language, string> = { en: 'English', bn: 'বাংলা (Bangla)' };

/** blood sugar unit: mg/dL is the common one in Bangladesh */
let state = { language: 'en' as Language, sugarUnit: 'mg/dL' as SugarUnit };
const listeners = new Set<() => void>();

export const settingsStore = {
  get: () => state,
  set: (patch: Partial<typeof state>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useSettings() {
  return useSyncExternalStore(settingsStore.subscribe, settingsStore.get, settingsStore.get);
}
