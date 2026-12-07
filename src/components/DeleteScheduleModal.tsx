/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LaundryLoad, HouseholdMember, getOccupantDisplayName } from '../types/laundry';
import { formatKolkataDisplay } from '../utils/kolkataDate';
import { Trash2, AlertTriangle, X, ShieldAlert } from 'lucide-react';

interface DeleteScheduleModalProps {
  load: LaundryLoad;
  members: HouseholdMember[];
  guestDisplayName?: string;
  onClose: () => void;
  onConfirmDelete: (load: LaundryLoad) => Promise<void>;
}

export const DeleteScheduleModal: React.FC<DeleteScheduleModalProps> = ({
  load,
  members,
  guestDisplayName,
  onClose,
  onConfirmDelete,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const occupantLabel = getOccupantDisplayName(load.assignedTo, members, guestDisplayName);
  const isGuest = load.assignedTo === 'Guest' || load.originalOwner === 'Guest';

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      setError(null);
      await onConfirmDelete(load);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete schedule.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Delete Schedule</h2>
              <p className="text-xs text-slate-500">Remove one-off schedule</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close delete modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-4 space-y-3">
          <div className="p-3 bg-rose-50 rounded-xl border border-rose-100 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-900 leading-relaxed">
              <p className="font-bold">Are you sure you want to delete this schedule?</p>
              <p className="mt-1">
                <strong>{occupantLabel}</strong> on{' '}
                <span className="font-semibold">{formatKolkataDisplay(load.scheduledDate, 'short')}</span>
              </p>
              {load.notes && (
                <p className="mt-1 italic text-rose-800">"{load.notes}"</p>
              )}
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <p>
              {isGuest
                ? 'This guest load will be permanently removed from the calendar.'
                : 'This one-off schedule will be removed. The repeating household weekly template will not be changed.'}
            </p>
          </div>

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="py-1.5 px-3.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {isDeleting ? 'Deleting...' : 'Delete Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
};
