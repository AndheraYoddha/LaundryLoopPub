/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DeviceNotificationSettings, LaundryLoad, InAppAlert, getOccupantDisplayName } from '../types/laundry';
import { getTodayKolkata, getCurrentKolkataTime, formatKolkataDisplay } from './kolkataDate';

const STORAGE_SETTINGS_KEY = 'family_laundry_device_notifications_v1';
const STORAGE_NOTIFIED_KEY = 'family_laundry_notified_loads_v1';

export const DEFAULT_NOTIFICATION_SETTINGS: DeviceNotificationSettings = {
  enabled: false,
  occupant: 'Me', // Defaults to Arman
  reminderTime: '08:00',
  notifyBedding: true,
};

// Module-level diagnostic state
let lastNotificationError: string | null = null;
let cachedRegistration: ServiceWorkerRegistration | null = null;

export function getLastNotificationError(): string | null {
  return lastNotificationError;
}

export function clearLastNotificationError(): void {
  lastNotificationError = null;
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
      occupant: parsed.occupant || 'Me',
      reminderTime: parsed.reminderTime || '08:00',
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

/**
 * Checks if browser Notification API is available in current window
 */
export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/**
 * Checks if Service Worker API is available
 */
export function isServiceWorkerSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}

/**
 * Gets the current browser Notification permission
 */
export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

/**
 * Registers the service worker to support mobile notifications in Chrome and Brave
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isServiceWorkerSupported()) {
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

export interface NotificationDiagnosticStatus {
  permission: NotificationPermission | 'unsupported';
  swSupported: boolean;
  swStatus: 'ready' | 'registering' | 'unregistered' | 'unsupported' | 'failed';
  lastError: string | null;
}

/**
 * Returns comprehensive diagnostic status for notifications on this device
 */
export async function getNotificationDiagnosticStatus(): Promise<NotificationDiagnosticStatus> {
  const perm = getNotificationPermission();
  const swSupported = isServiceWorkerSupported();

  let swStatus: NotificationDiagnosticStatus['swStatus'] = 'unregistered';
  if (!swSupported) {
    swStatus = 'unsupported';
  } else if (lastNotificationError?.startsWith('Service Worker registration error')) {
    swStatus = 'failed';
  } else {
    try {
      const reg = cachedRegistration || (await navigator.serviceWorker.getRegistration());
      if (reg) {
        if (reg.active) {
          swStatus = 'ready';
        } else if (reg.installing || reg.waiting) {
          swStatus = 'registering';
        } else {
          swStatus = 'ready';
        }
      } else {
        swStatus = 'unregistered';
      }
    } catch {
      swStatus = 'failed';
    }
  }

  return {
    permission: perm,
    swSupported,
    swStatus,
    lastError: lastNotificationError,
  };
}

/**
 * Requests browser permission for notifications and ensures service worker is registered
 */
export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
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
  method?: 'service_worker' | 'standard_api';
}

