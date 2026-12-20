import { useSyncExternalStore } from 'react';

import { doctors, type Doctor } from '@/lib/mock-data';

/**
 * Demo booking "server" until the Express appointments API is ready.
 * TODO: GET /doctors/:id/slots, POST /appointments (the API owns slot locking and double-booking checks).
 *
 * Times are stored as UTC ISO strings and always shown in Bangladesh time (readme §3.5: time-zone-safe).
 */
export const TIME_ZONE = 'Asia/Dhaka';
/** how long a chosen slot is held for the patient before it is released (readme §3.5: slot locking + expiry) */
export const HOLD_MINUTES = 5;
export const BOOKING_DAYS = 7;

export type ConsultationType = 'video' | 'in_person';
export type AppointmentStatus = 'requested' | 'confirmed' | 'cancelled' | 'completed';

export type Slot = { id: string; doctorId: string; startsAt: string; available: boolean };

export type Appointment = {
  id: string;
  doctorId: string;
  slotId: string;
  startsAt: string;
  type: ConsultationType;
  reason: string;
  patientName: string;
  fee: number;
  status: AppointmentStatus;
  createdAt: string;
};

export type Hold = { slotId: string; expiresAt: number };

// clinic hours in Dhaka time; each doctor works a different pattern
const hoursByDoctor: Record<string, number[]> = {
  d1: [10, 11, 17, 18, 19],
  d2: [9, 10, 11, 15, 16],
  d3: [16, 17, 18, 19, 20],
  d4: [11, 12, 15, 16],
  d5: [9, 10, 16, 17, 18],
};

const DHAKA_OFFSET_MIN = 6 * 60; // UTC+6, no DST

/** calendar day (YYYY-MM-DD) in Dhaka for a moment */
export function dhakaDay(date: Date) {
  return new Date(date.getTime() + DHAKA_OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

/** next BOOKING_DAYS calendar days in Dhaka, starting today */
export function bookingDays(now = new Date()) {
  const start = new Date(`${dhakaDay(now)}T00:00:00Z`);
  return Array.from({ length: BOOKING_DAYS }, (_, i) =>
    new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10),
  );
}

// small stable hash so the same slots look "already booked" on every visit
function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const booked = new Set<string>();
let appointments: Appointment[] = [];
let hold = null as Hold | null;
const listeners = new Set<() => void>();
let snapshot: { appointments: Appointment[]; hold: Hold | null } = { appointments, hold };
const emit = () => {
  snapshot = { appointments, hold };
  listeners.forEach((l) => l());
};

/** slots for one doctor on one Dhaka day (YYYY-MM-DD), each 30 min */
export function slotsFor(doctorId: string, day: string, now = new Date()): Slot[] {
  const hours = hoursByDoctor[doctorId] ?? [10, 11, 12];
  const slots: Slot[] = [];
  for (const h of hours) {
    for (const m of [0, 30]) {
      const local = `${day}T${String(h).padStart(2, '0')}:${m === 0 ? '00' : '30'}:00`;
      const startsAt = new Date(new Date(`${local}Z`).getTime() - DHAKA_OFFSET_MIN * 60_000).toISOString();
      const id = `${doctorId}@${startsAt}`;
      const past = new Date(startsAt).getTime() <= now.getTime() + 30 * 60_000;
      const takenByOthers = hash(id) % 3 === 0;
      slots.push({ id, doctorId, startsAt, available: !past && !takenByOthers && !booked.has(id) });
    }
  }
  return slots;
}

export function findSlot(slotId: string) {
  const [doctorId, startsAt] = slotId.split('@');
  if (!doctorId || !startsAt) return null;
  return slotsFor(doctorId, dhakaDay(new Date(startsAt))).find((s) => s.id === slotId) ?? null;
}

export function feeFor(doctor: Doctor, type: ConsultationType) {
  return type === 'video' ? (doctor.videoFee ?? doctor.fee) : doctor.fee;
}

export const appointmentsStore = {
  get: () => snapshot,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** hold a slot for HOLD_MINUTES; returns an error message, or null */
  holdSlot: (slotId: string): string | null => {
    const slot = findSlot(slotId);
    if (!slot || !slot.available) return 'This time was just taken. Please pick another slot.';
    hold = { slotId, expiresAt: Date.now() + HOLD_MINUTES * 60_000 };
    emit();
    return null;
  },
  releaseHold: () => {
    if (!hold) return;
    hold = null;
    emit();
  },
  /** confirm the held slot. Returns the appointment, or an error message. */
  book: (input: {
    doctorId: string;
    slotId: string;
    type: ConsultationType;
    reason: string;
    patientName: string;
  }): Appointment | string => {
    if (!hold || hold.slotId !== input.slotId) return 'Your slot hold was released. Please pick a time again.';
    if (Date.now() > hold.expiresAt) {
      hold = null;
      emit();
      return `Your ${HOLD_MINUTES}-minute hold expired. Please pick a time again.`;
    }
    const doctor = doctors.find((d) => d.id === input.doctorId);
    const slot = findSlot(input.slotId);
    if (!doctor || !slot || !slot.available) return 'This time is no longer available. Please pick another slot.';

    const appointment: Appointment = {
      id: `apt_${Date.now().toString(36)}`,
      doctorId: doctor.id,
      slotId: slot.id,
      startsAt: slot.startsAt,
      type: input.type,
      reason: input.reason.trim(),
      patientName: input.patientName,
      fee: feeFor(doctor, input.type),
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };
    booked.add(slot.id);
    appointments = [appointment, ...appointments];
    hold = null;
    emit();
    return appointment;
  },
};

export function useAppointments() {
  return useSyncExternalStore(appointmentsStore.subscribe, appointmentsStore.get, appointmentsStore.get);
}

// ---- display helpers (always Dhaka time) ----

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, ...opts });
const timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });

export const formatTime = (iso: string) => timeFmt.format(new Date(iso));
/** e.g. "Mon, 21 Dec 2026" */
export const formatDate = (iso: string) =>
  fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

/** label parts for a day chip: { weekday: "Today" | "Mon", day: "21", month: "Dec" } */
export function dayLabel(day: string, index: number) {
  const date = new Date(`${day}T06:00:00Z`); // noon in Dhaka, safely inside the day
  return {
    weekday: index === 0 ? 'Today' : index === 1 ? 'Tmrw' : fmt({ weekday: 'short' }).format(date),
    day: fmt({ day: 'numeric' }).format(date),
    month: fmt({ month: 'short' }).format(date),
  };
}

/** morning / afternoon / evening bucket by Dhaka hour */
export function partOfDay(iso: string) {
  const hour = new Date(new Date(iso).getTime() + DHAKA_OFFSET_MIN * 60_000).getUTCHours();
  return hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
}
