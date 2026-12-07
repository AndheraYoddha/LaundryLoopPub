/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMemberId,
  validateMembersList,
  validateWeeklyAllocation,
  detectRescheduleConflict,
  calculateLaundryStats,
  compareLoadsPriority,
  getNextUpcomingLoad,
  validateGuestName,
  isDeletableSchedule,
} from './scheduleRules';
import {
  HouseholdMember,
  WeeklyAllocation,
  LaundryLoad,
  EMPTY_WEEKLY_ALLOCATION,
} from '../types/laundry';

const SAMPLE_MEMBERS: HouseholdMember[] = [
  { id: 'member_a', name: 'Member A', color: 'sky' },
  { id: 'member_b', name: 'Member B', color: 'emerald' },
  { id: 'shared_bedding', name: 'Shared Bedding', color: 'violet', isShared: true },
];

const SAMPLE_ALLOCATION: WeeklyAllocation = {
  1: 'member_a',       // Monday
  2: 'member_b',       // Tuesday
  3: 'member_a',       // Wednesday
  4: null,             // Thursday (Unassigned)
  5: 'member_b',       // Friday
  6: null,             // Saturday (Unassigned)
  0: 'shared_bedding', // Sunday
};

test('createMemberId generates safe unique Firestore IDs', () => {
  const id1 = createMemberId('Member A', []);
  assert.equal(id1, 'member_a');

  const id2 = createMemberId('Member A', [{ id: 'member_a', name: 'Member A', color: 'sky' }]);
  assert.equal(id2, 'member_a_2');

  const reserved = createMemberId('Guest', []);
  assert.equal(reserved, 'member');
});

test('validateWeeklyAllocation accepts valid custom members and unassigned null days', () => {
  const result = validateWeeklyAllocation(SAMPLE_ALLOCATION, SAMPLE_MEMBERS);
  assert.equal(result.isValid, true);

  const allUnassigned = validateWeeklyAllocation(EMPTY_WEEKLY_ALLOCATION, SAMPLE_MEMBERS);
  assert.equal(allUnassigned.isValid, true);
});

test('validateWeeklyAllocation rejects empty member list or unknown member ID', () => {
  const noMembers = validateWeeklyAllocation(EMPTY_WEEKLY_ALLOCATION, []);
  assert.equal(noMembers.isValid, false);

  const badAlloc: WeeklyAllocation = { ...EMPTY_WEEKLY_ALLOCATION, 1: 'ghost_id' };
  const unknownMember = validateWeeklyAllocation(badAlloc, SAMPLE_MEMBERS);
  assert.equal(unknownMember.isValid, false);
});

test('detectRescheduleConflict flags conflict when moving onto another member day', () => {
  const memberALoad: LaundryLoad = {
    id: 'load_2026-10-19_member_a',
    scheduledDate: '2026-10-19', // Monday (Member A)
    originalDate: '2026-10-19',
    assignedTo: 'member_a',
    originalOwner: 'member_a',
    status: 'planned',
    createdAt: '2026-10-19T00:00:00Z',
    updatedAt: '2026-10-19T00:00:00Z',
  };

  // Move to Tuesday (2026-10-20), allocated to Member B
  const conflict = detectRescheduleConflict(
    memberALoad,
    '2026-10-20',
    [],
    SAMPLE_ALLOCATION,
    SAMPLE_MEMBERS
  );

  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.assignedPersonForDate, 'member_b');
  assert.match(conflict.message || '', /allocated to Member B/);
});

