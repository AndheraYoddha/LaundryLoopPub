/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Scale, AlertTriangle, Droplets, Sparkles, X } from 'lucide-react';

interface MachineGuideCardProps {
  onClose: () => void;
}

export const MachineGuideCard: React.FC<MachineGuideCardProps> = ({ onClose }) => {
  return (
    <section aria-labelledby="machine-guide-heading" className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-4 mb-4 shadow-xs">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" />
          </div>
          <div>
            <h2 id="machine-guide-heading" className="text-sm font-bold text-amber-950">
              Washing Machine Guidance (9 kg Drum)
            </h2>
            <p className="text-[11px] text-amber-800 font-medium">
              Keep cycles safe, fabrics protected, and motor healthy
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Dismiss machine guidance"
          className="text-amber-700 hover:text-amber-950 p-1 rounded-lg hover:bg-amber-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3 text-xs text-amber-900">
        <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block text-slate-900">Rated 9 kg Max Capacity</span>
            <span className="text-[11px] text-slate-600 leading-tight">
              Never overload above rated capacity. Overfilling causes poor spinning and strains the drive belt and motor.
            </span>
          </div>
        </div>

        <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200 flex items-start gap-2">
          <Droplets className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block text-slate-900">Water Absorption Varies</span>
            <span className="text-[11px] text-slate-600 leading-tight">
              Towels and heavy jeans absorb high amounts of water and weigh up to 3× heavier when soaked. Reduce volume for heavy cottons.
            </span>
          </div>
        </div>

        <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200 flex items-start gap-2 sm:col-span-2">
          <Sparkles className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block text-slate-900">Do Not Force-Mix Incompatible Fabrics</span>
            <span className="text-[11px] text-slate-600 leading-tight">
              Do not combine dark dyes with light clothes, or rough zippers with delicate silks/wools simply to fill drum space. Run separate smaller cycles when necessary.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
