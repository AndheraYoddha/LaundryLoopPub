/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  sanitizeReminderTime,
  hasBeenNotifiedToday,
  checkDueReminders,
  markNotifiedToday,
} from './notifications';
import { HouseholdMember, LaundryLoad, DeviceNotificationSettings } from '../types/laundry';
import { getTodayKolkata } from './kolkataDate';

const TEST_MEMBERS: HouseholdMember[] = [
  { id: 'member_a', name: 'Member A', color: 'sky' },
  { id: 'member_b', name: 'Member B', color: 'emerald' },
  { id: 'shared_bedding', name: 'Shared Bedding', color: 'violet', isShared: true },
];

test('DEFAULT_NOTIFICATION_SETTINGS has disabled state and unselected occupant', () => {
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.enabled, false);
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.occupant, '');
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.reminderTime, '08:00');
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.notifyBedding, true);
});

test('checkDueReminders returns empty when notifications are disabled', async () => {
  const loads: LaundryLoad[] = [
    {
      id: 'load_today_member_a',
      scheduledDate: getTodayKolkata(),
      originalDate: getTodayKolkata(),
      assignedTo: 'member_a',
      originalOwner: 'member_a',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const result = await checkDueReminders(
    loads,
    {
      enabled: false,
      occupant: 'member_a',
      reminderTime: '00:00',
      notifyBedding: true,
    },
    TEST_MEMBERS
  );

  assert.equal(result.inAppAlerts.length, 0);
  assert.equal(result.sentBrowserNotificationsCount, 0);
});

test('checkDueReminders generates in-app alert fallback for active dynamic member load and prevents duplicates', async () => {
  const today = getTodayKolkata();
  const testLoadId = `load_test_${Date.now()}`;
  const loads: LaundryLoad[] = [
    {
      id: testLoadId,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'member_a',
      originalOwner: 'member_a',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const settings: DeviceNotificationSettings = {
    enabled: true,
    occupant: 'member_a',
    reminderTime: '00:00',
    notifyBedding: true,
  };

  const result = await checkDueReminders(loads, settings, TEST_MEMBERS, 'Visitor');

  assert.equal(result.inAppAlerts.length, 1);
  assert.match(result.inAppAlerts[0].title, /Laundry Due Today: Member A/);
  assert.equal(result.inAppAlerts[0].type, 'reminder');

  // Duplicate detection marks it so calling again returns 0 alerts
  const resultSecondPass = await checkDueReminders(loads, settings, TEST_MEMBERS, 'Visitor');
  assert.equal(resultSecondPass.inAppAlerts.length, 0);
});

test('checkDueReminders triggers shared reminder when a member with isShared is scheduled', async () => {
  const today = getTodayKolkata();
  const sharedLoadId = `load_shared_${Date.now()}`;
  const loads: LaundryLoad[] = [
    {
      id: sharedLoadId,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'shared_bedding',
      originalOwner: 'shared_bedding',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const settings: DeviceNotificationSettings = {
    enabled: true,
    occupant: 'member_b',
    reminderTime: '00:00',
    notifyBedding: true,
  };

  const result = await checkDueReminders(loads, settings, TEST_MEMBERS);
  assert.equal(result.inAppAlerts.length, 1);
  assert.match(result.inAppAlerts[0].title, /Shared Bedding/);
  assert.equal(result.inAppAlerts[0].type, 'bedding');
});

test('checkDueReminders does not remind for completed or skipped loads', async () => {
  const today = getTodayKolkata();
  const loads: LaundryLoad[] = [
    {
      id: `completed_${Date.now()}`,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'member_b',
      originalOwner: 'member_b',
      status: 'completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: `skipped_${Date.now()}`,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'member_b',
      originalOwner: 'member_b',
      status: 'skipped',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const settings: DeviceNotificationSettings = {
    enabled: true,
    occupant: 'member_b',
    reminderTime: '00:00',
    notifyBedding: false,
  };

  const result = await checkDueReminders(loads, settings, TEST_MEMBERS);
  assert.equal(result.inAppAlerts.length, 0);
});

test('hasBeenNotifiedToday and markNotifiedToday prevent multiple reminders on same date', () => {
  const testId = `load_unique_${Date.now()}`;
  const today = getTodayKolkata();

  assert.equal(hasBeenNotifiedToday(testId, today), false);
  markNotifiedToday(testId, today);
  assert.equal(hasBeenNotifiedToday(testId, today), true);
});

test('sanitizeReminderTime falls back to 08:00 for malformed values and keeps valid HH:MM', () => {
  assert.equal(sanitizeReminderTime('07:30'), '07:30');
  assert.equal(sanitizeReminderTime('23:59'), '23:59');
  assert.equal(sanitizeReminderTime('00:00'), '00:00');
  assert.equal(sanitizeReminderTime('25:00'), '08:00');
  assert.equal(sanitizeReminderTime('08:99'), '08:00');
  assert.equal(sanitizeReminderTime('8:00'), '08:00');
  assert.equal(sanitizeReminderTime('not-a-time'), '08:00');
  assert.equal(sanitizeReminderTime(undefined), '08:00');
  assert.equal(sanitizeReminderTime(null), '08:00');
});
