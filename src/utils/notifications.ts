/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Capacitor } from '@capacitor/core';
import { LocalNotifications, LocalNotificationSchema } from '@capacitor/local-notifications';
import {
  DeviceNotificationSettings,
  HouseholdMember,
  LaundryLoad,
  InAppAlert,
  WeeklyAllocation,
  getOccupantDisplayName,
  isSharedOccupant,
} from '../types/laundry';
import {
  getTodayKolkata,
  getCurrentKolkataTime,
  formatKolkataDisplay,
  addDays,
  getCurrentKolkataDayOfWeek,
} from './kolkataDate';

const STORAGE_SETTINGS_KEY = 'family_laundry_device_notifications_v1';
const STORAGE_NOTIFIED_KEY = 'family_laundry_notified_loads_v1';
const ANDROID_CHANNEL_ID = 'laundry_reminders';
const SCHEDULED_ID_MIN = 10000;
const SCHEDULED_ID_MAX = 19999;
const TEST_NOTIFICATION_ID = 99999;

export const DEFAULT_NOTIFICATION_SETTINGS: DeviceNotificationSettings = {
  enabled: false,
  occupant: '', // Unselected on a fresh device
  reminderTime: '08:00',
  notifyBedding: true,
};

let lastNotificationError: string | null = null;
let cachedRegistration: ServiceWorkerRegistration | null = null;

export function getLastNotificationError(): string | null {
  return lastNotificationError;
}

export function clearLastNotificationError(): void {
  lastNotificationError = null;
}

const REMINDER_TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Validates HH:MM (24h) reminder time strings, falling back to '08:00' if malformed.
 */
export function sanitizeReminderTime(time: unknown): string {
  if (typeof time === 'string' && REMINDER_TIME_REGEX.test(time.trim())) {
    return time.trim();
  }
  return '08:00';
}

/**
 * Loads device-specific notification preferences from localStorage
 */
export function getDeviceNotificationSettings(): DeviceNotificationSettings {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      occupant: typeof parsed.occupant === 'string' ? parsed.occupant : '',
      reminderTime: sanitizeReminderTime(parsed.reminderTime),
      notifyBedding: parsed.notifyBedding ?? true,
    };
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

/**
 * Saves device-specific notification preferences to localStorage
 */
export function saveDeviceNotificationSettings(settings: DeviceNotificationSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Failed to save notification settings:', err);
  }
}

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function isServiceWorkerSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

async function ensureNativeChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  if (Capacitor.getPlatform() === 'android') {
    try {
      await LocalNotifications.createChannel({
        id: ANDROID_CHANNEL_ID,
        name: 'Laundry Reminders',
        description: 'Reminders for household laundry turns and shared laundry days',
        importance: 4,
        vibration: true,
      });
    } catch (err) {
      console.warn('Failed to create Android notification channel:', err);
    }
  }
}

function mapCapacitorPermission(state: string): NotificationPermission {
  if (state === 'granted') return 'granted';
  if (state === 'denied') return 'denied';
  return 'default';
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (Capacitor.isNativePlatform() || !isServiceWorkerSupported()) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    cachedRegistration = registration;
    return registration;
  } catch (err) {
    const errorMsg = (err as Error)?.message || 'Failed to register service worker';
    console.warn('Service worker registration failed:', err);
    lastNotificationError = `Service Worker registration error: ${errorMsg}`;
    return null;
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (Capacitor.isNativePlatform()) {
    try {
      const result = await LocalNotifications.requestPermissions();
      const mapped = mapCapacitorPermission(result.display);
      if (mapped === 'granted') {
        await ensureNativeChannel();
        lastNotificationError = null;
      }
      return mapped;
    } catch (err) {
      const errorMsg = (err as Error)?.message || 'Failed to request native notification permission';
      console.warn('Error requesting native notification permission:', err);
      lastNotificationError = errorMsg;
      return 'denied';
    }
  }

  if (!isBrowserNotificationSupported()) {
    lastNotificationError = 'Notification API not supported on this device/browser.';
    return 'unsupported';
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted' && isServiceWorkerSupported()) {
      await registerServiceWorker();
    }
    return permission;
  } catch (err) {
    const errorMsg = (err as Error)?.message || 'Error requesting notification permission';
    console.warn('Error requesting notification permission:', err);
    lastNotificationError = errorMsg;
    return Notification.permission;
  }
}

