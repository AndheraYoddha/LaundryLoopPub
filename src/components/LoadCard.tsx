/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LaundryLoad, LoadStatus, Occupant, getOccupantDisplayName } from '../types/laundry';
import { formatKolkataDisplay } from '../utils/kolkataDate';
import {
  Clock,
  Play,
  Wind,
  CheckCircle2,
  AlertCircle,
  CloudRain,
  MessageSquare,
  ChevronDown,
  XCircle,
  Trash2,
} from 'lucide-react';

interface LoadCardProps {
  load: LaundryLoad;
  guestDisplayName?: string;
  isDeletable?: boolean;
  onUpdateStatus: (load: LaundryLoad, status: LoadStatus) => Promise<void>;
  onOpenRainDelayModal: (load: LaundryLoad) => void;
  onOpenNotesModal: (load: LaundryLoad) => void;
  onDeleteLoad?: (load: LaundryLoad) => void;
}

export const LoadCard: React.FC<LoadCardProps> = ({
  load,
  guestDisplayName,
  isDeletable = false,
  onUpdateStatus,
  onOpenRainDelayModal,
  onOpenNotesModal,
  onDeleteLoad,
}) => {
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const isPostponed = load.scheduledDate !== load.originalDate;

  const getStatusBadge = (status: LoadStatus) => {
    switch (status) {
      case 'planned':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
            <Clock className="w-3 h-3 text-slate-500" /> Planned
          </span>
        );
      case 'washing':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300 animate-pulse">
            <Play className="w-3 h-3 text-sky-600" /> Washing
          </span>
        );
      case 'drying':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
            <Wind className="w-3 h-3 text-amber-600" /> Drying
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Complete
          </span>
        );
      case 'delayed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-300">
            <AlertCircle className="w-3 h-3 text-orange-600" /> Delayed
          </span>
        );
      case 'skipped':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-500" /> Skipped
          </span>
        );
    }
  };

  const getOccupantColor = (occupant: Occupant) => {
    switch (occupant) {
      case 'Mother':
        return 'text-pink-700 bg-pink-50 border-pink-200';
      case 'Father':
        return 'text-blue-700 bg-blue-50 border-blue-200';
      case 'Me':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'Bedding':
        return 'text-purple-700 bg-purple-50 border-purple-200';
      case 'Guest':
        return 'text-purple-800 bg-purple-100/80 border-purple-300 font-bold';
    }
  };

  const handleNextStatus = () => {
    if (load.status === 'planned') onUpdateStatus(load, 'washing');
    else if (load.status === 'washing') onUpdateStatus(load, 'drying');
    else if (load.status === 'drying') onUpdateStatus(load, 'completed');
  };

  return (
    <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold px-2 py-0.5 rounded-md border ${getOccupantColor(load.assignedTo)}`}>
              {getOccupantDisplayName(load.assignedTo, guestDisplayName)}
            </span>
            {getStatusBadge(load.status)}
          </div>

          {isPostponed && (
            <div className="text-[11px] text-amber-800 mt-1 flex items-center gap-1 font-medium">
              <span>Postponed from {formatKolkataDisplay(load.originalDate, 'short')}</span>
              {load.delayReason && <span>({load.delayReason})</span>}
            </div>
          )}
        </div>

        {/* Status Dropdown Trigger */}
        <div className="relative">
          <button
            onClick={() => setShowStatusMenu(!showStatusMenu)}
            aria-label={`Change status for ${getOccupantDisplayName(load.assignedTo)}`}
            className="p-1 rounded-md hover:bg-slate-100 text-slate-500 transition-colors"
          >
            <ChevronDown className="w-4 h-4" />
          </button>

          {showStatusMenu && (
            <div className="absolute right-0 top-7 w-40 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-30 text-xs">
              {(['planned', 'washing', 'drying', 'completed', 'delayed', 'skipped'] as LoadStatus[]).map((st) => (
                <button
                  key={st}
                  onClick={() => {
                    setShowStatusMenu(false);
                    if (st === 'delayed') {
                      onOpenRainDelayModal(load);
                    } else {
                      onUpdateStatus(load, st);
                    }
                  }}
                  className={`w-full text-left px-3 py-1.5 capitalize hover:bg-slate-50 flex items-center justify-between ${
                    load.status === st ? 'font-bold text-sky-600 bg-sky-50/50' : 'text-slate-700'
                  }`}
                >
                  <span>{st}</span>
                  {load.status === st && <span className="w-1.5 h-1.5 rounded-full bg-sky-600" />}
                </button>
              ))}

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                onClick={() => {
                  setShowStatusMenu(false);
                  onOpenRainDelayModal(load);
                }}
                className="w-full text-left px-3 py-1.5 text-amber-800 hover:bg-amber-50 flex items-center gap-2 font-medium cursor-pointer"
              >
                <CloudRain className="w-3.5 h-3.5 text-amber-600" />
                <span>Rain Delay</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowStatusMenu(false);
                  onOpenNotesModal(load);
                }}
                className="w-full text-left px-3 py-1.5 text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                <span>{load.notes ? 'Edit Note' : 'Add Note'}</span>
              </button>

              {isDeletable && onDeleteLoad && (
                <button
                  type="button"
                  onClick={() => {
                    setShowStatusMenu(false);
                    onDeleteLoad(load);
                  }}
                  aria-label={`Delete schedule for ${getOccupantDisplayName(load.assignedTo, guestDisplayName)}`}
                  className="w-full text-left px-3 py-1.5 text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {load.notes && (
        <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
          "{load.notes}"
        </p>
      )}

      {/* Primary next-step action button */}
      {load.status !== 'completed' && load.status !== 'skipped' && (
        <div className="mt-3 pt-2 border-t border-slate-100">
          <button
            onClick={handleNextStatus}
            className="py-1.5 px-3 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {load.status === 'planned' && (
              <>
                <Play className="w-3 h-3" /> Start Wash
              </>
            )}
            {load.status === 'washing' && (
              <>
                <Wind className="w-3 h-3" /> Start Drying
              </>
            )}
            {load.status === 'drying' && (
              <>
                <CheckCircle2 className="w-3 h-3" /> Mark Done
              </>
            )}
            {load.status === 'delayed' && (
              <>
                <Play className="w-3 h-3" /> Start Wash
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
