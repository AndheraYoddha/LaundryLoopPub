/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const KOLKATA_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns today's date in YYYY-MM-DD format within the Asia/Kolkata timezone.
 */
export function getTodayKolkata(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: KOLKATA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date()); // Outputs YYYY-MM-DD
}

/**
 * Returns the current day of the week in Asia/Kolkata (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
 */
export function getCurrentKolkataDayOfWeek(dateStr?: string): number {
  const d = dateStr ? parseKolkataDate(dateStr) : new Date();
  const dayStr = new Intl.DateTimeFormat('en-US', {
    timeZone: KOLKATA_TIMEZONE,
    weekday: 'short',
  }).format(d);

  const days: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return days[dayStr] ?? 0;
}

/**
 * Parses a YYYY-MM-DD string into a Date object anchored to mid-day in Kolkata.
 * Falls back cleanly to today's date if malformed so Intl formatters never throw.
 */
export function parseKolkataDate(dateStr: string): Date {
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 6, 0, 0));
    if (
      !Number.isNaN(date.getTime()) &&
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    ) {
      return date;
    }
  }

  const today = getTodayKolkata();
  const [y, m, d] = today.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
}

/**
 * Adds or subtracts days to a YYYY-MM-DD string and returns the new YYYY-MM-DD string
 */
export function addDays(dateStr: string, daysToAdd: number): string {
  const d = parseKolkataDate(dateStr);
  d.setUTCDate(d.getUTCDate() + daysToAdd);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a YYYY-MM-DD string for display in Asia/Kolkata
 */
export function formatKolkataDisplay(
  dateStr: string,
  style: 'full' | 'short' | 'dayOnly' | 'dateOnly' = 'full'
): string {
  const d = parseKolkataDate(dateStr);

  if (style === 'dayOnly') {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: KOLKATA_TIMEZONE,
      weekday: 'long',
    }).format(d);
  }

  if (style === 'dateOnly') {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: KOLKATA_TIMEZONE,
      month: 'short',
      day: 'numeric',
    }).format(d);
  }

  if (style === 'short') {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: KOLKATA_TIMEZONE,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(d);
  }

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: KOLKATA_TIMEZONE,
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

/**
 * Returns an array of 7 date strings (Monday to Sunday) containing targetDateStr
 */
export function getMondayToSundayWeek(targetDateStr: string): string[] {
  const dayOfWeek = getCurrentKolkataDayOfWeek(targetDateStr);
  // If dayOfWeek is 0 (Sunday), offset from Monday is -6. If Monday (1), offset is 0. If Tuesday (2), offset is -1, etc.
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const mondayDate = addDays(targetDateStr, -daysSinceMonday);

  const week: string[] = [];
  for (let i = 0; i < 7; i++) {
    week.push(addDays(mondayDate, i));
  }
  return week;
}

/**
 * Returns a friendly relative label: "Today", "Tomorrow", "Yesterday", or "Oct 24"
 */
export function getRelativeKolkataLabel(dateStr: string): string {
  const today = getTodayKolkata();
  if (dateStr === today) return 'Today';
  if (dateStr === addDays(today, 1)) return 'Tomorrow';
  if (dateStr === addDays(today, -1)) return 'Yesterday';
  return formatKolkataDisplay(dateStr, 'short');
}

/**
 * Returns current time formatted as "HH:MM" (24h) in Asia/Kolkata
 */
export function getCurrentKolkataTime(): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: KOLKATA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return formatter.format(new Date());
}
