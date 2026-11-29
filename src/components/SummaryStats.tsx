/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LaundryLoad, getOccupantDisplayName } from '../types/laundry';
import { LaundryStats } from '../utils/scheduleRules';
import { getRelativeKolkataLabel, formatKolkataDisplay } from '../utils/kolkataDate';
import { CalendarClock, AlertCircle, CheckCircle2, Clock, PlayCircle } from 'lucide-react';

interface SummaryStatsProps {
  stats: LaundryStats;
  nextLoad: LaundryLoad | null;
}

export const SummaryStats: React.FC<SummaryStatsProps> = ({ stats, nextLoad }) => {
  return (
    <div className="space-y-3 mb-4">
      {/* Prominent Next Upcoming Session Card */}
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
              <div className="text-xl font-bold tracking-tight">
                {nextLoad.assignedTo === 'Bedding' ? 'Shared Bedding' : `${getOccupantDisplayName(nextLoad.assignedTo)}'s Clothes`}
              </div>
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

      {/* Quick Counts Row */}
      <div className="grid grid-cols-4 gap-2">
        <div className="bg-white border border-slate-200/90 rounded-xl p-2 text-center">
          <div className="text-base font-bold text-slate-800">{stats.planned}</div>
          <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-0.5">
            <Clock className="w-2.5 h-2.5 text-sky-600" /> Planned
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-2 text-center">
          <div className="text-base font-bold text-amber-700">{stats.delayed}</div>
          <div className="text-[10px] text-amber-800 font-semibold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-0.5">
            <AlertCircle className="w-2.5 h-2.5 text-amber-600" /> Delayed
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-2 text-center">
          <div className="text-base font-bold text-emerald-700">{stats.inProgress}</div>
          <div className="text-[10px] text-emerald-800 font-semibold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-0.5">
            <PlayCircle className="w-2.5 h-2.5 text-emerald-600" /> Active
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-2 text-center">
          <div className="text-base font-bold text-slate-700">{stats.completed}</div>
          <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-0.5">
            <CheckCircle2 className="w-2.5 h-2.5 text-slate-500" /> Done
          </div>
        </div>
      </div>
    </div>
  );
};
