/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Occupant, DeviceNotificationSettings, getOccupantDisplayName } from '../types/laundry';
import {
  isBrowserNotificationSupported,
  isServiceWorkerSupported,
  getNotificationPermission,
  requestNotificationPermission,
  registerServiceWorker,
  sendBrowserNotification,
  getNotificationDiagnosticStatus,
  NotificationDiagnosticStatus,
} from '../utils/notifications';
import {
  Bell,
  X,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Clock,
  Sparkles,
  RefreshCw,
  Cpu,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';

interface DeviceNotificationsModalProps {
  currentSettings: DeviceNotificationSettings;
  guestEnabled?: boolean;
  guestDisplayName?: string;
  onClose: () => void;
  onSaveSettings: (settings: DeviceNotificationSettings) => void;
  onTriggerTestAlert: (title: string, message: string) => void;
}

export const DeviceNotificationsModal: React.FC<DeviceNotificationsModalProps> = ({
  currentSettings,
  guestEnabled = false,
  guestDisplayName,
  onClose,
  onSaveSettings,
  onTriggerTestAlert,
}) => {
  const [enabled, setEnabled] = useState(currentSettings.enabled);
  const [occupant, setOccupant] = useState<Occupant>(currentSettings.occupant);
  const [reminderTime, setReminderTime] = useState(currentSettings.reminderTime || '08:00');
  const [notifyBedding, setNotifyBedding] = useState(currentSettings.notifyBedding ?? true);

  const [diagnostics, setDiagnostics] = useState<NotificationDiagnosticStatus>({
    permission: 'unsupported',
    swSupported: false,
    swStatus: 'unregistered',
    lastError: null,
  });
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<{ type: 'success' | 'warn' | 'error'; message: string } | null>(null);
  const [isRefreshingDiag, setIsRefreshingDiag] = useState(false);

  const refreshDiagnostics = useCallback(async () => {
    setIsRefreshingDiag(true);
    try {
      const diag = await getNotificationDiagnosticStatus();
      setDiagnostics(diag);
    } finally {
      setIsRefreshingDiag(false);
    }
  }, []);

  useEffect(() => {
    refreshDiagnostics();
  }, [refreshDiagnostics]);

  const occupantOptions: Occupant[] = ['Mother', 'Father', 'Me'];
  if (guestEnabled) {
    occupantOptions.push('Guest');
  }

  const handleToggleEnable = async (newVal: boolean) => {
    setEnabled(newVal);
    if (newVal) {
      if (isBrowserNotificationSupported() && getNotificationPermission() !== 'granted') {
        await requestNotificationPermission();
      }
      if (isServiceWorkerSupported()) {
        await registerServiceWorker();
      }
      await refreshDiagnostics();
    }
  };

  const handleRequestPermissionClick = async () => {
    await requestNotificationPermission();
    if (isServiceWorkerSupported()) {
      await registerServiceWorker();
    }
    await refreshDiagnostics();
  };

  const handleSendTestNotification = async () => {
    setIsSendingTest(true);
    setTestResult(null);

    const occupantName = getOccupantDisplayName(occupant, guestDisplayName);
    const title = `🧺 Laundry Reminder Test: ${occupantName}`;
    const body = `Test reminder configured for ${occupantName} at ${reminderTime}. Notifications are active via Service Worker.`;

    try {
      // 1. Send native browser notification via ServiceWorkerRegistration.showNotification()
      const result = await sendBrowserNotification(title, {
        body,
        tag: `test-reminder-${Date.now()}`,
      });

      // 2. Always trigger in-app alert banner for visibility & testing fallback
      onTriggerTestAlert(title, body);

      // 3. Update diagnostics
      await refreshDiagnostics();

      if (result.success) {
        setTestResult({
          type: 'success',
          message:
            result.method === 'service_worker'
              ? 'Notification delivered via Service Worker (showNotification) & in-app banner!'
              : 'Notification sent via Browser Notification API & in-app banner!',
        });
      } else {
        setTestResult({
          type: 'warn',
          message: `Browser notification could not be delivered (${result.error || 'Permission not granted'}). In-app banner displayed as fallback.`,
        });
      }
    } catch (err) {
      const errMsg = (err as Error)?.message || 'Unknown notification error';
      setTestResult({
        type: 'error',
        message: `Failed: ${errMsg}. In-app alert banner displayed.`,
      });
      await refreshDiagnostics();
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleSave = () => {
    onSaveSettings({
      enabled,
      occupant,
      reminderTime,
      notifyBedding,
    });
    onClose();
  };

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
              These preferences are saved <strong>locally on this phone</strong>. Each family member can set their own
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

          {enabled && (
            <div className="space-y-4 pt-1">
              {/* Occupant Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Who uses this phone?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {occupantOptions.map((occ) => {
                    const isSelected = occupant === occ;
                    return (
                      <button
                        type="button"
                        key={occ}
                        onClick={() => setOccupant(occ)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-50 border-sky-500 text-sky-900 ring-1 ring-sky-400'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {getOccupantDisplayName(occ, guestDisplayName)}
                      </button>
                    );
                  })}
                </div>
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
                    Reminders trigger when the app is active at or after this time.
                  </span>
                </div>
              </div>

              {/* Bedding Day Checkbox */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyBedding}
                  onChange={(e) => setNotifyBedding(e.target.checked)}
                  className="mt-0.5 rounded text-sky-600 focus:ring-sky-500"
                />
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">
                    Remind on Shared Bedding day
                  </span>
                  <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">
                    Receive a reminder on Sundays for household sheets & pillowcases.
                  </span>
                </div>
              </label>

              {/* Simple Diagnostic Status Box */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <Cpu className="w-3.5 h-3.5 text-slate-600" />
                    <span>Notification Diagnostics</span>
                  </div>
                  <button
                    type="button"
                    onClick={refreshDiagnostics}
                    disabled={isRefreshingDiag}
                    className="text-[11px] text-sky-600 hover:text-sky-800 flex items-center gap-1 font-medium cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isRefreshingDiag ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                {/* 1. Permission status */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Browser Permission:</span>
                  <div className="flex items-center gap-1.5">
                    {diagnostics.permission === 'granted' ? (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Granted
                      </span>
                    ) : diagnostics.permission === 'denied' ? (
                      <span className="text-[11px] font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" /> Blocked
                      </span>
                    ) : diagnostics.permission === 'default' ? (
                      <button
                        type="button"
                        onClick={handleRequestPermissionClick}
                        className="text-[11px] font-bold text-sky-700 bg-sky-100 hover:bg-sky-200 px-2.5 py-0.5 rounded-full flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-3 h-3" /> Allow Notifications
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">
                        Unsupported
                      </span>
                    )}
                  </div>
                </div>

                {/* 2. Service Worker Registration status */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Service Worker (Mobile):</span>
                  <div className="flex items-center gap-1.5">
                    {diagnostics.swStatus === 'ready' ? (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Active (/sw.js)
                      </span>
                    ) : diagnostics.swStatus === 'registering' ? (
                      <span className="text-[11px] font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" /> Registering
                      </span>
                    ) : diagnostics.swStatus === 'failed' ? (
                      <span className="text-[11px] font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Registration Failed
                      </span>
                    ) : diagnostics.swStatus === 'unsupported' ? (
                      <span className="text-[11px] font-medium text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">
                        Not Supported
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          await registerServiceWorker();
                          await refreshDiagnostics();
                        }}
                        className="text-[11px] font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 px-2 py-0.5 rounded-full cursor-pointer"
                      >
                        Register Now
                      </button>
                    )}
                  </div>
                </div>

                {/* 3. Last notification error */}
                <div className="pt-1 border-t border-slate-200/60">
                  <div className="flex items-start justify-between text-[11px]">
                    <span className="text-slate-500 font-medium shrink-0">Last Error:</span>
                    <span
                      className={`text-right font-medium max-w-[230px] break-words ${
                        diagnostics.lastError ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {diagnostics.lastError || 'None (Ready to notify)'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Send Test Notification Button */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleSendTestNotification}
                  disabled={isSendingTest}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs disabled:opacity-60"
                >
                  <Sparkles className={`w-3.5 h-3.5 text-sky-600 ${isSendingTest ? 'animate-spin' : ''}`} />
                  {isSendingTest ? 'Dispatching test notification...' : 'Send test notification'}
                </button>

                {testResult && (
                  <div
                    className={`mt-2 p-2.5 rounded-xl text-[11px] leading-relaxed flex items-start gap-1.5 ${
                      testResult.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : testResult.type === 'warn'
                        ? 'bg-amber-50 text-amber-900 border border-amber-200'
                        : 'bg-rose-50 text-rose-900 border border-rose-200'
                    }`}
                  >
                    {testResult.type === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <span>{testResult.message}</span>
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