test('detectRescheduleConflict allows moving to an unassigned day with no other active loads', () => {
  const memberALoad: LaundryLoad = {
    id: 'load_2026-10-19_member_a',
    scheduledDate: '2026-10-19',
    originalDate: '2026-10-19',
    assignedTo: 'member_a',
    originalOwner: 'member_a',
    status: 'planned',
    createdAt: '2026-10-19T00:00:00Z',
    updatedAt: '2026-10-19T00:00:00Z',
  };

  // Move to Thursday (2026-10-22), which is null (Unassigned) in SAMPLE_ALLOCATION
  const conflict = detectRescheduleConflict(
    memberALoad,
    '2026-10-22',
    [],
    SAMPLE_ALLOCATION,
    SAMPLE_MEMBERS
  );

  assert.equal(conflict.hasConflict, false);
  assert.equal(conflict.assignedPersonForDate, null);
});

test('detectRescheduleConflict flags conflict when existing load is already present', () => {
  const memberALoad: LaundryLoad = {
    id: 'load_2026-10-21_member_a',
    scheduledDate: '2026-10-21',
    originalDate: '2026-10-21',
    assignedTo: 'member_a',
    originalOwner: 'member_a',
    status: 'planned',
    createdAt: '2026-10-21T00:00:00Z',
    updatedAt: '2026-10-21T00:00:00Z',
  };

  const existingMemberBLoad: LaundryLoad = {
    id: 'load_2026-10-23_member_b',
    scheduledDate: '2026-10-23',
    originalDate: '2026-10-23',
    assignedTo: 'member_b',
    originalOwner: 'member_b',
    status: 'planned',
    createdAt: '2026-10-23T00:00:00Z',
    updatedAt: '2026-10-23T00:00:00Z',
  };

  const conflict = detectRescheduleConflict(
    memberALoad,
    '2026-10-23',
    [existingMemberBLoad],
    SAMPLE_ALLOCATION,
    SAMPLE_MEMBERS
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
      assignedTo: 'member_a',
      originalOwner: 'member_a',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      scheduledDate: '2026-10-21',
      originalDate: '2026-10-21',
      assignedTo: 'member_b',
      originalOwner: 'member_b',
      status: 'washing',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '3',
      scheduledDate: '2026-10-22',
      originalDate: '2026-10-20',
      assignedTo: 'member_a',
      originalOwner: 'member_a',
      status: 'delayed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '4',
      scheduledDate: '2026-10-18',
      originalDate: '2026-10-18',
      assignedTo: 'shared_bedding',
      originalOwner: 'shared_bedding',
      status: 'completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '5',
      scheduledDate: '2026-10-17',
      originalDate: '2026-10-17',
      assignedTo: 'member_b',
      originalOwner: 'member_b',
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
    scheduledDate: '2026-10-24',
    originalDate: '2026-10-20',
    assignedTo: 'member_b',
    originalOwner: 'member_b',
    status: 'delayed',
    createdAt: '',
    updatedAt: '',
  };

  const newerPlannedLoad: LaundryLoad = {
    id: 'newer',
    scheduledDate: '2026-10-22',
    originalDate: '2026-10-22',
    assignedTo: 'member_a',
    originalOwner: 'member_a',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };

  const priority = compareLoadsPriority(postponedOldLoad, newerPlannedLoad);
  assert.ok(priority < 0, 'Postponed load should hold higher priority due to earlier original date');
});

