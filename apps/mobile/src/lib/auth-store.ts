import { useSyncExternalStore } from 'react';

import { demoReadings, newReadingId, readingsOf, type NewReading, type Reading } from '@/lib/health';
import { patient, todaysMedications, type Medication } from '@/lib/mock-data';

/**
 * Demo auth state until the Express auth API is connected.
 * TODO: call POST /auth/otp/request and /auth/otp/verify, and keep tokens in expo-secure-store.
 */
export const DEMO_OTP = '123456';
/** demo account that exists from the start */
export const DEMO_ACCOUNT = { phone: '+8801712345678', password: 'Health123' };

export type Gender = 'male' | 'female' | 'other';

export type Registration = {
  fullName: string;
  dob: string; // DD/MM/YYYY
  gender: Gender;
  email?: string;
};

export type OtpMode = 'login' | 'register' | 'reset';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as const;

export type MedicalInfo = {
  allergies: string[];
  conditions: string[];
  heightCm: number | null;
  emergencyContact: { name: string; relation: string; phone: string } | null; // phone in +8801XXXXXXXXX
};

/** fields the user changed in Edit profile / medical info (merged over the profile) */
export type ProfileEdits = Partial<{
  fullName: string;
  email: string;
  dob: string;
  gender: Gender;
  bloodGroup: string | null;
  medical: MedicalInfo;
  /** medicines the patient takes now (drives Home, reminders and the medicine check) */
  medications: Medication[];
  /** health overview readings (BP, sugar, weight, heart rate); weight lives only here */
  readings: Reading[];
}>;

/** the demo patient's record; a newly registered user starts with nothing */
const DEMO_MEDICAL: MedicalInfo = {
  allergies: ['Penicillin', 'Dust'],
  conditions: ['High blood pressure', 'Type 2 diabetes'],
  heightCm: 172,
  emergencyContact: { name: 'Nasrin Ahmed', relation: 'Wife', phone: '+8801811223344' },
};
const EMPTY_MEDICAL: MedicalInfo = { allergies: [], conditions: [], heightCm: null, emergencyContact: null };

/** current user's medicines, outside React (used by the demo API) */
export function currentMedications(s: AuthState = state): Medication[] {
  return s.edits.medications ?? (s.profile ? [] : todaysMedications);
}

const DEMO_READINGS = demoReadings();

/** current user's health readings, outside React */
export function currentReadings(s: AuthState = state): Reading[] {
  return s.edits.readings ?? (s.profile ? [] : DEMO_READINGS);
}

/** current user's medical info, outside React (used by the demo API) */
export function currentMedicalInfo(s: AuthState = state): MedicalInfo {
  return s.edits.medical ?? (s.profile ? EMPTY_MEDICAL : DEMO_MEDICAL);
}

/** demo patient's date of birth (matches patient.age) */
const DEMO_DOB = '12/03/1992';

type AuthState = {
  loggedIn: boolean;
  phone: string | null;
  /** what the OTP screen is verifying for */
  mode: OtpMode;
  /** profile entered on the register screen (null otherwise) */
  profile: Registration | null;
  /** reset flow: true once the OTP was verified, so a new password may be set */
  resetVerified: boolean;
  edits: ProfileEdits;
};

const initial: AuthState = { loggedIn: false, phone: null, mode: 'login', profile: null, resetVerified: false, edits: {} };
let state: AuthState = initial;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Demo "server": phone -> password. Never store real passwords like this; the API hashes them (Argon2). */
const passwords = new Map<string, string>([[DEMO_ACCOUNT.phone, DEMO_ACCOUNT.password]]);
let pendingPassword: string | null = null;

