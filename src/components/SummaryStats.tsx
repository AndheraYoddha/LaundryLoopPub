/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LaundryLoad, HouseholdMember, getOccupantDisplayName, isSharedOccupant } from '../types/laundry';
import { getRelativeKolkataLabel, formatKolkataDisplay } from '../utils/kolkataDate';
import { CalendarClock } from 'lucide-react';

interface SummaryStatsProps {
  nextLoad: LaundryLoad | null;
  members: HouseholdMember[];
  guestDisplayName?: string;
}

export const SummaryStats: React.FC<SummaryStatsProps> = ({ nextLoad, members, guestDisplayName }) => {
  const nextLabel = nextLoad
    ? isSharedOccupant(nextLoad.assignedTo, members)
      ? getOccupantDisplayName(nextLoad.assignedTo, members, guestDisplayName)
      : `${getOccupantDisplayName(nextLoad.assignedTo, members, guestDisplayName)}'s Clothes`
    : '';

  return (
    <div className="mb-4">
      {nextLoad ? (
        <div className="bg-gradient-to-r from-sky-600 to-indigo-600 text-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-sky-100 mb-1">
            <span className="flex items-center gap-1 font-semibold uppercase tracking-wider text-[10px]">
              <CalendarClock className="w-3.5 h-3.5" /> Next Upcoming Load
            </span>
            <span className="bg-white/20 px-2 py-0.5 rounded-full text-[11px] font-medium">
              {getRelativeKolkataLabel(nextLoad.scheduledDate)}
            </span>
          </div>

          <div className="flex items-center justify-between mt-1">
            <div>
              <div className="text-xl font-bold tracking-tight">{nextLabel}</div>
              <div className="text-xs text-sky-100 mt-0.5">
                {formatKolkataDisplay(nextLoad.scheduledDate, 'full')}
                {nextLoad.scheduledDate !== nextLoad.originalDate && (
                  <span className="ml-1 text-amber-200 font-medium">
                    (Rescheduled from {formatKolkataDisplay(nextLoad.originalDate, 'dateOnly')})
                  </span>
                )}
              </div>
            </div>

            <span className={`text-xs font-semibold px-2.5 py-1 rounded-xl capitalize shadow-xs ${
              nextLoad.status === 'delayed'
                ? 'bg-amber-400 text-amber-950 font-bold'
                : nextLoad.status === 'washing' || nextLoad.status === 'drying'
                ? 'bg-emerald-400 text-emerald-950 font-bold'
                : 'bg-white text-sky-900'
            }`}>
              {nextLoad.status}
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-slate-100 rounded-2xl p-3.5 text-center text-xs text-slate-500 font-medium">
          No pending loads for this period. All up to date!
        </div>
      )}
    </div>
  );
};
