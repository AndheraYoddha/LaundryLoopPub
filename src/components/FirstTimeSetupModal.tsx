/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  HouseholdMember,
  WeeklyAllocation,
  EMPTY_WEEKLY_ALLOCATION,
} from '../types/laundry';
import { validateWeeklyAllocation } from '../utils/scheduleRules';
import { MembersListEditor, WeeklyScheduleAssigner } from './HouseholdMembersEditor';
import { LaundryLoopLogo } from './LaundryLoopLogo';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Copy,
  Check,
  ArrowLeftRight,
} from 'lucide-react';

interface FirstTimeSetupModalProps {
  householdId: string;
  initialMembers?: HouseholdMember[];
  initialAllocation?: WeeklyAllocation;
  onCompleteSetup: (members: HouseholdMember[], weeklyAllocation: WeeklyAllocation) => Promise<void>;
  onSwitchHousehold: () => void;
}

export const FirstTimeSetupModal: React.FC<FirstTimeSetupModalProps> = ({
  householdId,
  initialMembers = [],
  initialAllocation = EMPTY_WEEKLY_ALLOCATION,
  onCompleteSetup,
  onSwitchHousehold,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [members, setMembers] = useState<HouseholdMember[]>(initialMembers);
  const [allocation, setAllocation] = useState<WeeklyAllocation>({ ...initialAllocation });
  const [isSaving, setIsSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(householdId);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard unavailable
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

  const handleAssignDay = (dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6, memberId: string | null) => {
    setAllocation((prev) => ({
      ...prev,
      [dayIndex]: memberId,
    }));
  };

  const handleNextStep = () => {
    setError(null);
    const cleanedMembers = members.map((m) => ({ ...m, name: m.name.trim() }));
    if (cleanedMembers.length < 1) {
      setError('Add at least 1 household member to continue.');
      return;
    }
    if (cleanedMembers.some((m) => !m.name)) {
      setError('Member names cannot be blank.');
      return;
    }
    setMembers(cleanedMembers);
    setStep(2);
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanedMembers = members.map((m) => ({ ...m, name: m.name.trim() }));
    if (cleanedMembers.some((m) => !m.name)) {
      setError('Member names cannot be blank.');
      return;
    }

    const validation = validateWeeklyAllocation(allocation, cleanedMembers);
    if (!validation.isValid) {
      setError(validation.error || 'Please review your schedule settings.');
      return;
    }

    try {
      setIsSaving(true);
      await onCompleteSetup(cleanedMembers, allocation);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save household setup.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-7">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <LaundryLoopLogo className="w-10 h-10 rounded-xl shadow-xs shrink-0" />
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">First-Time Setup</h1>
              <p className="text-xs text-slate-500">
                Step {step} of 2: {step === 1 ? 'Add Household Members' : 'Assign Weekly Schedule'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchHousehold}
            className="text-[11px] font-semibold text-slate-500 hover:text-sky-700 flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeftRight className="w-3 h-3" />
            Switch Code
          </button>
        </div>

        {/* Household Code Bar */}
        <div className="mt-3 p-2.5 bg-sky-50/80 border border-sky-200 rounded-xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <KeyRound className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span className="text-[11px] text-sky-900 font-medium shrink-0">Code:</span>
            <code className="text-xs font-bold text-slate-900 truncate select-all">{householdId}</code>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="px-2 py-1 rounded-md bg-white hover:bg-slate-100 border border-sky-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {copiedCode ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            {copiedCode ? 'Copied' : 'Copy'}
          </button>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-2 gap-2 mt-4 mb-4">
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step >= 1 ? 'bg-sky-600' : 'bg-slate-200'
            }`}
          />
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step >= 2 ? 'bg-sky-600' : 'bg-slate-200'
            }`}
          />
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Add the people in your household (or optional shared loads like Shared Bedding). You can edit this anytime in Settings.
            </p>

            <MembersListEditor members={members} onChangeMembers={handleMembersChange} />

            {error && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleNextStep}
                disabled={members.length < 1}
                className="py-2.5 px-5 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <span>Next: Weekly Schedule</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFinish} className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Assign who handles laundry on each day, or leave days as <strong>Unassigned</strong>.
            </p>

            <WeeklyScheduleAssigner
              members={members}
              allocation={allocation}
              onAssignDay={handleAssignDay}
            />

            {error && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep(1);
                }}
                className="py-2 px-3.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="py-2.5 px-5 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : 'Save & Start Schedule'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
