/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Occupant,
  HouseholdMember,
  DeviceNotificationSettings,
  getOccupantDisplayName,
} from '../types/laundry';
import {
  isBrowserNotificationSupported,
  isServiceWorkerSupported,
  requestNotificationPermission,
  registerServiceWorker,
  sendTestNotification,
} from '../utils/notifications';
import { Bell, X, Smartphone, Clock, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';

interface DeviceNotificationsModalProps {
  currentSettings: DeviceNotificationSettings;
  members: HouseholdMember[];
  guestEnabled?: boolean;
  guestDisplayName?: string;
  onClose: () => void;
  onSaveSettings: (settings: DeviceNotificationSettings) => void;
}

export const DeviceNotificationsModal: React.FC<DeviceNotificationsModalProps> = ({
  currentSettings,
  members,
  guestEnabled = false,
  guestDisplayName,
  onClose,
  onSaveSettings,
}) => {
  const [enabled, setEnabled] = useState(currentSettings.enabled);
  const [occupant, setOccupant] = useState<Occupant>(currentSettings.occupant || '');
  const [reminderTime, setReminderTime] = useState(currentSettings.reminderTime || '08:00');
  const [notifyBedding, setNotifyBedding] = useState(currentSettings.notifyBedding ?? true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const sharedMembers = members.filter((m) => m.isShared);
  const hasSharedMember = sharedMembers.length > 0;
  const personalMembers = members.filter((m) => !m.isShared);
  const baseOptions = personalMembers.length > 0 ? personalMembers : members;

  const occupantOptions: Occupant[] = baseOptions.map((m) => m.id);
  if (guestEnabled) {
    occupantOptions.push('Guest');
  }

  const handleToggleEnable = async (newVal: boolean) => {
    setEnabled(newVal);
    setPermissionDenied(false);
    setTestFeedback(null);

    if (newVal) {
      const perm = await requestNotificationPermission();
      if (perm === 'denied') {
        setPermissionDenied(true);
      } else if (!Capacitor.isNativePlatform() && isServiceWorkerSupported()) {
        await registerServiceWorker();
      }
    }
  };

  const handleSendTest = async () => {
    setIsSendingTest(true);
    setTestFeedback(null);
    try {
      const res = await sendTestNotification();
      if (res.success) {
        setPermissionDenied(false);
        setTestFeedback({
          type: 'success',
          message: Capacitor.isNativePlatform()
            ? 'Test notification scheduled! Look for it in your notification shade in 2 seconds.'
            : 'Test notification sent to your browser!',
        });
      } else {
        setTestFeedback({
          type: 'error',
          message: res.error || 'Could not deliver notification. Check permission settings.',
        });
      }
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleSave = () => {
    onSaveSettings({
      enabled,
      occupant,
      reminderTime,
      notifyBedding: hasSharedMember ? notifyBedding : false,
    });
    onClose();
  };

  const sharedNamesLabel = sharedMembers.map((m) => m.name).join(' & ');

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl border border-slate-200 max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Phone Reminders</h2>
              <p className="text-xs text-slate-500">Settings specific to this device</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close notifications modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {/* Device isolation note */}
          <div className="bg-sky-50 rounded-xl p-3 border border-sky-100 flex items-start gap-2.5 text-xs text-sky-900">
            <Smartphone className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              These preferences are saved <strong>locally on this phone</strong>. Each household member can set their own
              reminder time on their device without changing settings on other phones.
            </p>
          </div>

          {/* Master Enable Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
            <div>
              <span className="text-xs font-bold text-slate-900 block">Enable Device Reminders</span>
              <span className="text-[11px] text-slate-500">Notify when your laundry turn is due</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => handleToggleEnable(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
            </label>
          </div>

          {enabled && permissionDenied && (
            <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-snug">
                {Capacitor.isNativePlatform()
                  ? 'Notification permission was denied. Please enable Notifications for Family Laundry in Android App Settings.'
                  : !isBrowserNotificationSupported()
                  ? 'Browser notifications are not supported here. In-app reminder banners will still be shown.'
                  : 'Browser notifications are blocked. Enable notifications for this site in your browser settings, or rely on in-app banners.'}
              </p>
            </div>
          )}

          {enabled && (
            <div className="space-y-4 pt-1">
              {/* Occupant Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Who uses this phone?
                </label>
                {occupantOptions.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {occupantOptions.map((occ) => {
                      const isSelected = occupant === occ;
                      return (
                        <button
                          type="button"
                          key={occ}
                          onClick={() => setOccupant(isSelected ? '' : occ)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-sky-50 border-sky-500 text-sky-900 ring-1 ring-sky-400'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {getOccupantDisplayName(occ, members, guestDisplayName)}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    No household members configured yet. Add members in Settings first.
                  </p>
                )}
              </div>

              {/* Reminder Time */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  Reminder Time (Asia/Kolkata)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                  <span className="text-xs text-slate-500">
                    {Capacitor.isNativePlatform()
                      ? 'Scheduled directly on this phone for your upcoming turns.'
                      : 'Reminders trigger when the app is active at or after this time.'}
                  </span>
                </div>
              </div>

              {/* Shared / Bedding Reminder Checkbox (shown only if a shared member exists) */}
              {hasSharedMember && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyBedding}
                    onChange={(e) => setNotifyBedding(e.target.checked)}
                    className="mt-0.5 rounded text-sky-600 focus:ring-sky-500"
                  />
                  <div>
                    <span className="text-xs font-semibold text-slate-900 block">
                      Remind on {sharedNamesLabel} day
                    </span>
                    <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">
                      Receive a reminder when shared household laundry is scheduled.
                    </span>
                  </div>
                </label>
              )}

              {/* Send Test Notification */}
              <div>
                <button
                  type="button"
                  onClick={handleSendTest}
                  disabled={isSendingTest}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className={`w-3.5 h-3.5 text-sky-600 ${isSendingTest ? 'animate-spin' : ''}`} />
                  {isSendingTest ? 'Scheduling Test Notification...' : 'Send Test Notification'}
                </button>
                {testFeedback && (
                  <div
                    className={`mt-2 p-2.5 rounded-xl text-[11px] leading-snug flex items-start gap-1.5 ${
                      testFeedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {testFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{testFeedback.message}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-3.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="py-2 px-4 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer shadow-xs"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
};
