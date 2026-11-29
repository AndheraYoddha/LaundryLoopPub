/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Occupant, WeeklyAllocation, LaundryLoad, RescheduleConflict, getOccupantDisplayName } from '../types/laundry';
import { getCurrentKolkataDayOfWeek, parseKolkataDate } from './kolkataDate';

export const DEFAULT_WEEKLY_ALLOCATION: WeeklyAllocation = {
  1: 'Mother',  // Monday
  2: 'Father',  // Tuesday
  3: 'Me',      // Wednesday
  4: 'Mother',  // Thursday
  5: 'Father',  // Friday
  6: 'Me',      // Saturday
  0: 'Bedding', // Sunday
};

export const OCCUPANTS: Array<'Mother' | 'Father' | 'Me' | 'Bedding'> = [
  'Mother',
  'Father',
  'Me',
  'Bedding',
];

/**
 * Validates that the weekly allocation contains:
 * - Exactly 2 days for Mother
 * - Exactly 2 days for Father
 * - Exactly 2 days for Me
 * - Exactly 1 day for Bedding
 */
export function validateWeeklyAllocation(allocation: WeeklyAllocation): { isValid: boolean; error?: string } {
  const counts: Record<'Mother' | 'Father' | 'Me' | 'Bedding', number> = {
    Mother: 0,
    Father: 0,
    Me: 0,
    Bedding: 0,
  };

  const days = [0, 1, 2, 3, 4, 5, 6] as const;
  for (const day of days) {
    const person = allocation[day];
    if (!person || !counts.hasOwnProperty(person)) {
      return { isValid: false, error: `Invalid assignee for day ${day}` };
    }
    counts[person]++;
  }

  if (counts.Mother !== 2) {
    return {
      isValid: false,
      error: `Payal must have exactly 2 allocated days per week (currently ${counts.Mother}).`,
    };
  }
  if (counts.Father !== 2) {
    return {
      isValid: false,
      error: `Ashok must have exactly 2 allocated days per week (currently ${counts.Father}).`,
    };
  }
  if (counts.Me !== 2) {
    return {
      isValid: false,
      error: `Arman must have exactly 2 allocated days per week (currently ${counts.Me}).`,
    };
  }
  if (counts.Bedding !== 1) {
    return {
      isValid: false,
      error: `Shared Bedding must have exactly 1 allocated day per week (currently ${counts.Bedding}).`,
    };
  }

  return { isValid: true };
}

/**
 * Validates the optional guest display name:
 * - Must not be blank
 * - Must not duplicate an existing occupant's display name or identifier
 * - Max length 64 chars
 */
export function validateGuestName(name: string): { isValid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { isValid: false, error: "Guest's display name cannot be blank." };
  }
  const lower = trimmed.toLowerCase();
  const existingNames = [
    'payal',
    'ashok',
    'arman',
    'shared bedding',
    'mother',
    'father',
    'me',
    'bedding',
    'guest',
  ];
  if (existingNames.includes(lower)) {
    return {
      isValid: false,
      error: `Guest name cannot duplicate existing occupant "${trimmed}".`,
    };
  }
  if (trimmed.length > 64) {
    return { isValid: false, error: 'Guest name must be 64 characters or fewer.' };
  }
  return { isValid: true };
}

/**
 * Checks for conflicts when rescheduling a load to a target date.
 */
export function detectRescheduleConflict(
  loadToReschedule: LaundryLoad,
  targetDate: string,
  existingLoads: LaundryLoad[],
  allocation: WeeklyAllocation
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

  const isDifferentPersonDay = normallyAssigned !== loadToReschedule.originalOwner;
  const hasExistingLoads = activeLoadsOnTargetDate.length > 0;

  if (isDifferentPersonDay || hasExistingLoads) {
    let message = '';
    const assignedDisplayName = getOccupantDisplayName(normallyAssigned);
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
 * Compares two loads by their original scheduled date first, then by priority.
 */
export function compareLoadsPriority(a: LaundryLoad, b: LaundryLoad): number {
  // If one is delayed and still pending, it retains its original priority!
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
  // Filter loads that are not completed or skipped
  const pendingLoads = loads.filter(
    (load) => load.status === 'planned' || load.status === 'delayed' || load.status === 'washing' || load.status === 'drying'
  );

  if (pendingLoads.length === 0) return null;

  // First priority: any active or postponed load scheduled today or earlier
  const urgentOrToday = pendingLoads
    .filter((l) => l.scheduledDate <= todayKolkata)
    .sort(compareLoadsPriority);

  if (urgentOrToday.length > 0) {
    return urgentOrToday[0];
  }

  // Next: upcoming in the future, sorted by scheduled date then priority
  const future = pendingLoads
    .filter((l) => l.scheduledDate > todayKolkata)
    .sort((a, b) => parseKolkataDate(a.scheduledDate).getTime() - parseKolkataDate(b.scheduledDate).getTime());

  return future[0] || null;
}

/**
 * Determines whether a load is a manually added one-off schedule that can be deleted
 * (such as guest loads, extra wash loads, or manual one-offs).
 * The recurring base weekly allocation slots (load_YYYY-MM-DD_Occupant) are protected,
 * ensuring the recurring 2-2-2-1 household allocation is never accidentally deleted.
 */
export function isDeletableSchedule(load: LaundryLoad, weeklyAllocation: WeeklyAllocation): boolean {
  // 1. Guest loads are one-off manual schedules
  if (load.assignedTo === 'Guest' || load.originalOwner === 'Guest') {
    return true;
  }
  // 2. Extra loads created with timestamp in ID or marked as extra wash
  if (load.id.includes('_Guest_') || load.id.split('_').length >= 4) {
    return true;
  }
  if (load.notes === 'Extra wash load') {
    return true;
  }
  // 3. Demo guest loads
  if (load.id.includes('demo_') && load.id.includes('Guest')) {
    return true;
  }
  // 4. Any load where assigned occupant differs from the day's standard recurring allocation
  const dayIndex = getCurrentKolkataDayOfWeek(load.scheduledDate) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  if (weeklyAllocation[dayIndex] !== load.assignedTo) {
    return true;
  }
  return false;
}
