/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';

interface LaundryLoopLogoProps {
  className?: string;
}

export const LaundryLoopLogo: React.FC<LaundryLoopLogoProps> = ({ className = 'w-9 h-9' }) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `ll-bg-${uid}`;
  const dropId = `ll-drop-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
        <linearGradient id={dropId} x1="25" y1="21" x2="39" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="64" height="64" rx="15" fill={`url(#${bgId})`} />
      <circle cx="32" cy="32" r="18.5" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="2" />

      <path
        d="M14.91 24.92 A18.5 18.5 0 0 1 48.2 23.0"
        stroke="#ffffff"
        strokeWidth="3.75"
        strokeLinecap="round"
      />
      <path d="M49.8 18.2 L50.8 26.8 L42.5 24.2 Z" fill="#ffffff" />

      <path
        d="M49.09 39.08 A18.5 18.5 0 0 1 15.8 41.0"
        stroke="#ffffff"
        strokeWidth="3.75"
        strokeLinecap="round"
      />
      <path d="M14.2 45.8 L13.2 37.2 L21.5 39.8 Z" fill="#ffffff" />

      <path
        d="M32 20.5 C32 20.5 39.5 29.1 39.5 34.4 C39.5 38.6 36.14 42 32 42 C27.86 42 24.5 38.6 24.5 34.4 C24.5 29.1 32 20.5 32 20.5 Z"
        fill={`url(#${dropId})`}
      />
      <path
        d="M28.3 33.8 C28.1 35.8 29.1 37.6 30.8 38.3"
        stroke="#0284c7"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
};
