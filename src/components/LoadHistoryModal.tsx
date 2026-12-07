/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  LaundryLoad,
  Occupant,
  HouseholdMember,
  getOccupantDisplayName,
  isSharedOccupant,
} from '../types/laundry';
import { formatKolkataDisplay } from '../utils/kolkataDate';
import { History, X, CloudRain } from 'lucide-react';

interface LoadHistoryModalProps {
  loads: LaundryLoad[];
  members: HouseholdMember[];
  guestDisplayName?: string;
  onClose: () => void;
}

export const LoadHistoryModal: React.FC<LoadHistoryModalProps> = ({
  loads,
  members,
  guestDisplayName,
  onClose,
}) => {
  const [filterOccupant, setFilterOccupant] = useState<Occupant | 'All'>('All');
  const [filterType, setFilterType] = useState<'all' | 'completed' | 'delayed' | 'skipped'>('all');

  const hasGuestHistory =
    loads.some((l) => l.assignedTo === 'Guest' || l.originalOwner === 'Guest') ||
    Boolean(guestDisplayName);

  const occupantOptions: Array<Occupant | 'All'> = ['All', ...members.map((m) => m.id)];
  if (hasGuestHistory) {
    occupantOptions.push('Guest');
  }

  const historyLoads = loads
    .filter((l) => {
      if (filterType === 'completed') return l.status === 'completed';
      if (filterType === 'delayed') return l.status === 'delayed';
      if (filterType === 'skipped') return l.status === 'skipped';
      return l.status === 'completed' || l.status === 'delayed' || l.status === 'skipped';
    })
    .filter((l) => {
      if (filterOccupant === 'All') return true;
      return l.assignedTo === filterOccupant || l.originalOwner === filterOccupant;
    })
    .sort((a, b) => (b.scheduledDate > a.scheduledDate ? 1 : -1));

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Laundry History</h2>
              <p className="text-xs text-slate-500">Completed, delayed, and skipped sessions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close history modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="py-3 border-b border-slate-100 space-y-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-slate-400 font-medium text-[11px] mr-1">Status:</span>
            {(['all', 'completed', 'delayed', 'skipped'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`py-1 px-2.5 rounded-lg capitalize font-medium transition-colors cursor-pointer ${
                  filterType === t
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-slate-400 font-medium text-[11px] mr-1">Person:</span>
            {occupantOptions.map((occ) => (
              <button
                key={occ}
                onClick={() => setFilterOccupant(occ)}
                className={`py-1 px-2.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  filterOccupant === occ
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {occ === 'All' ? 'All' : getOccupantDisplayName(occ, members, guestDisplayName)}
              </button>
            ))}
          </div>
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
          {historyLoads.length > 0 ? (
            historyLoads.map((load) => {
              const displayName = getOccupantDisplayName(load.assignedTo, members, guestDisplayName);
              const label = isSharedOccupant(load.assignedTo, members)
                ? displayName
                : `${displayName}'s Load`;

              return (
                <div
                  key={load.id}
                  className="p-3 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">{label}</span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        load.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : load.status === 'delayed'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {load.status}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 flex items-center gap-2 flex-wrap">
                    <span>Scheduled: {formatKolkataDisplay(load.scheduledDate, 'short')}</span>
                    {load.scheduledDate !== load.originalDate && (
                      <span className="text-amber-800 font-medium">
                        (Originally: {formatKolkataDisplay(load.originalDate, 'short')})
                      </span>
                    )}
                  </div>

                  {load.delayReason && (
                    <div className="text-xs text-amber-900 bg-amber-50/80 p-1.5 rounded-lg border border-amber-200 flex items-center gap-1.5">
                      <CloudRain className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Reason: {load.delayReason}</span>
                    </div>
                  )}

                  {load.notes && (
                    <p className="text-xs text-slate-600 italic bg-white p-2 rounded-lg border border-slate-100">
                      "{load.notes}"
                    </p>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              No historical records match the selected filter.
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 text-right shrink-0">
          <button
            onClick={onClose}
            className="py-2 px-4 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
