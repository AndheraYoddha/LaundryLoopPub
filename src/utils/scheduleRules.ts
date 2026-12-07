/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  HouseholdMember,
  WeeklyAllocation,
  LaundryLoad,
  RescheduleConflict,
  getOccupantDisplayName,
} from '../types/laundry';
import { getCurrentKolkataDayOfWeek, parseKolkataDate } from './kolkataDate';

/**
 * Generates a Firestore-safe, unique member ID from a member display name.
 */
export function createMemberId(name: string, existingMembers: HouseholdMember[]): string {
  const baseSlug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);

  const safeBase = !baseSlug || baseSlug === 'guest' || baseSlug === 'unassigned' ? 'member' : baseSlug;
  const existingIds = new Set(existingMembers.map((m) => m.id.toLowerCase()));

  if (!existingIds.has(safeBase)) {
    return safeBase;
  }

  let counter = 2;
  while (existingIds.has(`${safeBase}_${counter}`)) {
    counter++;
  }
  return `${safeBase}_${counter}`;
}

/**
 * Validates the household members list:
 * - Between 1 and 10 members
 * - Non-blank names up to 40 chars
 * - No reserved names ('guest', 'unassigned')
 * - No case-insensitive duplicate member names
 */
export function validateMembersList(members: HouseholdMember[]): { isValid: boolean; error?: string } {
  if (!Array.isArray(members) || members.length < 1) {
    return { isValid: false, error: 'Add at least 1 household member.' };
  }
  if (members.length > 10) {
    return { isValid: false, error: 'You can add up to 10 household members.' };
  }

  const seenNames = new Set<string>();
  for (const member of members) {
    const trimmed = member.name.trim();
    if (!trimmed) {
      return { isValid: false, error: 'Member names cannot be blank.' };
    }
    if (trimmed.length > 40) {
      return { isValid: false, error: 'Member names must be 40 characters or fewer.' };
    }
    const lower = trimmed.toLowerCase();
    if (lower === 'guest' || lower === 'unassigned') {
      return { isValid: false, error: `"${trimmed}" is reserved and cannot be used as a member name.` };
    }
    if (seenNames.has(lower)) {
      return { isValid: false, error: `Duplicate member name "${trimmed}". Each member must have a unique name.` };
    }
    seenNames.add(lower);
  }

  return { isValid: true };
}

/**
 * Validates that the household has at least one member and every assigned weekday
 * maps to a valid member ID (null means unassigned and is always allowed).
 */
export function validateWeeklyAllocation(
  allocation: WeeklyAllocation,
  members: HouseholdMember[]
): { isValid: boolean; error?: string } {
  const membersCheck = validateMembersList(members);
  if (!membersCheck.isValid) {
    return membersCheck;
  }

  const validMemberIds = new Set(members.map((m) => m.id));
  const days = [0, 1, 2, 3, 4, 5, 6] as const;

  for (const day of days) {
    const assignee = allocation[day];
    if (assignee !== null && !validMemberIds.has(assignee)) {
      return {
        isValid: false,
        error: `Assigned member for day ${day} no longer exists. Reassign or set to Unassigned.`,
      };
    }
  }

  return { isValid: true };
}

/**
 * Validates the optional guest display name:
 * - Must not be blank
 * - Must not duplicate an existing household member's name or reserved terms
 * - Max length 64 chars
 */
export function validateGuestName(
  name: string,
  members: HouseholdMember[] = []
): { isValid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { isValid: false, error: "Guest's display name cannot be blank." };
  }
  const lower = trimmed.toLowerCase();

  const existingNames = new Set<string>(['guest', 'unassigned']);
  for (const m of members) {
    existingNames.add(m.name.trim().toLowerCase());
    existingNames.add(m.id.trim().toLowerCase());
  }

  if (existingNames.has(lower)) {
    return {
      isValid: false,
      error: `Guest name cannot duplicate existing member "${trimmed}".`,
    };
  }
  if (trimmed.length > 64) {
    return { isValid: false, error: 'Guest name must be 64 characters or fewer.' };
  }
  return { isValid: true };
}

/**
 * Checks for conflicts when rescheduling or scheduling a load on a target date.
 * Unassigned days (null) do not trigger an owner conflict.
 */
