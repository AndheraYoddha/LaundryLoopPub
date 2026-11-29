/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Occupant = 'Mother' | 'Father' | 'Me' | 'Bedding' | 'Guest';

export type LoadStatus = 'planned' | 'washing' | 'drying' | 'completed' | 'delayed' | 'skipped';

export interface WeeklyAllocation {
  // Day of week index 0=Sunday, 1=Monday, ..., 6=Saturday
  0: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Sunday
  1: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Monday
  2: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Tuesday
  3: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Wednesday
  4: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Thursday
  5: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Friday
  6: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Saturday
}

export interface GuestConfig {
  enabled: boolean;
  displayName: string;
}

export interface HouseholdConfig {
  householdId: string;
  weeklyAllocation: WeeklyAllocation;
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
  assignedPersonForDate?: 'Mother' | 'Father' | 'Me' | 'Bedding';
  message?: string;
}

export const OCCUPANT_DISPLAY_NAMES: Record<'Mother' | 'Father' | 'Me' | 'Bedding', string> = {
  Mother: 'Payal',
  Father: 'Ashok',
  Me: 'Arman',
  Bedding: 'Shared Bedding',
};

export function getOccupantDisplayName(occupant: Occupant, guestDisplayName?: string): string {
  if (occupant === 'Guest') {
    return guestDisplayName?.trim() || 'Guest';
  }
  return OCCUPANT_DISPLAY_NAMES[occupant as keyof typeof OCCUPANT_DISPLAY_NAMES] || occupant;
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
