import { useSyncExternalStore } from 'react';

import { doctors, patient, type Doctor } from '@/lib/mock-data';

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
  /** set when the patient cancels */
  cancelledAt?: string;
  cancelReason?: string;
  /** start time before the latest reschedule */
  rescheduledFrom?: string;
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
let appointments: Appointment[] = [seedAppointment(), seedPastAppointment()];

/** demo: a completed in-person visit 5 days ago, for the after-visit summary and review screens */
function seedPastAppointment(): Appointment {
  const doctor = doctors[2];
  const day = new Date(`${dhakaDay(new Date())}T00:00:00Z`).getTime() - 5 * 86_400_000;
  const startsAt = dhakaTime(new Date(day).toISOString().slice(0, 10), 19, 0);
  return {
    id: 'apt_demo_past',
    doctorId: doctor.id,
    slotId: `${doctor.id}@${startsAt}`,
    startsAt,
    type: 'in_person',
    reason: 'Fever and sore throat',
    patientName: patient.fullName,
    fee: feeFor(doctor, 'in_person'),
    status: 'completed',
    createdAt: startsAt,
  };
}

/** demo: an already-booked video follow-up today at 5:30 PM Dhaka time (tomorrow if that has passed) */
function seedAppointment(): Appointment {
  const now = new Date();
  const doctor = doctors[0];
  let startsAt = dhakaTime(dhakaDay(now), 17, 30);
  if (new Date(startsAt).getTime() < now.getTime()) startsAt = dhakaTime(bookingDays(now)[1], 17, 30);
  const slotId = `${doctor.id}@${startsAt}`;
  booked.add(slotId);
  return {
    id: 'apt_demo1',
    doctorId: doctor.id,
    slotId,
    startsAt,
    type: 'video',
    reason: 'Follow-up: blood pressure',
    patientName: patient.fullName,
    fee: feeFor(doctor, 'video'),
    status: 'confirmed',
    createdAt: now.toISOString(),
  };
}
let hold = null as Hold | null;
const listeners = new Set<() => void>();
let snapshot: { appointments: Appointment[]; hold: Hold | null } = { appointments, hold };
const emit = () => {
  snapshot = { appointments, hold };
  listeners.forEach((l) => l());
};

/** UTC ISO string for a wall-clock time on a Dhaka day (YYYY-MM-DD) */
export function dhakaTime(day: string, hour: number, minute: number) {
  const local = `${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`;
  return new Date(new Date(local).getTime() - DHAKA_OFFSET_MIN * 60_000).toISOString();
}

/** slots for one doctor on one Dhaka day (YYYY-MM-DD), each 30 min */
export function slotsFor(doctorId: string, day: string, now = new Date()): Slot[] {
  const hours = hoursByDoctor[doctorId] ?? [10, 11, 12];
  const slots: Slot[] = [];
  for (const h of hours) {
    for (const m of [0, 30]) {
      const startsAt = dhakaTime(day, h, m);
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

/** free reschedule/cancel until this many hours before the start (readme §3.5: cancellation policy) */
export const CHANGE_CUTOFF_HOURS = 2;

/** can the patient still reschedule or cancel this appointment? */
export function canChange(a: Appointment, now = Date.now()) {
  return a.status === 'confirmed' && new Date(a.startsAt).getTime() - now > CHANGE_CUTOFF_HOURS * 3_600_000;
}

function replace(id: string, patch: (a: Appointment) => Appointment) {
  appointments = appointments.map((a) => (a.id === id ? patch(a) : a));
  emit();
}

/** shared checks for confirming a held slot */
function checkHold(slotId: string): string | null {
  if (!hold || hold.slotId !== slotId) return 'Your slot hold was released. Please pick a time again.';
  if (Date.now() > hold.expiresAt) {
    hold = null;
    emit();
    return `Your ${HOLD_MINUTES}-minute hold expired. Please pick a time again.`;
  }
  const slot = findSlot(slotId);
  if (!slot || !slot.available) return 'This time is no longer available. Please pick another slot.';
  return null;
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
    const err = checkHold(input.slotId);
    if (err) return err;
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
  /** move a confirmed appointment to the held slot (same doctor). Returns the updated appointment, or an error. */
  reschedule: (id: string, slotId: string, type: ConsultationType): Appointment | string => {
    const current = appointments.find((a) => a.id === id);
    if (!current || !canChange(current)) return `Changes are only possible up to ${CHANGE_CUTOFF_HOURS} hours before the appointment.`;
    const err = checkHold(slotId);
    if (err) return err;
    const doctor = doctors.find((d) => d.id === current.doctorId)!;
    const slot = findSlot(slotId)!;
    booked.delete(current.slotId);
    booked.add(slot.id);
    hold = null;
    const updated: Appointment = {
      ...current,
      slotId: slot.id,
      startsAt: slot.startsAt,
      type,
      fee: feeFor(doctor, type),
      rescheduledFrom: current.startsAt,
    };
    replace(id, () => updated);
    return updated;
  },
  /** cancel and free the slot. Returns an error message, or null. */
  cancel: (id: string, reason: string): string | null => {
    const current = appointments.find((a) => a.id === id);
    if (!current || !canChange(current)) return `Cancelling is only possible up to ${CHANGE_CUTOFF_HOURS} hours before the appointment.`;
    booked.delete(current.slotId);
    replace(id, (a) => ({ ...a, status: 'cancelled', cancelledAt: new Date().toISOString(), cancelReason: reason }));
    return null;
  },
  /** pre-consultation note for the doctor */
  updateReason: (id: string, reason: string) => replace(id, (a) => ({ ...a, reason: reason.trim() })),
};

/** confirmed appointments that have not ended yet (30 min visits), soonest first */
export function upcomingAppointments(list: Appointment[], now = Date.now()) {
  return list
    .filter((a) => a.status === 'confirmed' && new Date(a.startsAt).getTime() + 30 * 60_000 > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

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

/** "Today", "Tomorrow" or e.g. "Wed, 23 Dec" */
export function relativeDay(iso: string, now = new Date()) {
  const day = dhakaDay(new Date(iso));
  const [today, tomorrow] = bookingDays(now);
  if (day === today) return 'Today';
  if (day === tomorrow) return 'Tomorrow';
  return fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));
}
