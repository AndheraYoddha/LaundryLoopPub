/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LaundryLoad, Occupant, WeeklyAllocation, LoadStatus, getOccupantDisplayName } from '../types/laundry';
import { LoadCard } from './LoadCard';
import {
  formatKolkataDisplay,
  getTodayKolkata,
  getCurrentKolkataDayOfWeek,
  addDays,
} from '../utils/kolkataDate';
import { isDeletableSchedule } from '../utils/scheduleRules';
import { ChevronLeft, ChevronRight, Calendar, Plus } from 'lucide-react';

interface WeekCalendarProps {
  currentWeekDays: string[]; // 7 dates: Monday to Sunday
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onJumpToToday: () => void;
  isCurrentWeek: boolean;
  loads: LaundryLoad[];
  weeklyAllocation: WeeklyAllocation;
  selectedFilter: Occupant | 'All';
  guestDisplayName?: string;
  onUpdateStatus: (load: LaundryLoad, status: LoadStatus) => Promise<void>;
  onOpenRainDelayModal: (load: LaundryLoad) => void;
  onOpenNotesModal: (load: LaundryLoad) => void;
  onAddExtraLoadForDay: (dateStr: string, assignedTo: Occupant) => Promise<void>;
  onDeleteLoad?: (load: LaundryLoad) => void;
}

export const WeekCalendar: React.FC<WeekCalendarProps> = ({
  currentWeekDays,
  onPrevWeek,
  onNextWeek,
  onJumpToToday,
  isCurrentWeek,
  loads,
  weeklyAllocation,
  selectedFilter,
  guestDisplayName,
  onUpdateStatus,
  onOpenRainDelayModal,
  onOpenNotesModal,
  onAddExtraLoadForDay,
  onDeleteLoad,
}) => {
  const todayStr = getTodayKolkata();

  const weekStartStr = currentWeekDays[0];
  const weekEndStr = currentWeekDays[6];
  const weekRangeLabel = `${formatKolkataDisplay(weekStartStr, 'short')} — ${formatKolkataDisplay(
    weekEndStr,
    'short'
  )}`;

  return (
    <section aria-labelledby="weekly-schedule-heading" className="space-y-3">
      {/* Week Navigator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onPrevWeek}
            aria-label="Previous week"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={onNextWeek}
            aria-label="Next week"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="text-xs font-bold text-slate-800 ml-1">
            {weekRangeLabel}
          </div>
        </div>

        {!isCurrentWeek && (
          <button
            onClick={onJumpToToday}
            className="text-xs font-semibold px-2.5 py-1 bg-sky-50 text-sky-700 hover:bg-sky-100 rounded-lg border border-sky-200 transition-colors cursor-pointer"
          >
            Jump to Today
          </button>
        )}
      </div>

      {/* 7 Days List */}
      <div className="space-y-3">
        {currentWeekDays.map((dateStr) => {
          const isToday = dateStr === todayStr;
          const dayOfWeekIndex = getCurrentKolkataDayOfWeek(dateStr) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
          const allocatedOccupant = weeklyAllocation[dayOfWeekIndex];
          const dayName = formatKolkataDisplay(dateStr, 'dayOnly');
          const dayFormatted = formatKolkataDisplay(dateStr, 'dateOnly');

          // Find all loads scheduled for this date
          const dateLoads = loads.filter((l) => l.scheduledDate === dateStr);

          // Apply occupant filter if selected
          const filteredLoads = dateLoads.filter((l) => {
            if (selectedFilter === 'All') return true;
            return l.assignedTo === selectedFilter || l.originalOwner === selectedFilter;
          });

          // Check if allocated occupant matches filter when no loads exist yet
          const matchesFilterAllocated =
            selectedFilter === 'All' || allocatedOccupant === selectedFilter;

          if (!matchesFilterAllocated && filteredLoads.length === 0) {
            return null; // hide days not matching the person filter
          }

          return (
            <div
              key={dateStr}
              className={`rounded-2xl transition-all border ${
                isToday
                  ? 'bg-sky-50/50 border-sky-400 ring-2 ring-sky-200/70 p-3.5 shadow-xs'
                  : 'bg-white border-slate-200/90 p-3'
              }`}
            >
              {/* Day Header Row */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold ${isToday ? 'text-sky-900' : 'text-slate-800'}`}>
                    {dayName}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    {dayFormatted}
                  </span>
                  {isToday && (
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-sky-600 text-white px-2 py-0.5 rounded-full shadow-2xs">
                      Today
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Regular:</span>
                  <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                    {getOccupantDisplayName(allocatedOccupant, guestDisplayName)}
                  </span>

                  <button
                    onClick={() => onAddExtraLoadForDay(dateStr, allocatedOccupant)}
                    aria-label={`Add extra load on ${dayName}`}
                    title="Add extra load on this day"
                    className="p-1 text-slate-400 hover:text-sky-600 hover:bg-slate-100 rounded-md transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Day Loads */}
              {filteredLoads.length > 0 ? (
                <div className="space-y-2">
                  {filteredLoads.map((load) => (
                    <LoadCard
                      key={load.id}
                      load={load}
                      guestDisplayName={guestDisplayName}
                      isDeletable={isDeletableSchedule(load, weeklyAllocation)}
                      onUpdateStatus={onUpdateStatus}
                      onOpenRainDelayModal={onOpenRainDelayModal}
                      onOpenNotesModal={onOpenNotesModal}
                      onDeleteLoad={onDeleteLoad}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-2.5 px-3 bg-slate-50/70 rounded-xl text-center border border-dashed border-slate-200">
                  <p className="text-xs text-slate-400">
                    {allocatedOccupant === 'Bedding'
                      ? 'Shared Bedding scheduled • No active loads yet'
                      : `Allocated to ${getOccupantDisplayName(allocatedOccupant, guestDisplayName)} • Ready for wash`}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