export interface NotificationDispatchResult {
  success: boolean;
  error?: string;
  method?: 'service_worker' | 'standard_api' | 'capacitor_native';
}

export async function sendBrowserNotification(
  title: string,
  options?: NotificationOptions
): Promise<NotificationDispatchResult> {
  if (!isBrowserNotificationSupported()) {
    const error = 'Browser notification API is not supported on this device.';
    lastNotificationError = error;
    return { success: false, error };
  }

  if (Notification.permission !== 'granted') {
    const error = `Notification permission is not granted (current status: "${Notification.permission}").`;
    lastNotificationError = error;
    return { success: false, error };
  }

  const notificationOptions: NotificationOptions = {
    icon: '/icon.svg',
    badge: '/icon.svg',
    ...options,
  };

  if (isServiceWorkerSupported()) {
    try {
      let reg = cachedRegistration;
      if (!reg) {
        reg = (await navigator.serviceWorker.getRegistration()) || null;
      }
      if (!reg) {
        reg = await registerServiceWorker();
      }

      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, notificationOptions);
        lastNotificationError = null;
        return { success: true, method: 'service_worker' };
      }
    } catch (err) {
      const errMessage = (err as Error)?.message || String(err);
      console.warn('Service worker showNotification failed:', err);
      lastNotificationError = `Service Worker notification error: ${errMessage}`;
    }
  }

  try {
    new Notification(title, notificationOptions);
    lastNotificationError = null;
    return { success: true, method: 'standard_api' };
  } catch (err) {
    const errMessage = (err as Error)?.message || String(err);
    console.warn('Fallback new Notification() failed:', err);
    lastNotificationError = errMessage;
    return { success: false, error: errMessage };
  }
}

export async function sendTestNotification(): Promise<{ success: boolean; error?: string }> {
  const title = '🧺 LaundryLoop Test';
  const body = 'Reminders are working! You will be notified at your scheduled time.';

  if (Capacitor.isNativePlatform()) {
    try {
      let perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'prompt' || perm.display === 'prompt-with-rationale') {
        perm = await LocalNotifications.requestPermissions();
      }
      if (perm.display !== 'granted') {
        return {
          success: false,
          error: 'Notification permission is denied. Please enable it in Android App Settings.',
        };
      }

      await ensureNativeChannel();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_NOTIFICATION_ID,
            title,
            body,
            channelId: ANDROID_CHANNEL_ID,
            schedule: {
              at: new Date(Date.now() + 2000),
              allowWhileIdle: true,
            },
          },
        ],
      });
      lastNotificationError = null;
      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to schedule native test notification.';
      lastNotificationError = message;
      return { success: false, error: message };
    }
  }

  if (!isBrowserNotificationSupported()) {
    return {
      success: false,
      error: 'Browser notifications are not supported on this device. In-app banners will still appear.',
    };
  }

  if (Notification.permission !== 'granted') {
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') {
      return {
        success: false,
        error: 'Notification permission was denied. Enable notifications in your browser settings.',
      };
    }
  }

  const res = await sendBrowserNotification(title, {
    body,
    tag: `laundry-test-${Date.now()}`,
  });
  return { success: res.success, error: res.error };
}

/**
 * Cancels pending scheduled LaundryLoop reminders and schedules OS-level
 * notifications on native Android for the next 14 days.
 */
