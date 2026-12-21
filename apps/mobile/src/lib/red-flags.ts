import type { EmergencyGuidance, Localized } from '@/lib/api/types';

/**
 * Instant on-device emergency check, run before anything is sent to the server
 * (readme §4.8). The server runs its own rules too; this one also works offline.
 *
 * ⚠️ Starter list only: clinicians must review and extend it before release.
 */
type Rule = { id: string; label: Localized; phrases: string[] };

const RULES: Rule[] = [
  { id: 'chest_pain', label: { bn: 'বুকে ব্যথা', en: 'Chest pain' }, phrases: ['chest pain', 'chest tightness', 'বুকে ব্যথা', 'বুকে চাপ', 'buke betha', 'buke batha', 'buke chap'] },
  { id: 'breathing_difficulty', label: { bn: 'শ্বাসকষ্ট', en: 'Difficulty breathing' }, phrases: ["can't breathe", 'cannot breathe', 'shortness of breath', 'difficulty breathing', 'শ্বাসকষ্ট', 'শ্বাস নিতে কষ্ট', 'shash kosto', 'shashkosto', 'swas kosto'] },
  { id: 'stroke_signs', label: { bn: 'স্ট্রোকের লক্ষণ', en: 'Stroke signs' }, phrases: ['face drooping', 'slurred speech', 'sudden weakness', 'one side weak', 'মুখ বেঁকে', 'কথা জড়িয়ে', 'হাত-পা অবশ', 'হাত পা অবশ', 'এক পাশ অবশ', 'paralysis'] },
  { id: 'unconscious', label: { bn: 'অজ্ঞান হওয়া', en: 'Loss of consciousness' }, phrases: ['unconscious', 'fainted', 'passed out', 'অজ্ঞান', 'ognan', 'ojnan', 'behush', 'বেহুঁশ'] },
  { id: 'severe_bleeding', label: { bn: 'অতিরিক্ত রক্তপাত', en: 'Severe bleeding' }, phrases: ['severe bleeding', 'heavy bleeding', 'vomiting blood', 'blood vomit', 'প্রচুর রক্ত', 'রক্তবমি', 'রক্ত বমি'] },
  { id: 'seizure', label: { bn: 'খিঁচুনি', en: 'Seizure' }, phrases: ['seizure', 'convulsion', 'খিঁচুনি', 'khichuni'] },
  { id: 'self_harm', label: { bn: 'আত্মক্ষতির চিন্তা', en: 'Thoughts of self-harm' }, phrases: ['suicide', 'kill myself', 'end my life', 'want to die', 'আত্মহত্যা', 'মরে যেতে চাই', 'বাঁচতে চাই না', 'more jete chai'] },
  { id: 'poisoning', label: { bn: 'বিষক্রিয়া / অতিরিক্ত ওষুধ', en: 'Poisoning / overdose' }, phrases: ['poison', 'overdose', 'বিষ খেয়েছে', 'বিষ খেয়েছি', 'bish kheyeche'] },
];

const normalize = (t: string) => t.toLowerCase().normalize('NFC').replace(/\s+/g, ' ');

export function detectEmergency(texts: (string | undefined | null)[]): EmergencyGuidance | null {
  const haystack = normalize(texts.filter(Boolean).join(' \n '));
  const matched = RULES.filter((r) => r.phrases.some((p) => haystack.includes(normalize(p))));
  if (!matched.length) return null;
  const selfHarm = matched.some((r) => r.id === 'self_harm');
  return {
    isEmergency: true,
    matched: matched.map((r) => ({ id: r.id, label: r.label })),
    message: {
      bn: 'আপনার বর্ণনায় জরুরি লক্ষণ আছে। এখনই ৯৯৯-এ কল করুন অথবা দ্রুত নিকটস্থ হাসপাতালের জরুরি বিভাগে যান।',
      en: 'Your description includes emergency warning signs. Call 999 now or go to the nearest hospital emergency department.',
    },
    ...(selfHarm
      ? {
          supportMessage: {
            bn: 'আপনি একা নন। এখনই কাছের কোনো মানুষকে জানান এবং ৯৯৯-এ কল করুন।',
            en: 'You are not alone. Tell someone near you right now and call 999.',
          },
        }
      : {}),
    hotline: '999',
  };
}
