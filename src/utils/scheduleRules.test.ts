/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WEEKLY_ALLOCATION,
  validateWeeklyAllocation,
  detectRescheduleConflict,
  calculateLaundryStats,
  compareLoadsPriority,
  getNextUpcomingLoad,
  validateGuestName,
  isDeletableSchedule,
} from './scheduleRules';
import { WeeklyAllocation, LaundryLoad } from '../types/laundry';

test('validateWeeklyAllocation accepts default 2 Mother, 2 Father, 2 Me, 1 Bedding', () => {
  const result = validateWeeklyAllocation(DEFAULT_WEEKLY_ALLOCATION);
  assert.equal(result.isValid, true);
  assert.equal(result.error, undefined);
});

test('validateWeeklyAllocation rejects invalid distribution', () => {
  // 3 Mother, 1 Father, 2 Me, 1 Bedding
  const invalidAllocation: WeeklyAllocation = {
    1: 'Mother',
    2: 'Mother',
    3: 'Me',
    4: 'Mother',
    5: 'Father',
    6: 'Me',
    0: 'Bedding',
  };
  const result = validateWeeklyAllocation(invalidAllocation);
  assert.equal(result.isValid, false);
  assert.match(result.error || '', /Payal must have exactly 2 allocated days/);
});

test('validateWeeklyAllocation rejects missing bedding day', () => {
  const noBedding: WeeklyAllocation = {
    1: 'Mother',
    2: 'Father',
    3: 'Me',
    4: 'Mother',
    5: 'Father',
    6: 'Me',
    0: 'Father',
  };
  const result = validateWeeklyAllocation(noBedding);
  assert.equal(result.isValid, false);
  assert.ok(result.error && (result.error.includes('Ashok') || result.error.includes('Shared Bedding')));
});

test('detectRescheduleConflict flags conflict when moving onto another member day', () => {
  const motherLoad: LaundryLoad = {
    id: 'load_2026-10-19',
    scheduledDate: '2026-10-19', // Monday (Mother)
    originalDate: '2026-10-19',
    assignedTo: 'Mother',
    originalOwner: 'Mother',
    status: 'planned',
    createdAt: '2026-10-19T00:00:00Z',
    updatedAt: '2026-10-19T00:00:00Z',
  };

  // Move to Tuesday (2026-10-20), which is normally allocated to Father (Ashok)
  const conflict = detectRescheduleConflict(
    motherLoad,
    '2026-10-20',
    [],
    DEFAULT_WEEKLY_ALLOCATION
  );

  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.assignedPersonForDate, 'Father');
  assert.match(conflict.message || '', /allocated to Ashok/);
});

test('detectRescheduleConflict flags conflict when existing load is already present', () => {
  const meLoad: LaundryLoad = {
    id: 'load_2026-10-21',
    scheduledDate: '2026-10-21', // Wednesday
    originalDate: '2026-10-21',
    assignedTo: 'Me',
    originalOwner: 'Me',
    status: 'planned',
    createdAt: '2026-10-21T00:00:00Z',
    updatedAt: '2026-10-21T00:00:00Z',
  };

  const existingFatherLoad: LaundryLoad = {
    id: 'load_2026-10-23',
    scheduledDate: '2026-10-23', // Friday
    originalDate: '2026-10-23',
    assignedTo: 'Father',
    originalOwner: 'Father',
    status: 'planned',
    createdAt: '2026-10-23T00:00:00Z',
    updatedAt: '2026-10-23T00:00:00Z',
  };

  const conflict = detectRescheduleConflict(
    meLoad,
    '2026-10-23',
    [existingFatherLoad],
    DEFAULT_WEEKLY_ALLOCATION
  );

  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.conflictingLoads.length, 1);
});

