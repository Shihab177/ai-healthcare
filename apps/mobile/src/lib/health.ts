import type { IconName } from '@/components/icon';

/**
 * Home "Health overview" readings: types, units and the simple status bands.
 * The bands are general adult guidance for self-tracking, not a diagnosis.
 */

export type MetricKind = 'bp' | 'sugar' | 'weight' | 'heartRate';
export type SugarContext = 'fasting' | 'afterMeal' | 'random';
export type SugarUnit = 'mg/dL' | 'mmol/L';

type Base = { id: string; at: string /* ISO time */ };
export type Reading =
  | (Base & { kind: 'bp'; systolic: number; diastolic: number })
  | (Base & { kind: 'sugar'; mmol: number; context: SugarContext }) // stored in mmol/L, shown in the user's unit
  | (Base & { kind: 'weight'; kg: number })
  | (Base & { kind: 'heartRate'; bpm: number });

export type ReadingOf<K extends MetricKind> = Extract<Reading, { kind: K }>;

/** distributes over the union so each variant keeps its own fields */
export type NewReading = Reading extends infer R ? (R extends Reading ? Omit<R, 'id'> : never) : never;

export const METRICS: { kind: MetricKind; label: string; icon: IconName }[] = [
  { kind: 'bp', label: 'Blood pressure', icon: 'heart-pulse' },
  { kind: 'sugar', label: 'Blood sugar', icon: 'water' },
  { kind: 'weight', label: 'Weight', icon: 'scale-bathroom' },
  { kind: 'heartRate', label: 'Heart rate', icon: 'heart-outline' },
];
export const metricInfo = (kind: MetricKind) => METRICS.find((m) => m.kind === kind)!;

export const SUGAR_CONTEXTS: { value: SugarContext; label: string }[] = [
  { value: 'fasting', label: 'Fasting' },
  { value: 'afterMeal', label: '2 h after meal' },
  { value: 'random', label: 'Random' },
];

const MGDL_PER_MMOL = 18.0182;
export const toMmol = (value: number, unit: SugarUnit) => (unit === 'mmol/L' ? value : value / MGDL_PER_MMOL);
export const fromMmol = (mmol: number, unit: SugarUnit) => (unit === 'mmol/L' ? mmol : mmol * MGDL_PER_MMOL);
export const formatSugar = (mmol: number, unit: SugarUnit) =>
  unit === 'mmol/L' ? fromMmol(mmol, unit).toFixed(1) : String(Math.round(fromMmol(mmol, unit)));

/** allowed input ranges, so typos like 1200 are caught */
export const LIMITS = {
  systolic: [60, 260],
  diastolic: [30, 160],
  sugarMmol: [1, 35],
  kg: [1, 300],
  bpm: [25, 250],
} as const;

export type Status = { tone: 'good' | 'warning' | 'critical'; label: string; advice?: string };

const SEEK_CARE = 'This is very high. Rest 5 minutes and measure again; if it stays this high or you feel unwell, get medical help now.';

export function bpStatus(sys: number, dia: number): Status {
  if (sys >= 180 || dia >= 120) return { tone: 'critical', label: 'Very high', advice: SEEK_CARE };
  if (sys >= 140 || dia >= 90) return { tone: 'critical', label: 'High', advice: 'Tell your doctor if it stays this high.' };
  if (sys >= 130 || dia >= 80) return { tone: 'warning', label: 'Slightly high' };
  if (sys < 90 || dia < 60) return { tone: 'warning', label: 'Low', advice: 'Tell your doctor if you feel dizzy or faint.' };
  if (sys >= 120) return { tone: 'warning', label: 'Elevated' };
  return { tone: 'good', label: 'Normal' };
}

export function sugarStatus(mmol: number, context: SugarContext): Status {
  if (mmol < 3.0) return { tone: 'critical', label: 'Very low', advice: 'Eat or drink something sugary now and get help if you feel unwell.' };
  if (mmol < 3.9) return { tone: 'warning', label: 'Low', advice: 'Eat or drink something sugary and check again in 15 minutes.' };
  if (context === 'fasting') {
    if (mmol >= 7.0) return { tone: 'critical', label: 'High' };
    if (mmol >= 5.6) return { tone: 'warning', label: 'Slightly high' };
    return { tone: 'good', label: 'Normal' };
  }
  // after a meal or random: 11.1 mmol/L (200 mg/dL) is high either way
  if (mmol >= 11.1) return { tone: 'critical', label: 'High' };
  if (context === 'afterMeal' && mmol >= 7.8) return { tone: 'warning', label: 'Slightly high' };
  return { tone: 'good', label: 'Normal' };
}

