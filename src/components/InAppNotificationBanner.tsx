/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { InAppAlert } from '../types/laundry';
import { Bell, X, Shirt, Sparkles } from 'lucide-react';

interface InAppNotificationBannerProps {
  alerts: InAppAlert[];
  onDismissAlert: (id: string) => void;
}

export const InAppNotificationBanner: React.FC<InAppNotificationBannerProps> = ({
  alerts,
  onDismissAlert,
}) => {
  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2 mb-3" aria-live="polite">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-200 rounded-2xl p-3 shadow-xs flex items-start justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              {alert.type === 'bedding' ? (
                <Sparkles className="w-4 h-4" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
            </div>
            <div>
              <h3 className="text-xs font-bold text-sky-950">{alert.title}</h3>
              <p className="text-xs text-sky-800 mt-0.5 leading-snug">{alert.message}</p>
            </div>
          </div>

          <button
            onClick={() => onDismissAlert(alert.id)}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg text-sky-600 hover:text-sky-900 hover:bg-sky-100/70 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