test('getNextUpcomingLoad identifies urgent today load or next future load', () => {
  const loads: LaundryLoad[] = [
    {
      id: 'past',
      scheduledDate: '2026-10-10',
      originalDate: '2026-10-10',
      assignedTo: 'member_a',
      originalOwner: 'member_a',
      status: 'completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'today',
      scheduledDate: '2026-10-22',
      originalDate: '2026-10-22',
      assignedTo: 'member_b',
      originalOwner: 'member_b',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'tomorrow',
      scheduledDate: '2026-10-23',
      originalDate: '2026-10-23',
      assignedTo: 'member_a',
      originalOwner: 'member_a',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const next = getNextUpcomingLoad(loads, '2026-10-22');
  assert.equal(next?.id, 'today');
});

test('validateGuestName rejects blank names and duplicates against dynamic members', () => {
  assert.equal(validateGuestName('', SAMPLE_MEMBERS).isValid, false);
  assert.equal(validateGuestName('   ', SAMPLE_MEMBERS).isValid, false);
  assert.equal(validateGuestName('Member A', SAMPLE_MEMBERS).isValid, false);
  assert.equal(validateGuestName('member b', SAMPLE_MEMBERS).isValid, false);
  assert.equal(validateGuestName('Shared Bedding', SAMPLE_MEMBERS).isValid, false);
  assert.equal(validateGuestName('Guest', SAMPLE_MEMBERS).isValid, false);
  assert.equal(validateGuestName('Visitor Sam', SAMPLE_MEMBERS).isValid, true);
});

test('detectRescheduleConflict flags conflict when scheduling guest laundry on allocated member day', () => {
  const guestLoad: LaundryLoad = {
    id: 'load_guest_test',
    scheduledDate: '2026-10-19', // Monday (Member A)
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
    SAMPLE_ALLOCATION,
    SAMPLE_MEMBERS
  );

  assert.equal(conflict.hasConflict, true);
  assert.match(conflict.message || '', /normally allocated to Member A/);
});

test('isDeletableSchedule distinguishes manually added one-offs from recurring slots', () => {
  // 1. Recurring base load (Monday for Member A) -> Protected
  const baseLoad: LaundryLoad = {
    id: 'load_2026-10-19_member_a',
    scheduledDate: '2026-10-19',
    originalDate: '2026-10-19',
    assignedTo: 'member_a',
    originalOwner: 'member_a',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isDeletableSchedule(baseLoad, SAMPLE_ALLOCATION), false);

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
  assert.equal(isDeletableSchedule(guestLoad, SAMPLE_ALLOCATION), true);

  // 3. Load on an unassigned day (Thursday, null) -> Deletable
  const unassignedDayLoad: LaundryLoad = {
    id: 'load_2026-10-22_member_a_1792744957280',
    scheduledDate: '2026-10-22',
    originalDate: '2026-10-22',
    assignedTo: 'member_a',
    originalOwner: 'member_a',
    status: 'planned',
    notes: 'Extra wash load',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isDeletableSchedule(unassignedDayLoad, SAMPLE_ALLOCATION), true);

  // 4. Rain-delayed regular base load moved to an unassigned day -> Still protected (not deletable)
  const delayedBaseLoad: LaundryLoad = {
    id: 'load_2026-10-19_member_a',
    scheduledDate: '2026-10-22', // Moved from Monday to Thursday (unassigned)
    originalDate: '2026-10-19',  // Monday (allocated to member_a)
    assignedTo: 'member_a',
    originalOwner: 'member_a',
    status: 'delayed',
    delayReason: 'Rain',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isDeletableSchedule(delayedBaseLoad, SAMPLE_ALLOCATION), false);
});

test('validateMembersList rejects duplicates, reserved names, blanks, and >10 members', () => {
  assert.equal(validateMembersList(SAMPLE_MEMBERS).isValid, true);
  assert.equal(validateMembersList([]).isValid, false);
  assert.equal(validateMembersList([{ id: 'm1', name: '   ', color: 'sky' }]).isValid, false);
  assert.equal(validateMembersList([{ id: 'm1', name: 'Guest', color: 'sky' }]).isValid, false);
  assert.equal(validateMembersList([{ id: 'm1', name: 'unassigned', color: 'sky' }]).isValid, false);

  // Case-insensitive duplicate check
  const dupes: HouseholdMember[] = [
    { id: 'm1', name: 'Alex', color: 'sky' },
    { id: 'm2', name: 'alex', color: 'pink' },
  ];
  assert.equal(validateMembersList(dupes).isValid, false);

  // Max 10 members check
  const eleven: HouseholdMember[] = Array.from({ length: 11 }, (_, i) => ({
    id: `m_${i}`,
    name: `Member ${i + 1}`,
    color: 'sky',
  }));
  assert.equal(validateMembersList(eleven).isValid, false);
});