/** weight has no status alone: it needs height for BMI */
export function weightStatus(kg: number, heightCm: number | null): Status | null {
  if (!heightCm) return null;
  const bmi = kg / (heightCm / 100) ** 2;
  const b = bmi.toFixed(1);
  if (bmi < 18.5) return { tone: 'warning', label: `Underweight · BMI ${b}` };
  if (bmi < 25) return { tone: 'good', label: `Normal · BMI ${b}` };
  if (bmi < 30) return { tone: 'warning', label: `Overweight · BMI ${b}` };
  return { tone: 'critical', label: `Obese · BMI ${b}` };
}

/** resting heart rate */
export function heartRateStatus(bpm: number): Status {
  if (bpm < 50) return { tone: 'critical', label: 'Very low', advice: 'Tell your doctor, especially if you feel dizzy or tired.' };
  if (bpm < 60) return { tone: 'warning', label: 'Low' };
  if (bpm <= 100) return { tone: 'good', label: 'Normal' };
  if (bpm <= 120) return { tone: 'warning', label: 'Slightly high' };
  return { tone: 'critical', label: 'High', advice: 'Rest and measure again; get help if it stays high or you have chest pain.' };
}

export function readingStatus(r: Reading, heightCm: number | null): Status | null {
  switch (r.kind) {
    case 'bp':
      return bpStatus(r.systolic, r.diastolic);
    case 'sugar':
      return sugarStatus(r.mmol, r.context);
    case 'weight':
      return weightStatus(r.kg, heightCm);
    case 'heartRate':
      return heartRateStatus(r.bpm);
  }
}

/** value + unit as shown on tiles and lists */
export function formatReading(r: Reading, sugarUnit: SugarUnit): { value: string; unit: string } {
  switch (r.kind) {
    case 'bp':
      return { value: `${r.systolic}/${r.diastolic}`, unit: 'mmHg' };
    case 'sugar':
      return { value: formatSugar(r.mmol, sugarUnit), unit: sugarUnit };
    case 'weight':
      return { value: String(Math.round(r.kg * 10) / 10), unit: 'kg' };
    case 'heartRate':
      return { value: String(r.bpm), unit: 'bpm' };
  }
}

/** "Today, 8:10 AM" / "Yesterday, 9:00 PM" / "12 Dec, 8:10 AM" */
export function formatWhen(iso: string, now = new Date()) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86_400_000);
  if (diff === 0) return `Today, ${time}`;
  if (diff === 1) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${time}`;
}

/** newest first, for one metric */
export const readingsOf = <K extends MetricKind>(all: Reading[], kind: K) =>
  all.filter((r): r is ReadingOf<K> => r.kind === kind).sort((a, b) => b.at.localeCompare(a.at));

export const newReadingId = () => `r_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** two weeks of sample readings for the demo patient */
export function demoReadings(now = new Date()): Reading[] {
  const at = (daysAgo: number, h: number, m = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  const sys = [138, 135, 140, 133, 136, 131, 134, 137, 130, 132, 129, 133, 131, 132];
  const dia = [90, 88, 91, 86, 88, 84, 87, 89, 83, 85, 82, 86, 84, 86];
  const hr = [82, 80, 84, 79, 81, 77, 80, 83, 76, 78, 75, 79, 77, 78];
  const out: Reading[] = [];
  sys.forEach((_, i) => {
    const daysAgo = 13 - i;
    out.push({ id: `demo-bp-${i}`, kind: 'bp', at: at(daysAgo, 8, 10), systolic: sys[i], diastolic: dia[i] });
    out.push({ id: `demo-hr-${i}`, kind: 'heartRate', at: at(daysAgo, 8, 10), bpm: hr[i] });
  });
  [6.9, 6.6, 7.1, 6.5, 6.8, 6.3, 6.4].forEach((mmol, i) =>
    out.push({ id: `demo-sugar-${i}`, kind: 'sugar', at: at(12 - i * 2, 7, 45), mmol, context: 'fasting' }),
  );
  [75.4, 75.0, 74.8, 74.2].forEach((kg, i) => out.push({ id: `demo-weight-${i}`, kind: 'weight', at: at(1 + (3 - i) * 4, 7, 30), kg }));
  return out;
}