export function detectRescheduleConflict(
  loadToReschedule: LaundryLoad,
  targetDate: string,
  existingLoads: LaundryLoad[],
  allocation: WeeklyAllocation,
  members: HouseholdMember[] = []
): RescheduleConflict {
  const targetDayOfWeek = getCurrentKolkataDayOfWeek(targetDate) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const normallyAssigned = allocation[targetDayOfWeek];

  // Other active loads on the target date (excluding the current load being rescheduled)
  const activeLoadsOnTargetDate = existingLoads.filter(
    (load) =>
      load.id !== loadToReschedule.id &&
      load.scheduledDate === targetDate &&
      load.status !== 'skipped'
  );

  const isDifferentPersonDay =
    normallyAssigned !== null && normallyAssigned !== loadToReschedule.originalOwner;
  const hasExistingLoads = activeLoadsOnTargetDate.length > 0;

  if (isDifferentPersonDay || hasExistingLoads) {
    let message = '';
    const assignedDisplayName = getOccupantDisplayName(normallyAssigned, members);
    if (isDifferentPersonDay && hasExistingLoads) {
      message = `${targetDate} is ${assignedDisplayName}'s allocated day and already has ${activeLoadsOnTargetDate.length} active load(s). Household confirmation required.`;
    } else if (isDifferentPersonDay) {
      message = `${targetDate} is normally allocated to ${assignedDisplayName}. Rescheduling here requires household confirmation.`;
    } else {
      message = `${targetDate} already has ${activeLoadsOnTargetDate.length} load(s) scheduled. Rescheduling will add an extra load to this day.`;
    }

    return {
      hasConflict: true,
      conflictingLoads: activeLoadsOnTargetDate,
      assignedPersonForDate: normallyAssigned,
      message,
    };
  }

  return {
    hasConflict: false,
    conflictingLoads: [],
    assignedPersonForDate: normallyAssigned,
  };
}

export interface LaundryStats {
  planned: number;
  inProgress: number; // washing + drying
  delayed: number;
  completed: number;
  skipped: number;
  totalActive: number;
}

/**
 * Aggregates statistics for a set of laundry loads
 */
export function calculateLaundryStats(loads: LaundryLoad[]): LaundryStats {
  let planned = 0;
  let inProgress = 0;
  let delayed = 0;
  let completed = 0;
  let skipped = 0;

  for (const load of loads) {
    switch (load.status) {
      case 'planned':
        planned++;
        break;
      case 'washing':
      case 'drying':
        inProgress++;
        break;
      case 'delayed':
        delayed++;
        break;
      case 'completed':
        completed++;
        break;
      case 'skipped':
        skipped++;
        break;
    }
  }

  return {
    planned,
    inProgress,
    delayed,
    completed,
    skipped,
    totalActive: planned + inProgress + delayed,
  };
}

/**
 * Fairness prioritization:
 * Postponed loads retain original priority!
 */
export function compareLoadsPriority(a: LaundryLoad, b: LaundryLoad): number {
  const aDate = parseKolkataDate(a.originalDate).getTime();
  const bDate = parseKolkataDate(b.originalDate).getTime();

  if (aDate !== bDate) {
    return aDate - bDate;
  }
  return parseKolkataDate(a.scheduledDate).getTime() - parseKolkataDate(b.scheduledDate).getTime();
}

/**
 * Finds the next upcoming laundry session
 */
export function getNextUpcomingLoad(loads: LaundryLoad[], todayKolkata: string): LaundryLoad | null {
  const pendingLoads = loads.filter(
    (load) => load.status === 'planned' || load.status === 'delayed' || load.status === 'washing' || load.status === 'drying'
  );

  if (pendingLoads.length === 0) return null;

  const urgentOrToday = pendingLoads
    .filter((l) => l.scheduledDate <= todayKolkata)
    .sort(compareLoadsPriority);

  if (urgentOrToday.length > 0) {
    return urgentOrToday[0];
  }

  const future = pendingLoads
    .filter((l) => l.scheduledDate > todayKolkata)
    .sort((a, b) => parseKolkataDate(a.scheduledDate).getTime() - parseKolkataDate(b.scheduledDate).getTime());

  return future[0] || null;
}

/**
 * Determines whether a load is a manually added one-off schedule that can be deleted.
 * Recurring base weekly allocation slots (load_<originalDate>_<originalOwner>) matching
 * the household's recurring allocation on originalDate remain protected even when rain-delayed.
 */
export function isDeletableSchedule(load: LaundryLoad, weeklyAllocation: WeeklyAllocation): boolean {
  if (load.assignedTo === 'Guest' || load.originalOwner === 'Guest') {
    return true;
  }
  if (load.id.includes('_Guest_') || /_\d{10,}$/.test(load.id)) {
    return true;
  }
  if (load.notes === 'Extra wash load') {
    return true;
  }

  const origDayIndex = getCurrentKolkataDayOfWeek(load.originalDate) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const expectedBaseId = `load_${load.originalDate}_${load.originalOwner}`;
  if (load.id === expectedBaseId && weeklyAllocation[origDayIndex] === load.originalOwner) {
    return false;
  }

  return true;
}
