// Demo data until the Express API is ready. Shapes loosely follow readme §8.

export const patient = {
  firstName: 'Rakib',
  fullName: 'Rakib Ahmed',
  phone: '+880 1712-345678',
  bloodGroup: 'B+',
  age: 34,
};

export type Doctor = {
  id: string;
  name: string;
  specialty: string;
  hospital: string;
  experienceYears: number;
  rating: number;
  reviews: number;
  fee: number;
  nextSlot: string;
  video: boolean;
  initials: string;
};

export const doctors: Doctor[] = [
  { id: 'd1', name: 'Dr. Mahmud Hasan', specialty: 'Cardiology', hospital: 'Square Hospital, Dhaka', experienceYears: 14, rating: 4.9, reviews: 312, fee: 1200, nextSlot: 'Today, 5:30 PM', video: true, initials: 'MH' },
  { id: 'd2', name: 'Dr. Farzana Yasmin', specialty: 'Gynecology', hospital: 'Labaid Specialized, Dhaka', experienceYears: 11, rating: 4.8, reviews: 228, fee: 1000, nextSlot: 'Tomorrow, 10:00 AM', video: true, initials: 'FY' },
  { id: 'd3', name: 'Dr. Kamrul Islam', specialty: 'General medicine', hospital: 'Popular Diagnostic, Mirpur', experienceYears: 8, rating: 4.7, reviews: 540, fee: 700, nextSlot: 'Today, 7:00 PM', video: true, initials: 'KI' },
  { id: 'd4', name: 'Dr. Nusrat Jahan', specialty: 'Dermatology', hospital: 'Evercare Hospital, Dhaka', experienceYears: 9, rating: 4.6, reviews: 176, fee: 1000, nextSlot: 'Sun, 11:30 AM', video: false, initials: 'NJ' },
  { id: 'd5', name: 'Dr. Tanvir Hossain', specialty: 'Pediatrics', hospital: 'Dhaka Shishu Hospital', experienceYears: 12, rating: 4.9, reviews: 403, fee: 900, nextSlot: 'Tomorrow, 4:00 PM', video: true, initials: 'TH' },
];

export const specialties = ['All', 'General medicine', 'Cardiology', 'Pediatrics', 'Gynecology', 'Dermatology', 'ENT'];

export const nextAppointment = {
  doctor: doctors[0],
  date: 'Today',
  time: '5:30 PM',
  type: 'Video consultation' as const,
  reason: 'Follow-up: blood pressure',
};

export type Medication = { id: string; name: string; dose: string; time: string; taken: boolean };

export const todaysMedications: Medication[] = [
  { id: 'm1', name: 'Amlodipine', dose: '5 mg · 1 tablet', time: '8:00 AM', taken: true },
  { id: 'm2', name: 'Metformin', dose: '500 mg · after lunch', time: '2:00 PM', taken: false },
  { id: 'm3', name: 'Atorvastatin', dose: '10 mg · 1 tablet', time: '10:00 PM', taken: false },
];

export type MetricStatus = 'normal' | 'watch' | 'high';

export type Metric = {
  id: string;
  label: string;
  value: string;
  unit: string;
  icon: string;
  status: MetricStatus;
  statusLabel: string;
  updated: string;
};

export const metrics: Metric[] = [
  { id: 'bp', label: 'Blood pressure', value: '132/86', unit: 'mmHg', icon: 'heart-pulse', status: 'watch', statusLabel: 'Slightly high', updated: 'Today, 8:10 AM' },
  { id: 'sugar', label: 'Blood sugar', value: '6.4', unit: 'mmol/L', icon: 'water', status: 'normal', statusLabel: 'Normal', updated: 'Today, 7:45 AM' },
  { id: 'weight', label: 'Weight', value: '74.2', unit: 'kg', icon: 'scale-bathroom', status: 'normal', statusLabel: 'Normal', updated: 'Yesterday' },
  { id: 'pulse', label: 'Heart rate', value: '78', unit: 'bpm', icon: 'heart-outline', status: 'normal', statusLabel: 'Normal', updated: 'Today, 8:10 AM' },
];

export type RecordKind = 'report' | 'prescription' | 'imaging';

export type MedicalRecord = {
  id: string;
  title: string;
  kind: RecordKind;
  source: string;
  date: string;
  aiExplained: boolean;
};

export const records: MedicalRecord[] = [
  { id: 'r1', title: 'Complete Blood Count (CBC)', kind: 'report', source: 'Popular Diagnostic', date: '12 Dec 2026', aiExplained: true },
  { id: 'r2', title: 'Prescription — Dr. Mahmud Hasan', kind: 'prescription', source: 'Video consultation', date: '28 Nov 2026', aiExplained: false },
  { id: 'r3', title: 'Lipid profile', kind: 'report', source: 'Ibn Sina Diagnostic', date: '28 Nov 2026', aiExplained: true },
  { id: 'r4', title: 'Chest X-ray (PA view)', kind: 'imaging', source: 'Labaid Diagnostic', date: '02 Oct 2026', aiExplained: false },
  { id: 'r5', title: 'Prescription — Dr. Kamrul Islam', kind: 'prescription', source: 'In-person visit', date: '15 Sep 2026', aiExplained: false },
];

export type ChatMessage = { id: string; role: 'user' | 'assistant'; text: string; sources?: string[] };

export const sampleChat: ChatMessage[] = [
  {
    id: 'c1',
    role: 'user',
    text: 'My CBC report says hemoglobin 11.2. Is that low?',
  },
  {
    id: 'c2',
    role: 'assistant',
    text:
      'For adult men, hemoglobin is usually between about 13.5 and 17.5 g/dL, so 11.2 is below the typical range. Common reasons include iron deficiency, blood loss or other conditions. This is general information, not a diagnosis. Please discuss this result with your doctor, who can consider your full history.',
    sources: ['WHO — Haemoglobin concentrations', 'DGHS Bangladesh clinical guideline'],
  },
];

export const suggestedPrompts = [
  'Explain my latest report',
  'What does high cholesterol mean?',
  'Side effects of Metformin',
  'When should I see a doctor for fever?',
];