export async function syncScheduledNativeNotifications(
  loads: LaundryLoad[],
  weeklyAllocation: WeeklyAllocation,
  members: HouseholdMember[],
  settings: DeviceNotificationSettings,
  guestDisplayName?: string
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      return;
    }

    await ensureNativeChannel();

    const pending = await LocalNotifications.getPending();
    const toCancel = pending.notifications
      .filter((n) => n.id >= SCHEDULED_ID_MIN && n.id <= SCHEDULED_ID_MAX)
      .map((n) => ({ id: n.id }));

    if (toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: toCancel });
    }

    if (!settings.enabled || (!settings.occupant && !settings.notifyBedding)) {
      return;
    }

    const [hhRaw, mmRaw] = (settings.reminderTime || '08:00').split(':');
    const hh = String(Number(hhRaw) || 0).padStart(2, '0');
    const mm = String(Number(mmRaw) || 0).padStart(2, '0');

    const todayKolkata = getTodayKolkata();
    const nowMs = Date.now();
    const notificationsToSchedule: LocalNotificationSchema[] = [];
    let nextId = SCHEDULED_ID_MIN;

    for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
      const dateStr = addDays(todayKolkata, dayOffset);
      const scheduledAt = new Date(`${dateStr}T${hh}:${mm}:00+05:30`);
      if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= nowMs + 1000) {
        continue;
      }

      const dayLoads = loads.filter((l) => l.scheduledDate === dateStr);
      const scheduledOwnersForDay = new Set<string>();

      for (const load of dayLoads) {
        if (load.status === 'completed' || load.status === 'skipped') {
          scheduledOwnersForDay.add(load.assignedTo);
          continue;
        }

        const isUsersTurn = Boolean(
          settings.occupant &&
            (load.assignedTo === settings.occupant || load.originalOwner === settings.occupant)
        );
        const isSharedTurn = isSharedOccupant(load.assignedTo, members) && settings.notifyBedding;

        if (!isUsersTurn && !isSharedTurn) {
          continue;
        }

        scheduledOwnersForDay.add(load.assignedTo);

        const occupantName = getOccupantDisplayName(load.assignedTo, members, guestDisplayName);
        const title = isSharedTurn && !isUsersTurn
          ? `🛏️ ${occupantName}`
          : `🧺 Laundry Due Today: ${occupantName}`;
        const body = isSharedTurn && !isUsersTurn
          ? `${occupantName} is scheduled for today.`
          : `Your laundry is scheduled for ${formatKolkataDisplay(dateStr, 'short')}. Status: ${load.status}.`;

        if (nextId <= SCHEDULED_ID_MAX) {
          notificationsToSchedule.push({
            id: nextId++,
            title,
            body,
            channelId: ANDROID_CHANNEL_ID,
            schedule: {
              at: scheduledAt,
              allowWhileIdle: true,
            },
          });
        }
      }

      const dayOfWeek = getCurrentKolkataDayOfWeek(dateStr) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
      const baseOccupant = weeklyAllocation[dayOfWeek];
      if (!baseOccupant) continue;

      const baseDocId = `load_${dateStr}_${baseOccupant}`;
      const baseLoadExists = loads.some(
        (l) => l.id === baseDocId || (l.originalDate === dateStr && l.originalOwner === baseOccupant)
      );

      if (!baseLoadExists && !scheduledOwnersForDay.has(baseOccupant)) {
        const isBaseUsersTurn = Boolean(settings.occupant && baseOccupant === settings.occupant);
        const isBaseSharedTurn = isSharedOccupant(baseOccupant, members) && settings.notifyBedding;

        if ((isBaseUsersTurn || isBaseSharedTurn) && nextId <= SCHEDULED_ID_MAX) {
          const occupantName = getOccupantDisplayName(baseOccupant, members, guestDisplayName);
          const title = isBaseSharedTurn && !isBaseUsersTurn
            ? `🛏️ ${occupantName}`
            : `🧺 Laundry Due Today: ${occupantName}`;
          const body = isBaseSharedTurn && !isBaseUsersTurn
            ? `${occupantName} is scheduled for today.`
            : `Your laundry is scheduled for ${formatKolkataDisplay(dateStr, 'short')}.`;

          notificationsToSchedule.push({
            id: nextId++,
            title,
            body,
            channelId: ANDROID_CHANNEL_ID,
            schedule: {
              at: scheduledAt,
              allowWhileIdle: true,
            },
          });
        }
      }
    }

    if (notificationsToSchedule.length > 0) {
      await LocalNotifications.schedule({ notifications: notificationsToSchedule });
    }
  } catch (err) {
    console.warn('Failed to sync native scheduled notifications:', err);
  }
}

