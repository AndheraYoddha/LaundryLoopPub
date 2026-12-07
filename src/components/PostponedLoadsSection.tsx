/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  LaundryLoad,
  LoadStatus,
  HouseholdMember,
  WeeklyAllocation,
  getOccupantDisplayName,
  isSharedOccupant,
} from '../types/laundry';
import { formatKolkataDisplay, getRelativeKolkataLabel } from '../utils/kolkataDate';
import { isDeletableSchedule } from '../utils/scheduleRules';
import { AlertCircle, Calendar, ArrowRight, Play, CloudRain, MessageSquare, Trash2 } from 'lucide-react';

interface PostponedLoadsSectionProps {
  delayedLoads: LaundryLoad[];
  members: HouseholdMember[];
  guestDisplayName?: string;
  weeklyAllocation: WeeklyAllocation;
  onOpenRainDelayModal: (load: LaundryLoad) => void;
  onUpdateStatus: (load: LaundryLoad, newStatus: LoadStatus) => Promise<void>;
  onOpenNotesModal: (load: LaundryLoad) => void;
  onDeleteLoad?: (load: LaundryLoad) => void;
}

export const PostponedLoadsSection: React.FC<PostponedLoadsSectionProps> = ({
  delayedLoads,
  members,
  guestDisplayName,
  weeklyAllocation,
  onOpenRainDelayModal,
  onUpdateStatus,
  onOpenNotesModal,
  onDeleteLoad,
}) => {
  if (delayedLoads.length === 0) return null;

  return (
    <section aria-labelledby="postponed-loads-heading" className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4 mb-5 shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <h2 id="postponed-loads-heading" className="text-sm font-bold text-amber-950">
              Postponed Loads ({delayedLoads.length}) — Priority Retained
            </h2>
            <p className="text-[11px] text-amber-800">
              Fairness rule: Delayed loads stay visible here until completed or skipped.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 mt-3">
        {delayedLoads.map((load) => {
          const displayName = getOccupantDisplayName(load.assignedTo, members, guestDisplayName);
          const label = isSharedOccupant(load.assignedTo, members)
            ? displayName
            : `${displayName}'s Laundry`;

          return (
            <div
              key={load.id}
              className="bg-white rounded-xl p-3 border border-amber-200/80 shadow-xs flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{label}</span>
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Delayed
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span className="line-through text-slate-400">
                      Orig: {formatKolkataDisplay(load.originalDate, 'short')}
                    </span>
                    <ArrowRight className="w-3 h-3 text-amber-600" />
                    <span className="font-semibold text-amber-900">
                      Target: {formatKolkataDisplay(load.scheduledDate, 'short')} ({getRelativeKolkataLabel(load.scheduledDate)})
                    </span>
                  </div>
                </div>

                {load.delayReason && (
                  <span className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg shrink-0 flex items-center gap-1">
                    <CloudRain className="w-3 h-3 text-sky-600" />
                    {load.delayReason}
                  </span>
                )}
              </div>

              {load.notes && (
                <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                  "{load.notes}"
                </div>
              )}

              {/* Quick Action Buttons */}
              <div className="flex items-center gap-2 pt-1 border-t border-slate-100 mt-1 flex-wrap">
                <button
                  onClick={() => onUpdateStatus(load, 'washing')}
                  className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Play className="w-3 h-3" /> Start Washing
                </button>

                <button
                  onClick={() => onOpenRainDelayModal(load)}
                  className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Calendar className="w-3 h-3" /> Reschedule Again
                </button>

                <button
                  onClick={() => onOpenNotesModal(load)}
                  className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3 h-3" /> Notes
                </button>

                <button
                  onClick={() => onUpdateStatus(load, 'skipped')}
                  className="py-1 px-2 text-slate-400 hover:text-rose-600 text-xs font-medium transition-colors cursor-pointer"
                >
                  Mark Skipped
                </button>

                {isDeletableSchedule(load, weeklyAllocation) && onDeleteLoad && (
                  <button
                    type="button"
                    onClick={() => onDeleteLoad(load)}
                    aria-label="Delete schedule"
                    title="Delete this schedule"
                    className="ml-auto p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
