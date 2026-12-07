/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { HouseholdMember, WeeklyAllocation, GuestConfig } from '../types/laundry';
import { validateWeeklyAllocation, validateGuestName } from '../utils/scheduleRules';
import { MembersListEditor, WeeklyScheduleAssigner } from './HouseholdMembersEditor';
import {
  Settings,
  X,
  AlertCircle,
  UserPlus,
  Copy,
  Check,
  ArrowLeftRight,
  KeyRound,
  Calendar,
} from 'lucide-react';

interface EditAllocationModalProps {
  householdId: string;
  currentMembers: HouseholdMember[];
  currentAllocation: WeeklyAllocation;
  currentGuestConfig?: GuestConfig;
  onClose: () => void;
  onSaveSettings: (
    newMembers: HouseholdMember[],
    newAllocation: WeeklyAllocation,
    guestConfig: GuestConfig
  ) => Promise<void>;
  onSwitchHousehold: () => void;
}

export const EditAllocationModal: React.FC<EditAllocationModalProps> = ({
  householdId,
  currentMembers,
  currentAllocation,
  currentGuestConfig,
  onClose,
  onSaveSettings,
  onSwitchHousehold,
}) => {
  const [members, setMembers] = useState<HouseholdMember[]>(currentMembers);
  const [allocation, setAllocation] = useState<WeeklyAllocation>({ ...currentAllocation });
  const [guestEnabled, setGuestEnabled] = useState(currentGuestConfig?.enabled ?? false);
  const [guestName, setGuestName] = useState(currentGuestConfig?.displayName ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCopyHouseholdCode = async () => {
    try {
      await navigator.clipboard.writeText(householdId);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  };

  const handleMembersChange = (nextMembers: HouseholdMember[], removedMemberId?: string) => {
    setMembers(nextMembers);
    setError(null);
    if (removedMemberId) {
      setAllocation((prev) => {
        const updated = { ...prev };
        ([0, 1, 2, 3, 4, 5, 6] as const).forEach((d) => {
          if (updated[d] === removedMemberId) {
            updated[d] = null;
          }
        });
        return updated;
      });
    }
  };

  const handleSelectDay = (dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6, memberId: string | null) => {
    setAllocation((prev) => ({
      ...prev,
      [dayIndex]: memberId,
    }));
  };

  const cleanedMembers = members.map((m) => ({ ...m, name: m.name.trim() }));
  const hasBlankMemberName = cleanedMembers.some((m) => !m.name);
  const allocationValidation = validateWeeklyAllocation(allocation, cleanedMembers);
  const guestValidation = guestEnabled ? validateGuestName(guestName, cleanedMembers) : { isValid: true };

  const isFormValid = !hasBlankMemberName && allocationValidation.isValid && guestValidation.isValid;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (hasBlankMemberName) {
      setError('Member names cannot be blank.');
      return;
    }

    if (!allocationValidation.isValid) {
      setError(allocationValidation.error || 'Invalid schedule allocation.');
      return;
    }

    if (guestEnabled && !guestValidation.isValid) {
      setError(guestValidation.error || 'Invalid guest display name.');
      return;
    }

    try {
      setIsSaving(true);
      await onSaveSettings(cleanedMembers, allocation, {
        enabled: guestEnabled,
        displayName: guestName.trim() || 'Guest',
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save household settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Household Settings</h2>
              <p className="text-xs text-slate-500">Members, weekly schedule & guest profile</p>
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

        <form onSubmit={handleSave} className="mt-4 space-y-5">
          {/* SECTION 0: Household Code & Sync */}
          <div className="p-3 bg-sky-50/80 rounded-xl border border-sky-200">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                <span className="text-[11px] font-bold text-sky-900 uppercase tracking-wider">
                  Household Sync Code
                </span>
              </div>
              <button
                type="button"
                onClick={onSwitchHousehold}
                className="text-[11px] font-semibold text-sky-700 hover:text-sky-900 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeftRight className="w-3 h-3" />
                Switch Household
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-sky-200/80">
              <code className="text-sm font-bold text-slate-900 tracking-wide select-all">
                {householdId}
              </code>
              <button
                type="button"
                onClick={handleCopyHouseholdCode}
                className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> Copy
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-sky-800/80 mt-1.5 leading-snug">
              Share this code with household members so their phones sync with this schedule automatically.
            </p>
          </div>

          {/* SECTION 1: Household Members */}
          <MembersListEditor members={members} onChangeMembers={handleMembersChange} />

          {/* SECTION 2: Weekly Schedule Assignment */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-sky-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Recurring Weekly Allocation
              </h3>
            </div>

            <WeeklyScheduleAssigner
              members={members}
              allocation={allocation}
              onAssignDay={handleSelectDay}
            />

            {!allocationValidation.isValid && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <span>{allocationValidation.error}</span>
              </div>
            )}
          </div>

          {/* SECTION 3: Optional Guest Profile */}
          <div className="pt-3 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-purple-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Guest Profile (Optional)
                </h3>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={guestEnabled}
                  onChange={(e) => setGuestEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                <span className="ml-2 text-xs font-medium text-slate-700">
                  {guestEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </label>
            </div>

            <p className="text-[11px] text-slate-500 leading-snug mb-3">
              Enable guest laundry for visitors. Guest loads are scheduled on-demand alongside the household rotation.
            </p>

            {guestEnabled && (
              <div className="space-y-2 p-3 bg-purple-50/60 rounded-xl border border-purple-200">
                <label className="block text-xs font-semibold text-slate-700">
                  Guest Display Name
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g., Visitor, Maya, Cousin"
                  maxLength={64}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />

                {!guestValidation.isValid && (
                  <div className="p-2 bg-rose-50 border border-rose-200 text-rose-800 text-[11px] rounded-lg flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{guestValidation.error}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-3.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !isFormValid}
              className="py-2 px-4 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white transition-colors disabled:opacity-40 cursor-pointer shadow-sm"
            >
              {isSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>

          {/* Privacy & Terms links */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-4 text-[11px] text-slate-400">
            <a
              href="https://github.com/AndheraYoddha/LaundryLoopPub/blob/main/PRIVACY.md"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-sky-600 hover:underline transition-colors"
            >
              Privacy Policy
            </a>
            <span>•</span>
            <a
              href="https://github.com/AndheraYoddha/LaundryLoopPub/blob/main/TERMS.md"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-sky-600 hover:underline transition-colors"
            >
              Terms & Conditions
            </a>
          </div>
        </form>
      </div>
    </div>
  );
};
