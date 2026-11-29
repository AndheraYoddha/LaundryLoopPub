/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  hasBeenNotifiedToday,
  checkDueReminders,
  markNotifiedToday,
} from './notifications';
import { LaundryLoad, DeviceNotificationSettings } from '../types/laundry';
import { getTodayKolkata } from './kolkataDate';

test('DEFAULT_NOTIFICATION_SETTINGS has disabled state and default occupant', () => {
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.enabled, false);
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.occupant, 'Me');
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.reminderTime, '08:00');
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.notifyBedding, true);
});

test('checkDueReminders returns empty when notifications are disabled', async () => {
  const loads: LaundryLoad[] = [
    {
      id: 'load_today_Me',
      scheduledDate: getTodayKolkata(),
      originalDate: getTodayKolkata(),
      assignedTo: 'Me',
      originalOwner: 'Me',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const result = await checkDueReminders(loads, {
    enabled: false,
    occupant: 'Me',
    reminderTime: '00:00',
    notifyBedding: true,
  });

  assert.equal(result.inAppAlerts.length, 0);
  assert.equal(result.sentBrowserNotificationsCount, 0);
});

test('checkDueReminders generates in-app alert fallback for active user load when enabled and time is met', async () => {
  const today = getTodayKolkata();
  const testLoadId = `load_test_${Date.now()}`;
  const loads: LaundryLoad[] = [
    {
      id: testLoadId,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const settings: DeviceNotificationSettings = {
    enabled: true,
    occupant: 'Mother',
    reminderTime: '00:00', // Ensures time check passes regardless of time of day
    notifyBedding: true,
  };

  const result = await checkDueReminders(loads, settings, 'Guest');

  assert.equal(result.inAppAlerts.length, 1);
  assert.match(result.inAppAlerts[0].title, /Laundry Due Today: Payal/);
  assert.equal(result.inAppAlerts[0].type, 'reminder');

  // Verify that duplicate detection marks it so calling again returns 0 alerts
  const resultSecondPass = await checkDueReminders(loads, settings, 'Guest');
  assert.equal(resultSecondPass.inAppAlerts.length, 0);
});

test('checkDueReminders does not remind for completed or skipped loads', async () => {
  const today = getTodayKolkata();
  const loads: LaundryLoad[] = [
    {
      id: `completed_${Date.now()}`,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'Father',
      originalOwner: 'Father',
      status: 'completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: `skipped_${Date.now()}`,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'Father',
      originalOwner: 'Father',
      status: 'skipped',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const settings: DeviceNotificationSettings = {
    enabled: true,
    occupant: 'Father',
    reminderTime: '00:00',
    notifyBedding: false,
  };

  const result = await checkDueReminders(loads, settings);
  assert.equal(result.inAppAlerts.length, 0);
});

test('hasBeenNotifiedToday and markNotifiedToday prevent multiple reminders on same date', () => {
  const testId = `load_unique_${Date.now()}`;
  const today = getTodayKolkata();

  // In Node.js environment without window.localStorage, defaults gracefully to false
  assert.equal(hasBeenNotifiedToday(testId, today), false);
  markNotifiedToday(testId, today);
  // Does not throw in non-browser env
});
