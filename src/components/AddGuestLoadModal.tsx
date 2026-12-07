/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { LaundryLoad, LoadStatus, HouseholdMember, WeeklyAllocation } from '../types/laundry';
import { addDays, formatKolkataDisplay, getTodayKolkata } from '../utils/kolkataDate';
import { detectRescheduleConflict } from '../utils/scheduleRules';
import { UserPlus, AlertTriangle, X } from 'lucide-react';

interface AddGuestLoadModalProps {
  guestDisplayName: string;
  allLoads: LaundryLoad[];
  members: HouseholdMember[];
  weeklyAllocation: WeeklyAllocation;
  onClose: () => void;
  onAddGuestLoad: (
    dateStr: string,
    status: LoadStatus,
    note: string,
    confirmedConflict: boolean
  ) => Promise<void>;
}

export const AddGuestLoadModal: React.FC<AddGuestLoadModalProps> = ({
  guestDisplayName,
  allLoads,
  members,
  weeklyAllocation,
  onClose,
  onAddGuestLoad,
}) => {
  const todayStr = getTodayKolkata();
  const [date, setDate] = useState<string>(todayStr);
  const [status, setStatus] = useState<LoadStatus>('planned');
  const [note, setNote] = useState('');
  const [confirmedConflict, setConfirmedConflict] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Synthetic load to check conflict on target date
  const conflict = useMemo(() => {
    if (!date) return { hasConflict: false, conflictingLoads: [] };
    const tempLoad: LaundryLoad = {
      id: 'temp_guest',
      scheduledDate: date,
      originalDate: date,
      assignedTo: 'Guest',
      originalOwner: 'Guest',
      status,
      createdAt: '',
      updatedAt: '',
    };
    return detectRescheduleConflict(tempLoad, date, allLoads, weeklyAllocation, members);
  }, [date, status, allLoads, weeklyAllocation, members]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!date) {
      setError('Please select a date for guest laundry.');
      return;
    }

    if (conflict.hasConflict && !confirmedConflict) {
      setError('Please confirm that the household agrees to schedule guest laundry on this allocated day.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onAddGuestLoad(date, status, note.trim(), confirmedConflict);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to schedule guest laundry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Add Guest Laundry</h2>
              <p className="text-xs text-slate-500">Scheduled for {guestDisplayName}</p>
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
          {/* Date Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select Laundry Date (Asia/Kolkata)
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setConfirmedConflict(false);
              }}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
            />
            <div className="flex items-center gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => {
                  setDate(todayStr);
                  setConfirmedConflict(false);
                }}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  setDate(addDays(todayStr, 1));
                  setConfirmedConflict(false);
                }}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => {
                  setDate(addDays(todayStr, 2));
                  setConfirmedConflict(false);
                }}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                In 2 Days
              </button>
            </div>
          </div>

          {/* Initial Status Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Initial Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['planned', 'washing', 'completed'] as LoadStatus[]).map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => setStatus(st)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border capitalize transition-colors cursor-pointer ${
                    status === st
                      ? 'bg-purple-50 border-purple-400 text-purple-900 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Optional Note
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="e.g., Guest towels, bedsheets, cold wash..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
            />
          </div>

          {/* Conflict Warning Card */}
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
                  className="mt-0.5 rounded text-purple-600 focus:ring-purple-500"
                />
                <span className="text-[11px] font-semibold text-amber-950 leading-tight">
                  Household agrees to schedule guest laundry on {formatKolkataDisplay(date, 'short')}.
                </span>
              </label>
            </div>
          )}

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Action buttons */}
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
              className="py-2 px-4 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {isSubmitting ? 'Scheduling...' : 'Add Guest Load'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