export const authStore = {
  get: () => state,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** phone + password login. Returns an error message, or null on success. */
  loginWithPassword: (phone: string, password: string): string | null => {
    const saved = passwords.get(phone);
    if (!saved) return 'No account found for this number. Create an account first.';
    if (saved !== password) return 'Wrong password. Try again or reset it.';
    state = { ...initial, loggedIn: true, phone };
    emit();
    return null;
  },
  /** OTP login: remember which number the code was sent to */
  requestOtp: (phone: string) => {
    state = { ...state, phone, mode: 'login', profile: null };
    emit();
  },
  /** register: keep the new profile + password until the number is verified */
  requestRegistrationOtp: (phone: string, profile: Registration, password: string) => {
    pendingPassword = password;
    state = { ...state, phone, mode: 'register', profile };
    emit();
  },
  /** forgot password: returns an error message, or null when the OTP was sent */
  requestResetOtp: (phone: string): string | null => {
    if (!passwords.has(phone)) return 'No account found for this number.';
    state = { ...state, phone, mode: 'reset', profile: null, resetVerified: false };
    emit();
    return null;
  },
  verifyOtp: (code: string) => {
    if (code !== DEMO_OTP) return false;
    if (state.mode === 'reset') {
      state = { ...state, resetVerified: true };
    } else {
      if (state.mode === 'register' && state.phone && pendingPassword) {
        passwords.set(state.phone, pendingPassword);
        pendingPassword = null;
      }
      state = { ...state, loggedIn: true };
    }
    emit();
    return true;
  },
  /** after a verified reset OTP */
  setNewPassword: (password: string) => {
    if (!state.phone || !state.resetVerified) return false;
    passwords.set(state.phone, password);
    state = { ...initial };
    emit();
    return true;
  },
  /** save profile changes (TODO: PATCH /patients/me once the API is connected) */
  updateProfile: (patch: ProfileEdits) => {
    state = { ...state, edits: { ...state.edits, ...patch } };
    emit();
  },
  addReading: (r: NewReading) => {
    const readings = [...currentReadings(), { ...r, id: newReadingId() } as Reading];
    state = { ...state, edits: { ...state.edits, readings } };
    emit();
  },
  removeReading: (id: string) => {
    const readings = currentReadings().filter((r) => r.id !== id);
    state = { ...state, edits: { ...state.edits, readings } };
    emit();
  },
  setMedications: (medications: Medication[]) => {
    state = { ...state, edits: { ...state.edits, medications } };
    emit();
  },
  logout: () => {
    state = initial;
    emit();
  },
};

/** Password rules shared by register and reset: 8+ chars, a letter and a number. */
export function passwordError(pw: string): string | null {
  if (pw.length < 8) return 'Use at least 8 characters';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Use letters and numbers';
  return null;
}

/** 0–4 score for the strength meter */
export function passwordStrength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  else if (/\d/.test(pw) && /[A-Za-z]/.test(pw)) s = Math.max(s, 1);
  return Math.min(s, 4);
}

export function useAuth() {
  return useSyncExternalStore(authStore.subscribe, authStore.get, authStore.get);
}

/** Name/phone to show in the app: the registered profile, else the demo patient. */
export function useCurrentUser() {
  const auth = useAuth();
  const { profile, phone, edits } = auth;
  const fullName = edits.fullName ?? profile?.fullName ?? patient.fullName;
  const dob = edits.dob ?? profile?.dob ?? DEMO_DOB;
  const parts = fullName.trim().split(/\s+/);
  return {
    fullName,
    firstName: parts[0],
    initials: (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase(),
    phone: phone ? formatBdPhone(phone) : patient.phone,
    dob,
    age: ageFromDob(dob),
    gender: edits.gender ?? profile?.gender ?? ('male' as Gender),
    email: edits.email ?? profile?.email ?? '',
    /** not collected at sign-up; the user adds it in Edit profile or medical info */
    bloodGroup: edits.bloodGroup !== undefined ? edits.bloodGroup : profile ? null : patient.bloodGroup,
    medical: currentMedicalInfo(auth),
    medications: currentMedications(auth),
    readings: currentReadings(auth),
    /** latest weight reading (the single source for weight) */
    weightKg: readingsOf(currentReadings(auth), 'weight')[0]?.kg ?? null,
    isNew: !!profile,
  };
}

function ageFromDob(dob: string) {
  const [d, m, y] = dob.split('/').map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age;
}

/** Bangladesh mobile: 01[3-9] + 8 digits. Accepts with/without leading 0. Returns +8801XXXXXXXXX or null. */
export function normalizeBdPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '').replace(/^880/, '');
  const local = digits.startsWith('0') ? digits : `0${digits}`;
  return /^01[3-9]\d{8}$/.test(local) ? `+88${local}` : null;
}

/** Validates DD/MM/YYYY: a real calendar date, not in the future, age under 120. Returns an error or null. */
export function dobError(input: string): string | null {
  const m = input.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return 'Use the format DD/MM/YYYY';
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return 'This date does not exist';
  const now = new Date();
  if (date > now) return 'Date of birth cannot be in the future';
  if (now.getFullYear() - y > 120) return 'Please check the year';
  return null;
}

/** Inserts slashes while typing: 12031992 -> 12/03/1992 */
export function maskDob(input: string) {
  const d = input.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

export function formatBdPhone(e164: string) {
  // +8801712345678 -> +880 1712-345678
  const m = e164.match(/^\+880(\d{4})(\d{6})$/);
  return m ? `+880 ${m[1]}-${m[2]}` : e164;
}
