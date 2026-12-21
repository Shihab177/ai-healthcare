import type { Localized } from '@/lib/api/types';
import { useSettings } from '@/lib/settings-store';

/** Pick the user's language from a bilingual server string. */
export function useLocalize() {
  const { language } = useSettings();
  return { language, t: (text: Localized | null | undefined) => (text ? text[language] || text.en : '') };
}
