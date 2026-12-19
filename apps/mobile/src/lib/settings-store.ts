import { useSyncExternalStore } from 'react';

/**
 * Tiny in-memory store for app settings shared between screens.
 * TODO: persist with AsyncStorage and drive i18next once those packages are added.
 */
export type Language = 'en' | 'bn';
export const languageNames: Record<Language, string> = { en: 'English', bn: 'বাংলা (Bangla)' };

let state = { language: 'en' as Language };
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
