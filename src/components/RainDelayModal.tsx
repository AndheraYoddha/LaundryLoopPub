/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  LaundryLoad,
  DelayReason,
  HouseholdMember,
  WeeklyAllocation,
  getOccupantDisplayName,
  isSharedOccupant,
} from '../types/laundry';
import { addDays, formatKolkataDisplay, getTodayKolkata } from '../utils/kolkataDate';
import { detectRescheduleConflict } from '../utils/scheduleRules';
import { CloudRain, AlertTriangle, X, CheckCircle2 } from 'lucide-react';

interface RainDelayModalProps {
  load: LaundryLoad;
  allLoads: LaundryLoad[];
  members: HouseholdMember[];
  weeklyAllocation: WeeklyAllocation;
  guestDisplayName?: string;
  onClose: () => void;
  onConfirmDelay: (
    load: LaundryLoad,
    newDate: string,
    reason: string,
    confirmedConflict: boolean
  ) => Promise<void>;
}

export const RainDelayModal: React.FC<RainDelayModalProps> = ({
  load,
  allLoads,
  members,
  weeklyAllocation,
  guestDisplayName,
  onClose,
  onConfirmDelay,
}) => {
  const todayStr = getTodayKolkata();
  const defaultNextDate = addDays(load.scheduledDate, 1);

  const [selectedReason, setSelectedReason] = useState<DelayReason>('Rain');
  const [customReason, setCustomReason] = useState('');
  const [newDate, setNewDate] = useState<string>(defaultNextDate);
  const [confirmedConflict, setConfirmedConflict] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Compute conflict dynamically for target date
  const conflict = useMemo(() => {
    if (!newDate) return { hasConflict: false, conflictingLoads: [] };
    return detectRescheduleConflict(load, newDate, allLoads, weeklyAllocation, members);
  }, [load, newDate, allLoads, weeklyAllocation, members]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!newDate) {
      setError('Please select a proposed new date.');
      return;
    }

    if (newDate <= load.scheduledDate && newDate < todayStr) {
      setError('New date cannot be in the past.');
      return;
    }

    // If there is a conflict (especially moving onto another person's allocated day), require explicit check
    if (conflict.hasConflict && !confirmedConflict) {
      setError('Please confirm that the household agrees to this date change before proceeding.');
      return;
    }

    const finalReason = selectedReason === 'Other' && customReason.trim()
      ? customReason.trim()
      : selectedReason;

    try {
      setIsSubmitting(true);
      await onConfirmDelay(load, newDate, finalReason, confirmedConflict);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reschedule load.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <CloudRain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Postpone / Rain Delay</h2>
              <p className="text-xs text-slate-500">
                {isSharedOccupant(load.assignedTo, members)
                  ? getOccupantDisplayName(load.assignedTo, members, guestDisplayName)
                  : `${getOccupantDisplayName(load.assignedTo, members, guestDisplayName)}'s Load`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Fairness notice */}
          <div className="bg-sky-50 rounded-xl p-3 text-xs text-sky-800 border border-sky-100 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-sky-600 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Fairness Protection:</strong> This load keeps its original turn priority from{' '}
              <span className="font-semibold">{formatKolkataDisplay(load.originalDate, 'short')}</span>.
              It will remain visible until finished.
            </p>
          </div>

          {/* Reason Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Reason for Postponement
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Rain', 'Clothes not dry', 'Machine unavailable', 'Other'] as DelayReason[]).map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setSelectedReason(r)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border text-left transition-colors cursor-pointer ${
                    selectedReason === r
                      ? 'bg-amber-50 border-amber-400 text-amber-900 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {selectedReason === 'Other' && (
              <input
                type="text"
                placeholder="Specify delay reason..."
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                maxLength={200}
                className="w-full mt-2 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            )}
          </div>

          {/* New Target Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Proposed New Date (Asia/Kolkata)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => {
                  setNewDate(e.target.value);
                  setConfirmedConflict(false);
                }}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => {
                  setNewDate(addDays(todayStr, 1));
                  setConfirmedConflict(false);
                }}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewDate(addDays(todayStr, 2));
                  setConfirmedConflict(false);
                }}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                In 2 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewDate(addDays(todayStr, 3));
                  setConfirmedConflict(false);
                }}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                In 3 Days
              </button>
            </div>
          </div>

          {/* Conflict Display */}
          {conflict.hasConflict && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-900 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-amber-950">Schedule Conflict Detected</span>
                  <p className="mt-0.5 leading-snug">{conflict.message}</p>
                </div>
              </div>

              <label className="flex items-start gap-2 pt-1 border-t border-amber-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedConflict}
                  onChange={(e) => setConfirmedConflict(e.target.checked)}
                  className="mt-0.5 rounded text-sky-600 focus:ring-sky-500"
                />
                <span className="text-[11px] font-semibold text-amber-950 leading-tight">
                  Household agrees to share/move laundry on {formatKolkataDisplay(newDate, 'short')}.
                </span>
              </label>
            </div>
          )}

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Dialog Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-3.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (conflict.hasConflict && !confirmedConflict)}
              className="py-2 px-4 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {isSubmitting ? 'Saving...' : 'Confirm Delay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