/**
 * Triggers a native notification using ServiceWorkerRegistration.showNotification()
 * which is required on Android Chrome/Brave, falling back to new Notification()
 * only when ServiceWorker is unavailable.
 */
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

  // 1. First preference: ServiceWorkerRegistration.showNotification()
  // This is the only API that works on mobile Chrome and Brave (Android),
  // which reject `new Notification()` with "Illegal constructor".
  if (isServiceWorkerSupported()) {
    try {
      let reg = cachedRegistration;
      if (!reg) {
        // Attempt fast getRegistration or ready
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
      // Continue to try fallback below
    }
  }

  // 2. Fallback: new Notification() for legacy/desktop browsers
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

// In-memory fallback for environments where window.localStorage is not accessible
const inMemoryNotifiedLog: Record<string, string> = {};

/**
 * Retrieves the log of already notified load IDs for this device
 */
function getNotifiedLog(): Record<string, string> {
  if (typeof window === 'undefined') return inMemoryNotifiedLog;
  try {
    const raw = localStorage.getItem(STORAGE_NOTIFIED_KEY);
    return raw ? JSON.parse(raw) : inMemoryNotifiedLog;
  } catch {
    return inMemoryNotifiedLog;
  }
}

/**
 * Checks if this load on this day has already been notified on this device
 */
export function hasBeenNotifiedToday(loadId: string, todayKolkata: string): boolean {
  const log = getNotifiedLog();
  const key = `${todayKolkata}_${loadId}`;
  return Boolean(log[key]);
}

/**
 * Records that a load reminder was dispatched on this date
 */
export function markNotifiedToday(loadId: string, todayKolkata: string): void {
  const key = `${todayKolkata}_${loadId}`;
  const nowIso = new Date().toISOString();
  inMemoryNotifiedLog[key] = nowIso;

  if (typeof window === 'undefined') return;
  try {
    const log = getNotifiedLog();
    log[key] = nowIso;

    // Clean up entries older than 14 days to keep storage lean
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 14);
    const cutoffStr = cutoffDate.toISOString().slice(0, 10);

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
 * Checks timing, occupant assignment, bedding day, and duplicate prevention.
 */
export async function checkDueReminders(
  loads: LaundryLoad[],
  settings: DeviceNotificationSettings,
  guestDisplayName?: string
): Promise<CheckRemindersResult> {
  const result: CheckRemindersResult = {
    inAppAlerts: [],
    sentBrowserNotificationsCount: 0,
  };

  if (!settings.enabled) return result;

  const todayKolkata = getTodayKolkata();
  const currentTimeKolkata = getCurrentKolkataTime();

  // If current Kolkata time is before configured reminderTime, don't trigger yet
  if (currentTimeKolkata < settings.reminderTime) {
    return result;
  }

  // Active loads for today
  const todaysLoads = loads.filter((l) => l.scheduledDate === todayKolkata);

  for (const load of todaysLoads) {
    // Only remind for incomplete / active loads
    if (load.status === 'completed' || load.status === 'skipped') {
      continue;
    }

    const isUsersTurn = load.assignedTo === settings.occupant || load.originalOwner === settings.occupant;
    const isBeddingTurn = load.assignedTo === 'Bedding' && settings.notifyBedding;

    if (!isUsersTurn && !isBeddingTurn) {
      continue;
    }

    // Duplicate check
    if (hasBeenNotifiedToday(load.id, todayKolkata)) {
      continue;
    }

    // Determine notification copy
    const occupantName = getOccupantDisplayName(load.assignedTo, guestDisplayName);
    let title = '';
    let message = '';
    let alertType: 'reminder' | 'bedding' = 'reminder';

    if (isUsersTurn) {
      title = `🧺 Laundry Due Today: ${occupantName}`;
      message = `Your laundry is scheduled for today (${formatKolkataDisplay(todayKolkata, 'short')}). Current status: ${load.status}.`;
      alertType = 'reminder';
    } else if (isBeddingTurn) {
      title = `🛏️ Shared Bedding Day`;
      message = `Household bedsheets and pillowcases are scheduled for washing today.`;
      alertType = 'bedding';
    }

    // Attempt browser notification using registered service worker
    const dispatchResult = await sendBrowserNotification(title, {
      body: message,
      tag: `laundry-${load.id}-${todayKolkata}`,
    });

    if (dispatchResult.success) {
      result.sentBrowserNotificationsCount++;
    }

    // Always create an in-app alert fallback so the user sees it even if browser notifications are blocked/denied
    result.inAppAlerts.push({
      id: `alert_${load.id}_${Date.now()}`,
      title,
      message,
      type: alertType,
      timestamp: new Date().toISOString(),
    });

    // Mark as notified so it never triggers again for this load on this phone today
    markNotifiedToday(load.id, todayKolkata);
  }

  return result;
}