test('calculateLaundryStats accurately tallies statuses', () => {
  const sampleLoads: LaundryLoad[] = [
    {
      id: '1',
      scheduledDate: '2026-10-20',
      originalDate: '2026-10-20',
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      scheduledDate: '2026-10-21',
      originalDate: '2026-10-21',
      assignedTo: 'Father',
      originalOwner: 'Father',
      status: 'washing',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '3',
      scheduledDate: '2026-10-22',
      originalDate: '2026-10-20',
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'delayed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '4',
      scheduledDate: '2026-10-18',
      originalDate: '2026-10-18',
      assignedTo: 'Bedding',
      originalOwner: 'Bedding',
      status: 'completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '5',
      scheduledDate: '2026-10-17',
      originalDate: '2026-10-17',
      assignedTo: 'Me',
      originalOwner: 'Me',
      status: 'skipped',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const stats = calculateLaundryStats(sampleLoads);
  assert.equal(stats.planned, 1);
  assert.equal(stats.inProgress, 1);
  assert.equal(stats.delayed, 1);
  assert.equal(stats.completed, 1);
  assert.equal(stats.skipped, 1);
  assert.equal(stats.totalActive, 3);
});

test('fairness rule: compareLoadsPriority respects original date priority for postponed loads', () => {
  const postponedOldLoad: LaundryLoad = {
    id: 'old',
    scheduledDate: '2026-10-24', // postponed to Saturday
    originalDate: '2026-10-20',  // original Tuesday
    assignedTo: 'Father',
    originalOwner: 'Father',
    status: 'delayed',
    createdAt: '',
    updatedAt: '',
  };

  const newerPlannedLoad: LaundryLoad = {
    id: 'newer',
    scheduledDate: '2026-10-22',
    originalDate: '2026-10-22',
    assignedTo: 'Me',
    originalOwner: 'Me',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };

  // Even though postponedOldLoad has scheduledDate on Oct 24, its originalDate is Oct 20 (earlier than Oct 22)
  const priority = compareLoadsPriority(postponedOldLoad, newerPlannedLoad);
  assert.ok(priority < 0, 'Postponed load should hold higher priority due to earlier original date');
});

test('getNextUpcomingLoad identifies urgent today load or next future load', () => {
  const loads: LaundryLoad[] = [
    {
      id: 'past',
      scheduledDate: '2026-10-10',
      originalDate: '2026-10-10',
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'today',
      scheduledDate: '2026-10-22',
      originalDate: '2026-10-22',
      assignedTo: 'Me',
      originalOwner: 'Me',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'tomorrow',
      scheduledDate: '2026-10-23',
      originalDate: '2026-10-23',
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const next = getNextUpcomingLoad(loads, '2026-10-22');
  assert.equal(next?.id, 'today');
});

test('validateGuestName rejects blank names and duplicates', () => {
  assert.equal(validateGuestName('').isValid, false);
  assert.equal(validateGuestName('   ').isValid, false);
  assert.equal(validateGuestName('Payal').isValid, false);
  assert.equal(validateGuestName('ashok').isValid, false);
  assert.equal(validateGuestName('Arman').isValid, false);
  assert.equal(validateGuestName('Shared Bedding').isValid, false);
  assert.equal(validateGuestName('Rohan').isValid, true);
});

test('detectRescheduleConflict flags conflict when scheduling guest laundry on allocated family day', () => {
  const guestLoad: LaundryLoad = {
    id: 'load_guest_test',
    scheduledDate: '2026-10-19', // Monday (allocated to Mother/Payal)
    originalDate: '2026-10-19',
    assignedTo: 'Guest',
    originalOwner: 'Guest',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };

  const conflict = detectRescheduleConflict(
    guestLoad,
    '2026-10-19',
    [],
    DEFAULT_WEEKLY_ALLOCATION
  );

  assert.equal(conflict.hasConflict, true);
  assert.match(conflict.message || '', /normally allocated to Payal/);
});

test('isDeletableSchedule correctly identifies manually added one-off schedules vs recurring base slots', () => {
  // 1. Regular recurring base load (Monday for Mother/Payal) -> Cannot be deleted
  const baseLoad: LaundryLoad = {
    id: 'load_2026-10-19_Mother',
    scheduledDate: '2026-10-19',
    originalDate: '2026-10-19',
    assignedTo: 'Mother',
    originalOwner: 'Mother',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isDeletableSchedule(baseLoad, DEFAULT_WEEKLY_ALLOCATION), false);

  // 2. Guest load -> Deletable
  const guestLoad: LaundryLoad = {
    id: 'load_2026-10-19_Guest_1792744957280',
    scheduledDate: '2026-10-19',
    originalDate: '2026-10-19',
    assignedTo: 'Guest',
    originalOwner: 'Guest',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isDeletableSchedule(guestLoad, DEFAULT_WEEKLY_ALLOCATION), true);

  // 3. Extra wash load created with timestamp suffix -> Deletable
  const extraLoad: LaundryLoad = {
    id: 'load_2026-10-19_Mother_1792744957280',
    scheduledDate: '2026-10-19',
    originalDate: '2026-10-19',
    assignedTo: 'Mother',
    originalOwner: 'Mother',
    status: 'planned',
    notes: 'Extra wash load',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isDeletableSchedule(extraLoad, DEFAULT_WEEKLY_ALLOCATION), true);
});
