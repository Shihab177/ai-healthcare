import type { Href } from 'expo-router';
import { useSyncExternalStore } from 'react';

import type { IconName } from '@/components/icon';
import { appointmentsStore, dhakaDay, formatTime, relativeDay } from '@/lib/appointments-store';

/**
 * Demo in-app inbox until the notifications API is ready.
 * TODO: GET /notifications, PATCH /notifications/:id/read, POST /notifications/read-all (readme §8 `notifications`).
 */
export type NotificationType = 'appointment' | 'medication' | 'doctor' | 'report' | 'follow_up' | 'security';

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  readAt?: string;
  /** where tapping the notification goes */
  href?: Href;
};

export const typeMeta: Record<NotificationType, { label: string; icon: IconName }> = {
  appointment: { label: 'Appointment', icon: 'calendar-clock' },
  medication: { label: 'Medicine', icon: 'pill' },
  doctor: { label: 'Doctor update', icon: 'message-text-outline' },
  report: { label: 'Report', icon: 'file-document-outline' },
  follow_up: { label: 'Follow-up', icon: 'calendar-refresh' },
  security: { label: 'Account', icon: 'shield-lock-outline' },
};

const MIN = 60_000;
const HOUR = 60 * MIN;

function seed(): AppNotification[] {
  const now = Date.now();
  const ago = (ms: number) => new Date(now - ms).toISOString();
  const apt = appointmentsStore.get().appointments.find((a) => a.id === 'apt_demo1');

  const list: AppNotification[] = [
    {
      id: 'n2',
      type: 'medication',
      title: 'Medicine reminder',
      body: 'Metformin 500 mg is due now. Mark it as taken on Home.',
      createdAt: ago(25 * MIN),
      href: '/',
    },
    {
      id: 'n3',
      type: 'report',
      title: 'AI explanation ready',
      body: 'Your Complete Blood Count (CBC) report has a plain-language explanation.',
      createdAt: ago(3 * HOUR),
      href: '/records',
    },
    {
      id: 'n4',
      type: 'doctor',
      title: 'Dr. Mahmud Hasan sent a note',
      body: 'Please bring your last 7 days of blood pressure readings to the follow-up.',
      createdAt: ago(20 * HOUR),
      readAt: ago(19 * HOUR),
      href: '/doctor/d1',
    },
    {
      id: 'n5',
      type: 'security',
      title: 'New sign-in to your account',
      body: 'Signed in on a new device. If this was not you, change your password now.',
      createdAt: ago(26 * HOUR),
      readAt: ago(25 * HOUR),
      href: '/account/privacy',
    },
    {
      id: 'n6',
      type: 'follow_up',
      title: 'Follow-up due with Dr. Kamrul Islam',
      body: 'It has been 3 months since your last visit. Book a check-up when you are ready.',
      createdAt: ago(3 * 24 * HOUR),
      readAt: ago(3 * 24 * HOUR - HOUR),
      href: '/doctor/d3',
    },
    {
      id: 'n7',
      type: 'report',
      title: 'Lipid profile uploaded',
      body: 'Your report from Ibn Sina Diagnostic was added to your records.',
      createdAt: ago(22 * 24 * HOUR),
      readAt: ago(22 * 24 * HOUR - HOUR),
      href: '/records',
    },
  ];

  if (apt) {
    const day = relativeDay(apt.startsAt);
    const when = day === 'Today' || day === 'Tomorrow' ? day.toLowerCase() : `on ${day}`;
    list.unshift({
      id: 'n1',
      type: 'appointment',
      title: `Video consultation ${when} at ${formatTime(apt.startsAt)}`,
      body: 'With Dr. Mahmud Hasan. You can join the call from 10 minutes before.',
      createdAt: ago(10 * MIN),
      href: `/appointment/${apt.id}`,
    });
  }
  return list;
}

let notifications = seed();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const notificationsStore = {
  get: () => notifications,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  markRead: (id: string) => {
    if (!notifications.some((n) => n.id === id && !n.readAt)) return;
    const at = new Date().toISOString();
    notifications = notifications.map((n) => (n.id === id ? { ...n, readAt: at } : n));
    emit();
  },
  markAllRead: () => {
    if (!notifications.some((n) => !n.readAt)) return;
    const at = new Date().toISOString();
    notifications = notifications.map((n) => (n.readAt ? n : { ...n, readAt: at }));
    emit();
  },
  remove: (id: string) => {
    notifications = notifications.filter((n) => n.id !== id);
    emit();
  },
};

export function useNotifications() {
  return useSyncExternalStore(notificationsStore.subscribe, notificationsStore.get, notificationsStore.get);
}

export function useUnreadCount() {
  return useNotifications().filter((n) => !n.readAt).length;
}

/** "Today" / "Yesterday" / "Earlier" by Dhaka calendar day */
export function dayGroup(iso: string, now = new Date()) {
  const day = dhakaDay(new Date(iso));
  if (day === dhakaDay(now)) return 'Today';
  if (day === dhakaDay(new Date(now.getTime() - 24 * HOUR))) return 'Yesterday';
  return 'Earlier';
}

/** "Just now", "25 min ago", "3 h ago", else the Dhaka date */
export function timeAgo(iso: string, now = Date.now()) {
  const diff = now - new Date(iso).getTime();
  if (diff < MIN) return 'Just now';
  if (diff < HOUR) return `${Math.floor(diff / MIN)} min ago`;
  if (diff < 24 * HOUR) return `${Math.floor(diff / HOUR)} h ago`;
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short' }).format(new Date(iso));
}