const inMemoryNotifiedLog: Record<string, string> = {};

function getNotifiedLog(): Record<string, string> {
  if (typeof window === 'undefined') return inMemoryNotifiedLog;
  try {
    const raw = localStorage.getItem(STORAGE_NOTIFIED_KEY);
    return raw ? JSON.parse(raw) : inMemoryNotifiedLog;
  } catch {
    return inMemoryNotifiedLog;
  }
}

export function hasBeenNotifiedToday(loadId: string, todayKolkata: string): boolean {
  const log = getNotifiedLog();
  const key = `${todayKolkata}_${loadId}`;
  return Boolean(log[key]);
}

export function markNotifiedToday(loadId: string, todayKolkata: string): void {
  const key = `${todayKolkata}_${loadId}`;
  const nowIso = new Date().toISOString();
  inMemoryNotifiedLog[key] = nowIso;

  if (typeof window === 'undefined') return;
  try {
    const log = getNotifiedLog();
    log[key] = nowIso;

    const cutoffStr = addDays(todayKolkata, -14);

    const pruned: Record<string, string> = {};
    for (const [k, v] of Object.entries(log)) {
      if (k >= cutoffStr) {
        pruned[k] = v;
      }
    }

    localStorage.setItem(STORAGE_NOTIFIED_KEY, JSON.stringify(pruned));
  } catch (err) {
    console.warn('Failed to update notified loads log:', err);
  }
}

export interface CheckRemindersResult {
  inAppAlerts: InAppAlert[];
  sentBrowserNotificationsCount: number;
}

/**
 * Evaluates active loads scheduled for today and dispatches reminders when due.
 */
export async function checkDueReminders(
  loads: LaundryLoad[],
  settings: DeviceNotificationSettings,
  members: HouseholdMember[] = [],
  guestDisplayName?: string
): Promise<CheckRemindersResult> {
  const result: CheckRemindersResult = {
    inAppAlerts: [],
    sentBrowserNotificationsCount: 0,
  };

  if (!settings.enabled) return result;
  if (!settings.occupant && !settings.notifyBedding) return result;

  const todayKolkata = getTodayKolkata();
  const currentTimeKolkata = getCurrentKolkataTime();

  if (currentTimeKolkata < settings.reminderTime) {
    return result;
  }

  const todaysLoads = loads.filter((l) => l.scheduledDate === todayKolkata);

  for (const load of todaysLoads) {
    if (load.status === 'completed' || load.status === 'skipped') {
      continue;
    }

    const isUsersTurn = Boolean(
      settings.occupant &&
        (load.assignedTo === settings.occupant || load.originalOwner === settings.occupant)
    );
    const isSharedTurn = isSharedOccupant(load.assignedTo, members) && settings.notifyBedding;

    if (!isUsersTurn && !isSharedTurn) {
      continue;
    }

    if (hasBeenNotifiedToday(load.id, todayKolkata)) {
      continue;
    }

    const occupantName = getOccupantDisplayName(load.assignedTo, members, guestDisplayName);
    let title = '';
    let message = '';
    let alertType: 'reminder' | 'bedding' = 'reminder';

    if (isUsersTurn) {
      title = `🧺 Laundry Due Today: ${occupantName}`;
      message = `Your laundry is scheduled for today (${formatKolkataDisplay(todayKolkata, 'short')}). Current status: ${load.status}.`;
      alertType = 'reminder';
    } else if (isSharedTurn) {
      title = `🛏️ ${occupantName}`;
      message = `${occupantName} is scheduled for today.`;
      alertType = 'bedding';
    }

    if (!Capacitor.isNativePlatform()) {
      const dispatchResult = await sendBrowserNotification(title, {
        body: message,
        tag: `laundry-${load.id}-${todayKolkata}`,
      });

      if (dispatchResult.success) {
        result.sentBrowserNotificationsCount++;
      }
    }

    result.inAppAlerts.push({
      id: `alert_${load.id}_${Date.now()}`,
      title,
      message,
      type: alertType,
      timestamp: new Date().toISOString(),
    });

    markNotifiedToday(load.id, todayKolkata);
  }

  return result;
}
