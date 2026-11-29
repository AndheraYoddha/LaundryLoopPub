/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Occupant, GuestConfig, getOccupantDisplayName } from '../types/laundry';
import { formatKolkataDisplay, getTodayKolkata } from '../utils/kolkataDate';
import { Shirt, History, Settings, Scale, LogOut, UserPlus, Bell } from 'lucide-react';

interface HeaderProps {
  selectedFilter: Occupant | 'All';
  onFilterChange: (filter: Occupant | 'All') => void;
  todayAssigned: Occupant;
  guestConfig?: GuestConfig;
  hasGuestLoads?: boolean;
  notificationsEnabled?: boolean;
  onOpenScheduleModal: () => void;
  onOpenHistoryModal: () => void;
  onOpenGuestModal: () => void;
  onOpenNotificationsModal: () => void;
  onToggleGuide: () => void;
  isGuideOpen: boolean;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  selectedFilter,
  onFilterChange,
  todayAssigned,
  guestConfig,
  hasGuestLoads = false,
  notificationsEnabled = false,
  onOpenScheduleModal,
  onOpenHistoryModal,
  onOpenGuestModal,
  onOpenNotificationsModal,
  onToggleGuide,
  isGuideOpen,
  onSignOut,
}) => {
  const todayDateStr = getTodayKolkata();
  const todayDayName = formatKolkataDisplay(todayDateStr, 'dayOnly');
  const todayFormatted = formatKolkataDisplay(todayDateStr, 'dateOnly');
  const guestDisplayName = guestConfig?.displayName || 'Guest';

  const getOccupantPillClass = (occupant: Occupant) => {
    switch (occupant) {
      case 'Mother':
        return 'bg-pink-100 text-pink-800 border-pink-200';
      case 'Father':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Me':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Bedding':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Guest':
        return 'bg-purple-100 text-purple-900 border-purple-300';
    }
  };

  const filterOptions: Array<Occupant | 'All'> = ['All', 'Mother', 'Father', 'Me'];
  if (guestConfig?.enabled || hasGuestLoads) {
    filterOptions.push('Guest');
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-xs">
      <div className="max-w-xl mx-auto px-4 py-3">
        {/* Top App Bar */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-xs">
              <Shirt className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight">Family Laundry</h1>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <span className="text-slate-800 font-semibold">{todayDayName}</span>
                <span>•</span>
                <span>{todayFormatted}</span>
                <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">IST</span>
              </div>
            </div>
          </div>

          {/* Quick utility buttons */}
          <div className="flex items-center gap-1">
            {guestConfig?.enabled && (
              <button
                onClick={onOpenGuestModal}
                aria-label={`Add guest laundry for ${guestDisplayName}`}
                title={`Add Guest Laundry (${guestDisplayName})`}
                className="p-2 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs flex items-center gap-1 transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span className="hidden sm:inline font-medium">Guest</span>
              </button>
            )}

            <button
              onClick={onToggleGuide}
              aria-label="Toggle 9kg machine capacity guide"
              title="9kg Machine Guide"
              className={`p-2 rounded-lg border text-xs flex items-center gap-1 transition-colors ${
                isGuideOpen
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <Scale className="w-4 h-4" />
              <span className="hidden sm:inline font-medium">9kg</span>
            </button>

            <button
              onClick={onOpenNotificationsModal}
              aria-label="Device reminders and notifications"
              title="Phone Reminders & Notifications"
              className={`p-2 rounded-lg border text-xs flex items-center gap-1 transition-colors relative ${
                notificationsEnabled
                  ? 'bg-sky-50 text-sky-800 border-sky-300'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <Bell className="w-4 h-4" />
              {notificationsEnabled && (
                <span className="w-2 h-2 rounded-full bg-sky-600 ring-2 ring-white absolute top-1.5 right-1.5" />
              )}
            </button>

            <button
              onClick={onOpenScheduleModal}
              aria-label="Edit weekly allocation"
              title="Weekly Schedule & Household Settings"
              className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={onOpenHistoryModal}
              aria-label="View laundry history"
              title="Completed and Delayed Load History"
              className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs transition-colors"
            >
              <History className="w-4 h-4" />
            </button>

            <button
              onClick={onSignOut}
              aria-label="Sign out of household"
              title="Sign Out"
              className="p-2 rounded-lg bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 text-xs transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Today's Responsibility Banner */}
        <div className="bg-slate-50 rounded-xl p-2.5 mb-3 border border-slate-200/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Today's Turn:</span>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getOccupantPillClass(todayAssigned)}`}>
              {getOccupantDisplayName(todayAssigned, guestDisplayName)}
            </span>
          </div>
          <span className="text-[11px] text-slate-400">Asia/Kolkata</span>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" role="tablist" aria-label="Filter loads by person">
          {filterOptions.map((filter) => {
            const isSelected = selectedFilter === filter;
            return (
              <button
                key={filter}
                role="tab"
                aria-selected={isSelected}
                onClick={() => onFilterChange(filter)}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {filter === 'All' ? 'All Household' : getOccupantDisplayName(filter, guestDisplayName)}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
