/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Occupant = string; // Member ID or 'Guest'

export type LoadStatus = 'planned' | 'washing' | 'drying' | 'completed' | 'delayed' | 'skipped';

export type MemberColor = 'sky' | 'pink' | 'emerald' | 'amber' | 'violet' | 'rose' | 'teal' | 'indigo';

export const MEMBER_COLORS: MemberColor[] = [
  'sky',
  'pink',
  'emerald',
  'amber',
  'violet',
  'rose',
  'teal',
  'indigo',
];

export interface HouseholdMember {
  id: string;
  name: string;
  color: MemberColor;
  isShared?: boolean;
}

export type WeeklyAllocation = Record<0 | 1 | 2 | 3 | 4 | 5 | 6, string | null>;

export const EMPTY_WEEKLY_ALLOCATION: WeeklyAllocation = {
  0: null,
  1: null,
  2: null,
  3: null,
  4: null,
  5: null,
  6: null,
};

export interface GuestConfig {
  enabled: boolean;
  displayName: string;
}

export interface HouseholdConfig {
  householdId: string;
  members: HouseholdMember[];
  weeklyAllocation: WeeklyAllocation;
  setupCompleted: boolean;
  machineCapacityKg: number;
  guestConfig?: GuestConfig;
  updatedAt: string;
  updatedBy?: string;
}

export interface LaundryLoad {
  id: string;
  scheduledDate: string; // YYYY-MM-DD in Asia/Kolkata
  originalDate: string;  // YYYY-MM-DD in Asia/Kolkata
  assignedTo: Occupant;
  originalOwner: Occupant;
  status: LoadStatus;
  notes?: string;
  delayReason?: string;
  isConflictApproved?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DelayReason = 'Rain' | 'Clothes not dry' | 'Machine unavailable' | 'Other';

export interface RescheduleConflict {
  hasConflict: boolean;
  conflictingLoads: LaundryLoad[];
  assignedPersonForDate?: string | null;
  message?: string;
}

export function getOccupantDisplayName(
  occupantId: string | null | undefined,
  members: HouseholdMember[] = [],
  guestDisplayName?: string
): string {
  if (!occupantId) {
    return 'Unassigned';
  }
  if (occupantId === 'Guest') {
    return guestDisplayName?.trim() || 'Guest';
  }
  const member = members.find((m) => m.id === occupantId);
  if (member) {
    return member.name;
  }
  if (occupantId === 'Bedding') {
    return 'Shared Bedding';
  }
  return occupantId;
}

export function isSharedOccupant(
  occupantId: string | null | undefined,
  members: HouseholdMember[] = []
): boolean {
  if (!occupantId) return false;
  const member = members.find((m) => m.id === occupantId);
  return Boolean(member?.isShared);
}

const COLOR_STYLES: Record<MemberColor, { pill: string; badge: string; dot: string }> = {
  sky: {
    pill: 'bg-sky-100 text-sky-800 border-sky-200',
    badge: 'text-sky-700 bg-sky-50 border-sky-200',
    dot: 'bg-sky-500',
  },
  pink: {
    pill: 'bg-pink-100 text-pink-800 border-pink-200',
    badge: 'text-pink-700 bg-pink-50 border-pink-200',
    dot: 'bg-pink-500',
  },
  emerald: {
    pill: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    badge: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  amber: {
    pill: 'bg-amber-100 text-amber-800 border-amber-200',
    badge: 'text-amber-700 bg-amber-50 border-amber-200',
    dot: 'bg-amber-500',
  },
  violet: {
    pill: 'bg-violet-100 text-violet-800 border-violet-200',
    badge: 'text-violet-700 bg-violet-50 border-violet-200',
    dot: 'bg-violet-500',
  },
  rose: {
    pill: 'bg-rose-100 text-rose-800 border-rose-200',
    badge: 'text-rose-700 bg-rose-50 border-rose-200',
    dot: 'bg-rose-500',
  },
  teal: {
    pill: 'bg-teal-100 text-teal-800 border-teal-200',
    badge: 'text-teal-700 bg-teal-50 border-teal-200',
    dot: 'bg-teal-500',
  },
  indigo: {
    pill: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    badge: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    dot: 'bg-indigo-500',
  },
};

export function getMemberColorClasses(
  occupantId: string | null | undefined,
  members: HouseholdMember[] = []
): { pill: string; badge: string; dot: string } {
  if (!occupantId) {
    return {
      pill: 'bg-slate-100 text-slate-600 border-slate-200',
      badge: 'text-slate-600 bg-slate-50 border-slate-200',
      dot: 'bg-slate-400',
    };
  }
  if (occupantId === 'Guest') {
    return {
      pill: 'bg-purple-100 text-purple-900 border-purple-300',
      badge: 'text-purple-800 bg-purple-100/80 border-purple-300 font-bold',
      dot: 'bg-purple-500',
    };
  }
  const member = members.find((m) => m.id === occupantId);
  if (member && COLOR_STYLES[member.color]) {
    return COLOR_STYLES[member.color];
  }
  return COLOR_STYLES.sky;
}

export interface DeviceNotificationSettings {
  enabled: boolean;
  occupant: Occupant;
  reminderTime: string; // "HH:MM" e.g. "08:00"
  notifyBedding: boolean;
}

export interface InAppAlert {
  id: string;
  title: string;
  message: string;
  type: 'reminder' | 'bedding' | 'info';
  timestamp: string;
}
