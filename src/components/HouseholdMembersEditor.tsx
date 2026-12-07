/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  HouseholdMember,
  WeeklyAllocation,
  MEMBER_COLORS,
  getMemberColorClasses,
} from '../types/laundry';
import { createMemberId } from '../utils/scheduleRules';
import { Plus, Trash2, Users, Sparkles, AlertCircle } from 'lucide-react';

export const WEEKDAYS_MON_TO_SUN: Array<{ dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6; name: string }> = [
  { dayIndex: 1, name: 'Monday' },
  { dayIndex: 2, name: 'Tuesday' },
  { dayIndex: 3, name: 'Wednesday' },
  { dayIndex: 4, name: 'Thursday' },
  { dayIndex: 5, name: 'Friday' },
  { dayIndex: 6, name: 'Saturday' },
  { dayIndex: 0, name: 'Sunday' },
];

interface MembersListEditorProps {
  members: HouseholdMember[];
  onChangeMembers: (nextMembers: HouseholdMember[], removedMemberId?: string) => void;
}

export const MembersListEditor: React.FC<MembersListEditorProps> = ({
  members,
  onChangeMembers,
}) => {
  const [newName, setNewName] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const hasSharedBedding = members.some(
    (m) => m.isShared || m.name.trim().toLowerCase() === 'shared bedding'
  );

  const pickNextColor = (current: HouseholdMember[]) => {
    const used = new Set(current.map((m) => m.color));
    const unused = MEMBER_COLORS.find((c) => !used.has(c));
    return unused || MEMBER_COLORS[current.length % MEMBER_COLORS.length];
  };

  const addMember = (rawName: string, isShared = false) => {
    setLocalError(null);
    const trimmed = rawName.trim();
    if (!trimmed) {
      setLocalError('Please enter a member name.');
      return;
    }
    if (trimmed.length > 40) {
      setLocalError('Member name must be 40 characters or fewer.');
      return;
    }
    const lower = trimmed.toLowerCase();
    if (lower === 'guest' || lower === 'unassigned') {
      setLocalError(`"${trimmed}" is reserved and cannot be used as a member name.`);
      return;
    }
    if (members.some((m) => m.name.trim().toLowerCase() === lower)) {
      setLocalError(`"${trimmed}" is already in the household.`);
      return;
    }
    if (members.length >= 10) {
      setLocalError('You can add up to 10 household members.');
      return;
    }

    const nextMember: HouseholdMember = {
      id: createMemberId(trimmed, members),
      name: trimmed,
      color: pickNextColor(members),
      ...(isShared ? { isShared: true } : {}),
    };

    onChangeMembers([...members, nextMember]);
    if (!isShared) {
      setNewName('');
    }
  };

  const handleRenameMember = (id: string, updatedName: string) => {
    setLocalError(null);
    onChangeMembers(
      members.map((m) => (m.id === id ? { ...m, name: updatedName } : m))
    );
  };

  const handleRemoveMember = (id: string) => {
    setLocalError(null);
    onChangeMembers(
      members.filter((m) => m.id !== id),
      id
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Users className="w-4 h-4 text-sky-600" />
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Household Members ({members.length}/10)
          </h3>
        </div>
        {!hasSharedBedding && members.length < 10 && (
          <button
            type="button"
            onClick={() => addMember('Shared Bedding', true)}
            className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-violet-600" />
            + Shared Bedding
          </button>
        )}
      </div>

      {/* Add new member input */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            setLocalError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addMember(newName);
            }
          }}
          maxLength={40}
          placeholder="Add member name (e.g., Alex, Sam)"
          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <button
          type="button"
          onClick={() => addMember(newName)}
          disabled={members.length >= 10}
          className="px-3 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>

      {localError && (
        <div className="p-2 bg-rose-50 border border-rose-200 text-rose-800 text-[11px] rounded-xl flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
          <span>{localError}</span>
        </div>
      )}

      {/* Existing members list */}
      {members.length > 0 ? (
        <div className="space-y-1.5">
          {members.map((member) => {
            const colors = getMemberColorClasses(member.id, members);
            return (
              <div
                key={member.id}
                className="flex items-center gap-2 p-2 rounded-xl border border-slate-200/80 bg-slate-50/70"
              >
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${colors.dot}`} />
                <input
                  type="text"
                  value={member.name}
                  onChange={(e) => handleRenameMember(member.id, e.target.value)}
                  maxLength={40}
                  aria-label={`Member name for ${member.name}`}
                  className="flex-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {member.isShared && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 shrink-0">
                    Shared
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveMember(member.id)}
                  aria-label={`Remove ${member.name}`}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center text-xs text-slate-500">
          Add at least 1 household member above to build your weekly laundry rotation.
        </div>
      )}
    </div>
  );
};

interface WeeklyScheduleAssignerProps {
  members: HouseholdMember[];
  allocation: WeeklyAllocation;
  onAssignDay: (dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6, memberId: string | null) => void;
}

export const WeeklyScheduleAssigner: React.FC<WeeklyScheduleAssignerProps> = ({
  members,
  allocation,
  onAssignDay,
}) => {
  const counts: Record<string, number> = {};
  for (const m of members) {
    counts[m.id] = 0;
  }
  let unassignedCount = 0;

  (Object.values(allocation) as Array<string | null>).forEach((assignee) => {
    if (assignee && counts[assignee] !== undefined) {
      counts[assignee]++;
    } else {
      unassignedCount++;
    }
  });

  return (
    <div className="space-y-3">
      {/* Live Per-Member Turn Balance */}
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
        <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-2">
          Weekly Turn Balance
        </span>
        <div className="flex flex-wrap gap-1.5">
          {members.map((member) => {
            const colors = getMemberColorClasses(member.id, members);
            return (
              <span
                key={member.id}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${colors.pill}`}
              >
                {member.name}: {counts[member.id] ?? 0}d
              </span>
            );
          })}
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg border bg-white border-slate-200 text-slate-600">
            Unassigned: {unassignedCount}d
          </span>
        </div>
      </div>

      {/* Monday to Sunday Assignment Rows */}
      <div className="space-y-2">
        {WEEKDAYS_MON_TO_SUN.map(({ dayIndex, name }) => {
          const selectedId = allocation[dayIndex];
          return (
            <div
              key={dayIndex}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50"
            >
              <span className="text-xs font-bold text-slate-800 w-24 shrink-0">{name}</span>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => onAssignDay(dayIndex, null)}
                  className={`py-1 px-2 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                    selectedId === null
                      ? 'bg-slate-700 text-white shadow-2xs'
                      : 'bg-white hover:bg-slate-200 text-slate-500 border border-slate-200'
                  }`}
                >
                  Unassigned
                </button>
                {members.map((member) => {
                  const isSelected = selectedId === member.id;
                  return (
                    <button
                      type="button"
                      key={member.id}
                      onClick={() => onAssignDay(dayIndex, member.id)}
                      className={`py-1 px-2 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-sky-600 text-white shadow-2xs'
                          : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {member.name}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
