/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LaundryLoad, HouseholdMember, getOccupantDisplayName, isSharedOccupant } from '../types/laundry';
import { MessageSquare, X } from 'lucide-react';

interface NotesModalProps {
  load: LaundryLoad;
  members: HouseholdMember[];
  guestDisplayName?: string;
  onClose: () => void;
  onSaveNote: (load: LaundryLoad, note: string) => Promise<void>;
}

export const NotesModal: React.FC<NotesModalProps> = ({ load, members, guestDisplayName, onClose, onSaveNote }) => {
  const [note, setNote] = useState(load.notes || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      setError(null);
      await onSaveNote(load, note.trim());
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save note.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Laundry Notes</h2>
              <p className="text-xs text-slate-500">
                {isSharedOccupant(load.assignedTo, members)
                  ? getOccupantDisplayName(load.assignedTo, members, guestDisplayName)
                  : `${getOccupantDisplayName(load.assignedTo, members, guestDisplayName)}'s Load`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close notes modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Instructions / Garment Notes
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="e.g., Heavy towels, delicate wool cycle, cold water only..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
            <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
              <span>Fabric & temperature reminders</span>
              <span>{note.length}/500</span>
            </div>
          </div>

          {error && (
            <div className="p-2 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="py-1.5 px-4 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
