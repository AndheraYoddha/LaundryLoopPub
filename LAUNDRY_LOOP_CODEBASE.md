# Laundry Loop — Complete Codebase Export

This document contains the complete codebase, configuration files, and components of the **Laundry Loop (Family Laundry Scheduler)** application.

## Project Overview

- **App Name**: Family Laundry Scheduler ("Laundry Loop")
- **Tech Stack**: React 19, TypeScript, Vite, Tailwind CSS v4, Firebase Auth & Firestore, Web Notifications via Service Worker (`public/sw.js`).
- **Core Mechanics**: 2-2-2-1 weekly allocation (Payal/Mother, Ashok/Father, Arman/Me, and Shared Bedding on Sunday), guest scheduling, rain delay prioritization, per-device local notifications (Asia/Kolkata timezone).

## Table of Contents

- [package.json](#packagejson)
- [tsconfig.json](#tsconfigjson)
- [vite.config.ts](#viteconfigts)
- [index.html](#indexhtml)
- [firestore.rules](#firestorerules)
- [firebase.json](#firebasejson)
- [.env.example](#envexample)
- [public/sw.js](#publicswjs)
- [public/icon.svg](#publiciconsvg)
- [src/main.tsx](#srcmaintsx)
- [src/index.css](#srcindexcss)
- [src/firebase.ts](#srcfirebasets)
- [src/App.tsx](#srcapptsx)
- [src/types/laundry.ts](#srctypeslaundryts)
- [src/utils/kolkataDate.ts](#srcutilskolkatadatets)
- [src/utils/scheduleRules.ts](#srcutilsschedulerulests)
- [src/utils/scheduleRules.test.ts](#srcutilsschedulerulestestts)
- [src/utils/notifications.ts](#srcutilsnotificationsts)
- [src/utils/notifications.test.ts](#srcutilsnotificationstestts)
- [src/components/Header.tsx](#srccomponentsheadertsx)
- [src/components/AuthScreen.tsx](#srccomponentsauthscreentsx)
- [src/components/WeekCalendar.tsx](#srccomponentsweekcalendartsx)
- [src/components/LoadCard.tsx](#srccomponentsloadcardtsx)
- [src/components/SummaryStats.tsx](#srccomponentssummarystatstsx)
- [src/components/MachineGuideCard.tsx](#srccomponentsmachineguidecardtsx)
- [src/components/PostponedLoadsSection.tsx](#srccomponentspostponedloadssectiontsx)
- [src/components/AddGuestLoadModal.tsx](#srccomponentsaddguestloadmodaltsx)
- [src/components/DeleteScheduleModal.tsx](#srccomponentsdeleteschedulemodaltsx)
- [src/components/DeviceNotificationsModal.tsx](#srccomponentsdevicenotificationsmodaltsx)
- [src/components/EditAllocationModal.tsx](#srccomponentseditallocationmodaltsx)
- [src/components/LoadHistoryModal.tsx](#srccomponentsloadhistorymodaltsx)
- [src/components/NotesModal.tsx](#srccomponentsnotesmodaltsx)
- [src/components/RainDelayModal.tsx](#srccomponentsraindelaymodaltsx)
- [src/components/InAppNotificationBanner.tsx](#srccomponentsinappnotificationbannertsx)

---

## package.json

<a id="packagejson"></a>

```json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --port=3000 --host=0.0.0.0",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "test": "tsx --test src/**/*.test.ts",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.3.3",
    "@vitejs/plugin-react": "^6.1.1",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "firebase": "^13.1.0",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "vite": "^8.3.0"
  },
  "devDependencies": {
    "@types/node": "^22.14.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2",
    "@types/express": "^4.17.21"
  }
}

```

---

## tsconfig.json

<a id="tsconfigjson"></a>

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "module": "ESNext",
    "types": ["vite/client"],
    "lib": [
      "ES2022",
      "DOM",
      "DOM.Iterable"
    ],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "moduleDetection": "force",
    "allowJs": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": [
        "./*"
      ]
    },
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "exclude": ["dist"]
}

```

---

## vite.config.ts

<a id="viteconfigts"></a>

```typescript
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

```

---

## index.html

<a id="indexhtml"></a>

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Family Laundry Scheduler</title>
    <meta name="description" content="Shared weekly laundry scheduler and status manager for a 3-person household with 9kg machine guidance and manual rain delay support." />
    <meta property="og:title" content="Family Laundry Scheduler" />
    <meta property="og:description" content="Shared weekly laundry scheduler and status manager for a 3-person household with 9kg machine guidance and manual rain delay support." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>


```

---

## firestore.rules

<a id="firestorerules"></a>

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Global Safety Net: default deny
    match /{document=**} {
      allow read, write: if false;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    // Verified Household Account check
    // REPLACE 'doyourhome@gmail.com' with your actual household email if using another account
    function isApprovedHousehold() {
      return isSignedIn()
        && request.auth.token.email_verified == true
        && (
          request.auth.token.email == 'doyourhome@gmail.com'
          || request.auth.token.email == 'family@laundry.local'
        );
    }

    function isValidId(id) {
      return id is string && id.size() > 0 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$');
    }

    function isValidDateFormat(d) {
      return d is string && d.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$');
    }

    function isValidOccupant(person) {
      return person in ['Mother', 'Father', 'Me', 'Bedding', 'Guest'];
    }

    function isValidStatus(status) {
      return status in ['planned', 'washing', 'drying', 'completed', 'delayed', 'skipped'];
    }

    function isValidGuestConfig(gc) {
      return gc is map
        && gc.keys().hasAll(['enabled', 'displayName'])
        && gc.keys().hasOnly(['enabled', 'displayName'])
        && gc.enabled is bool
        && gc.displayName is string
        && gc.displayName.size() <= 64;
    }

    function isValidHouseholdConfig(data) {
      return data.keys().hasAll(['householdId', 'weeklyAllocation', 'machineCapacityKg', 'updatedAt'])
        && data.keys().hasOnly(['householdId', 'weeklyAllocation', 'machineCapacityKg', 'guestConfig', 'updatedAt', 'updatedBy'])
        && data.householdId is string && data.householdId.size() <= 64
        && data.weeklyAllocation is map
        && data.machineCapacityKg is number && data.machineCapacityKg > 0 && data.machineCapacityKg <= 25
        && (!('guestConfig' in data) || isValidGuestConfig(data.guestConfig))
        && data.updatedAt is string && data.updatedAt.size() <= 64
        && (!('updatedBy' in data) || (data.updatedBy is string && data.updatedBy.size() <= 128));
    }

    function isValidLoad(data) {
      return data.keys().hasAll(['id', 'scheduledDate', 'originalDate', 'assignedTo', 'originalOwner', 'status', 'createdAt', 'updatedAt'])
        && data.keys().hasOnly(['id', 'scheduledDate', 'originalDate', 'assignedTo', 'originalOwner', 'status', 'notes', 'delayReason', 'isConflictApproved', 'createdAt', 'updatedAt'])
        && data.id is string && data.id.size() <= 128
        && isValidDateFormat(data.scheduledDate)
        && isValidDateFormat(data.originalDate)
        && isValidOccupant(data.assignedTo)
        && isValidOccupant(data.originalOwner)
        && isValidStatus(data.status)
        && (!('notes' in data) || (data.notes is string && data.notes.size() <= 500))
        && (!('delayReason' in data) || (data.delayReason is string && data.delayReason.size() <= 200))
        && (!('isConflictApproved' in data) || (data.isConflictApproved is bool))
        && data.createdAt is string && data.createdAt.size() <= 64
        && data.updatedAt is string && data.updatedAt.size() <= 64;
    }

    match /households/{householdId} {
      allow get: if isApprovedHousehold() && isValidId(householdId);

      match /config/{configId} {
        allow get, list: if isApprovedHousehold() && isValidId(householdId);
        allow create: if isApprovedHousehold()
          && isValidId(householdId)
          && isValidId(configId)
          && isValidHouseholdConfig(request.resource.data);
        allow update: if isApprovedHousehold()
          && isValidId(householdId)
          && isValidId(configId)
          && isValidHouseholdConfig(request.resource.data);
      }

      match /loads/{loadId} {
        // Allows reading current and historical loads at all times
        allow get, list: if isApprovedHousehold() && isValidId(householdId);

        // Allows creating regular loads; guest loads require guest feature to be enabled
        allow create: if isApprovedHousehold()
          && isValidId(householdId)
          && isValidId(loadId)
          && isValidLoad(request.resource.data)
          && (
            request.resource.data.assignedTo != 'Guest'
            || (
              exists(/databases/$(database)/documents/households/$(householdId)/config/master)
              && get(/databases/$(database)/documents/households/$(householdId)/config/master).data.guestConfig.enabled == true
            )
          );

        // Allows updating load status, notes, or delays while protecting immortal fields
        allow update: if isApprovedHousehold()
          && isValidId(householdId)
          && isValidId(loadId)
          && isValidLoad(request.resource.data)
          && request.resource.data.id == resource.data.id
          && request.resource.data.originalDate == resource.data.originalDate
          && request.resource.data.originalOwner == resource.data.originalOwner
          && request.resource.data.createdAt == resource.data.createdAt;

        allow delete: if isApprovedHousehold() && isValidId(householdId) && isValidId(loadId);
      }
    }
  }
}

```

---

## firebase.json

<a id="firebasejson"></a>

```json
{
  "firestore": {
    "databaseId": "ai-studio-familylaundrysch-db9f16f2-9b4e-44b4-9865-069afc3b794a",
    "rules": "firestore.rules",
    "edition": "ENTERPRISE",
    "dataAccessMode": "FIRESTORE_NATIVE"
  }
}
```

---

## .env.example

<a id="envexample"></a>

```bash
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"

```

---

## public/sw.js

<a id="publicswjs"></a>

```javascript
/**
 * Service Worker for Family Laundry Scheduler (Laundry Loop)
 * Enables mobile browser notifications in Chrome, Brave, and other Chromium browsers
 * using ServiceWorkerRegistration.showNotification()
 */

self.addEventListener('install', (event) => {
  // Activate immediately without waiting
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Take control of all pages within scope immediately
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  // Bring any open window of the app to focus, or open a new one
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PING') {
    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage({ type: 'PONG', status: 'active' });
    }
  }
});

```

---

## public/icon.svg

<a id="publiciconsvg"></a>

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="14" fill="#0284c7" />
  <circle cx="32" cy="35" r="18" fill="#ffffff" opacity="0.15" />
  <circle cx="32" cy="35" r="14" fill="#ffffff" opacity="0.25" />
  <path d="M22 22h20M22 26h6" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="32" cy="37" r="9" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-dasharray="3 3"/>
  <circle cx="32" cy="37" r="4" fill="#ffffff"/>
  <circle cx="42" cy="24" r="2" fill="#38bdf8"/>
</svg>

```

---

## src/main.tsx

<a id="srcmaintsx"></a>

```tsx
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

```

---

## src/index.css

<a id="srcindexcss"></a>

```css
@import "tailwindcss";

```

---

## src/firebase.ts

<a id="srcfirebasets"></a>

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Initial test connection check per Firebase skill instructions
export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase connection check: client is offline or network is waiting.');
    }
  }
}

```

---

## src/App.tsx

<a id="srcapptsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, testConnection } from './firebase';
import {
  LaundryLoad,
  LoadStatus,
  Occupant,
  WeeklyAllocation,
  HouseholdConfig,
  GuestConfig,
  DeviceNotificationSettings,
  InAppAlert,
} from './types/laundry';
import {
  DEFAULT_WEEKLY_ALLOCATION,
  calculateLaundryStats,
  getNextUpcomingLoad,
} from './utils/scheduleRules';
import {
  getTodayKolkata,
  getMondayToSundayWeek,
  addDays,
  getCurrentKolkataDayOfWeek,
} from './utils/kolkataDate';
import {
  getDeviceNotificationSettings,
  saveDeviceNotificationSettings,
  checkDueReminders,
  registerServiceWorker,
} from './utils/notifications';

import { Header } from './components/Header';
import { AuthScreen } from './components/AuthScreen';
import { MachineGuideCard } from './components/MachineGuideCard';
import { SummaryStats } from './components/SummaryStats';
import { PostponedLoadsSection } from './components/PostponedLoadsSection';
import { WeekCalendar } from './components/WeekCalendar';
import { RainDelayModal } from './components/RainDelayModal';
import { EditAllocationModal } from './components/EditAllocationModal';
import { AddGuestLoadModal } from './components/AddGuestLoadModal';
import { LoadHistoryModal } from './components/LoadHistoryModal';
import { NotesModal } from './components/NotesModal';
import { DeleteScheduleModal } from './components/DeleteScheduleModal';
import { DeviceNotificationsModal } from './components/DeviceNotificationsModal';
import { InAppNotificationBanner } from './components/InAppNotificationBanner';
import { Loader2, RefreshCw } from 'lucide-react';

const HOUSEHOLD_ID = 'default';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const isDemoMode = typeof window !== 'undefined' && (
    new URLSearchParams(window.location.search).get('autostart') === '1' ||
    new URLSearchParams(window.location.search).get('demo') === '1'
  );

  // Household settings & loads
  const [config, setConfig] = useState<HouseholdConfig>({
    householdId: HOUSEHOLD_ID,
    weeklyAllocation: DEFAULT_WEEKLY_ALLOCATION,
    machineCapacityKg: 9,
    updatedAt: new Date().toISOString(),
  });
  const [loads, setLoads] = useState<LaundryLoad[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(true);

  // Active view states
  const todayStr = useMemo(() => getTodayKolkata(), []);
  const [currentWeekDays, setCurrentWeekDays] = useState<string[]>(() =>
    getMondayToSundayWeek(todayStr)
  );
  const [selectedFilter, setSelectedFilter] = useState<Occupant | 'All'>('All');
  const [isGuideOpen, setIsGuideOpen] = useState(true);

  // Seed demo data if demo mode is enabled
  useEffect(() => {
    if (isDemoMode && !currentUser) {
      const week = getMondayToSundayWeek(todayStr);
      const demoLoads: LaundryLoad[] = [
        {
          id: `demo_${week[0]}_Mother`,
          scheduledDate: week[0],
          originalDate: week[0],
          assignedTo: 'Mother',
          originalOwner: 'Mother',
          status: 'completed',
          notes: 'Cotton daily wear & tea towels',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: `demo_${week[1]}_Father`,
          scheduledDate: week[1],
          originalDate: week[1],
          assignedTo: 'Father',
          originalOwner: 'Father',
          status: 'completed',
          notes: 'Office formal shirts (gentle spin)',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: `demo_${week[2]}_Me`,
          scheduledDate: week[2],
          originalDate: week[2],
          assignedTo: 'Me',
          originalOwner: 'Me',
          status: 'washing',
          notes: 'Gym clothes & denim jeans',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: `demo_${week[3]}_Mother`,
          scheduledDate: week[3],
          originalDate: week[3],
          assignedTo: 'Mother',
          originalOwner: 'Mother',
          status: 'planned',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: `demo_${week[4]}_Father`,
          scheduledDate: addDays(week[4], 1),
          originalDate: week[4],
          assignedTo: 'Father',
          originalOwner: 'Father',
          status: 'delayed',
          delayReason: 'Rain',
          isConflictApproved: true,
          notes: 'Postponed due to monsoon showers',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: `demo_${week[5]}_Me`,
          scheduledDate: week[5],
          originalDate: week[5],
          assignedTo: 'Me',
          originalOwner: 'Me',
          status: 'planned',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: `demo_${week[6]}_Bedding`,
          scheduledDate: week[6],
          originalDate: week[6],
          assignedTo: 'Bedding',
          originalOwner: 'Bedding',
          status: 'planned',
          notes: 'Shared bedsheets & pillowcases (9kg load)',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: `demo_${week[4]}_Guest`,
          scheduledDate: week[4],
          originalDate: week[4],
          assignedTo: 'Guest',
          originalOwner: 'Guest',
          status: 'planned',
          notes: 'Visiting for the weekend • Special linen cycle',
          isConflictApproved: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
      setConfig((prev) => ({
        ...prev,
        guestConfig: {
          enabled: true,
          displayName: 'Uncle Rohan',
        },
      }));
      setLoads(demoLoads);
      setIsDataLoading(false);
    }
  }, [isDemoMode, currentUser, todayStr]);

  // Modals & User Feedback
  const [rescheduleLoad, setRescheduleLoad] = useState<LaundryLoad | null>(null);
  const [notesLoad, setNotesLoad] = useState<LaundryLoad | null>(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const [deleteTargetLoad, setDeleteTargetLoad] = useState<LaundryLoad | null>(null);
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState(false);
  const [deviceNotificationSettings, setDeviceNotificationSettings] = useState<DeviceNotificationSettings>(() =>
    getDeviceNotificationSettings()
  );
  const [inAppAlerts, setInAppAlerts] = useState<InAppAlert[]>([]);

  // 1. Check Firestore connection on boot
  useEffect(() => {
    testConnection().catch(console.warn);
  }, []);

  // 2. Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleRefreshAuth = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setCurrentUser({ ...auth.currentUser });
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  // 3. Firestore Realtime Listeners (Only when verified user is signed in)
  useEffect(() => {
    if (!currentUser || !currentUser.emailVerified) {
      setIsDataLoading(false);
      return;
    }

    setIsDataLoading(true);

    const configDocRef = doc(db, 'households', HOUSEHOLD_ID, 'config', 'master');
    const loadsColRef = collection(db, 'households', HOUSEHOLD_ID, 'loads');

    // Subscribe to household configuration
    const unsubConfig = onSnapshot(
      configDocRef,
      async (snapshot) => {
        if (snapshot.exists()) {
          setConfig(snapshot.data() as HouseholdConfig);
        } else {
          // Initialize master configuration if not present
          const initialConfig: HouseholdConfig = {
            householdId: HOUSEHOLD_ID,
            weeklyAllocation: DEFAULT_WEEKLY_ALLOCATION,
            machineCapacityKg: 9,
            updatedAt: new Date().toISOString(),
            updatedBy: currentUser.email || 'household',
          };
          try {
            await setDoc(configDocRef, initialConfig);
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `households/${HOUSEHOLD_ID}/config/master`);
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `households/${HOUSEHOLD_ID}/config/master`);
      }
    );

    // Subscribe to loads collection
    const unsubLoads = onSnapshot(
      loadsColRef,
      (snapshot) => {
        const docs: LaundryLoad[] = [];
        snapshot.forEach((d) => {
          docs.push(d.data() as LaundryLoad);
        });
        setLoads(docs);
        setIsDataLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `households/${HOUSEHOLD_ID}/loads`);
        setIsDataLoading(false);
      }
    );

    return () => {
      unsubConfig();
      unsubLoads();
    };
  }, [currentUser]);

  // 4. Safe Auto-Generation of Missing Loads for the Active Week
  // This ensures calendar days have default planned loads without overwriting existing load statuses
  useEffect(() => {
    if (!currentUser || !currentUser.emailVerified || isDataLoading) return;

    const populateMissingWeekLoads = async () => {
      for (const dateStr of currentWeekDays) {
        const dayOfWeekIndex = getCurrentKolkataDayOfWeek(dateStr) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
        const assignedPerson = config.weeklyAllocation[dayOfWeekIndex];
        const docId = `load_${dateStr}_${assignedPerson}`;

        // Check if a load already exists in local snapshot state for this date and occupant
        const existsLocally = loads.some(
          (l) => (l.id === docId || (l.scheduledDate === dateStr && l.assignedTo === assignedPerson))
        );

        if (!existsLocally) {
          const loadDocRef = doc(db, 'households', HOUSEHOLD_ID, 'loads', docId);
          try {
            const snap = await getDoc(loadDocRef);
            if (!snap.exists()) {
              const newLoad: LaundryLoad = {
                id: docId,
                scheduledDate: dateStr,
                originalDate: dateStr,
                assignedTo: assignedPerson,
                originalOwner: assignedPerson,
                status: 'planned',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };
              await setDoc(loadDocRef, newLoad);
            }
          } catch (err) {
            // Quietly catch to avoid blocking UI if another device wrote concurrently
            console.warn('Note on safe load init:', err);
          }
        }
      }
    };

    populateMissingWeekLoads();
  }, [currentUser, isDataLoading, currentWeekDays, config.weeklyAllocation, loads]);

  // Week navigation
  const isCurrentWeek = useMemo(() => {
    const defaultWeek = getMondayToSundayWeek(todayStr);
    return currentWeekDays[0] === defaultWeek[0];
  }, [currentWeekDays, todayStr]);

  const handlePrevWeek = () => {
    const monday = currentWeekDays[0];
    const prevMonday = addDays(monday, -7);
    setCurrentWeekDays(getMondayToSundayWeek(prevMonday));
  };

  const handleNextWeek = () => {
    const monday = currentWeekDays[0];
    const nextMonday = addDays(monday, 7);
    setCurrentWeekDays(getMondayToSundayWeek(nextMonday));
  };

  const handleJumpToToday = () => {
    setCurrentWeekDays(getMondayToSundayWeek(todayStr));
  };

  // Status updates
  const handleUpdateStatus = useCallback(
    async (load: LaundryLoad, status: LoadStatus) => {
      if (!currentUser) {
        setLoads((prev) =>
          prev.map((l) => (l.id === load.id ? { ...l, status, updatedAt: new Date().toISOString() } : l))
        );
        return;
      }
      const loadRef = doc(db, 'households', HOUSEHOLD_ID, 'loads', load.id);
      try {
        await updateDoc(loadRef, {
          status,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `households/${HOUSEHOLD_ID}/loads/${load.id}`);
      }
    },
    [currentUser]
  );

  // Manual Rain Delay / Postpone
  const handleConfirmDelay = useCallback(
    async (
      load: LaundryLoad,
      newDate: string,
      reason: string,
      confirmedConflict: boolean
    ) => {
      if (!currentUser) {
        setLoads((prev) =>
          prev.map((l) =>
            l.id === load.id
              ? {
                  ...l,
                  status: 'delayed',
                  scheduledDate: newDate,
                  delayReason: reason,
                  isConflictApproved: confirmedConflict,
                  updatedAt: new Date().toISOString(),
                }
              : l
          )
        );
        return;
      }
      const loadRef = doc(db, 'households', HOUSEHOLD_ID, 'loads', load.id);
      try {
        await updateDoc(loadRef, {
          status: 'delayed',
          scheduledDate: newDate,
          delayReason: reason,
          isConflictApproved: confirmedConflict,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `households/${HOUSEHOLD_ID}/loads/${load.id}`);
      }
    },
    [currentUser]
  );

  // Save Note
  const handleSaveNote = useCallback(
    async (load: LaundryLoad, note: string) => {
      if (!currentUser) {
        setLoads((prev) =>
          prev.map((l) => (l.id === load.id ? { ...l, notes: note, updatedAt: new Date().toISOString() } : l))
        );
        return;
      }
      const loadRef = doc(db, 'households', HOUSEHOLD_ID, 'loads', load.id);
      try {
        await updateDoc(loadRef, {
          notes: note,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `households/${HOUSEHOLD_ID}/loads/${load.id}`);
      }
    },
    [currentUser]
  );

  // Save Weekly Allocation & Guest Configuration
  const handleSaveSettings = useCallback(
    async (newAllocation: WeeklyAllocation, guestConfig: GuestConfig) => {
      if (!currentUser) {
        setConfig((prev) => ({
          ...prev,
          weeklyAllocation: newAllocation,
          guestConfig,
          updatedAt: new Date().toISOString(),
        }));
        return;
      }
      const configDocRef = doc(db, 'households', HOUSEHOLD_ID, 'config', 'master');
      try {
        await updateDoc(configDocRef, {
          weeklyAllocation: newAllocation,
          guestConfig,
          updatedAt: new Date().toISOString(),
          updatedBy: currentUser?.email || 'household',
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `households/${HOUSEHOLD_ID}/config/master`);
      }
    },
    [currentUser]
  );

  // Add guest load
  const handleAddGuestLoad = useCallback(
    async (
      dateStr: string,
      status: LoadStatus,
      note: string,
      confirmedConflict: boolean
    ) => {
      const timestamp = Date.now();
      const docId = `load_${dateStr}_Guest_${timestamp}`;
      const trimmedNote = note.trim();
      const guestLoad: LaundryLoad = {
        id: docId,
        scheduledDate: dateStr,
        originalDate: dateStr,
        assignedTo: 'Guest',
        originalOwner: 'Guest',
        status,
        ...(trimmedNote ? { notes: trimmedNote } : {}),
        isConflictApproved: confirmedConflict,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (!currentUser) {
        setLoads((prev) => [...prev, guestLoad]);
        return;
      }

      const loadRef = doc(db, 'households', HOUSEHOLD_ID, 'loads', docId);
      try {
        await setDoc(loadRef, guestLoad);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `households/${HOUSEHOLD_ID}/loads/${docId}`);
        throw err;
      }
    },
    [currentUser]
  );

  // Add extra load for a day
  const handleAddExtraLoad = useCallback(
    async (dateStr: string, assignedTo: Occupant) => {
      const timestamp = Date.now();
      const docId = `load_${dateStr}_${assignedTo}_${timestamp}`;
      const extraLoad: LaundryLoad = {
        id: docId,
        scheduledDate: dateStr,
        originalDate: dateStr,
        assignedTo,
        originalOwner: assignedTo,
        status: 'planned',
        notes: 'Extra wash load',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (!currentUser) {
        setLoads((prev) => [...prev, extraLoad]);
        return;
      }

      const loadRef = doc(db, 'households', HOUSEHOLD_ID, 'loads', docId);
      try {
        await setDoc(loadRef, extraLoad);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `households/${HOUSEHOLD_ID}/loads/${docId}`);
      }
    },
    [currentUser]
  );

  // Derived state: today's assigned occupant
  const todayDayOfWeekIndex = getCurrentKolkataDayOfWeek(todayStr) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const todayAssigned = config.weeklyAllocation[todayDayOfWeekIndex];

  // Derived state: stats & upcoming
  const stats = useMemo(() => calculateLaundryStats(loads), [loads]);
  const nextLoad = useMemo(() => getNextUpcomingLoad(loads, todayStr), [loads, todayStr]);

  // Derived state: delayed loads that retain priority
  const delayedLoadsNeedingAttention = useMemo(() => {
    return loads
      .filter((l) => l.status === 'delayed')
      .filter((l) => {
        if (selectedFilter === 'All') return true;
        return l.assignedTo === selectedFilter || l.originalOwner === selectedFilter;
      })
      .sort((a, b) => (a.originalDate > b.originalDate ? 1 : -1));
  }, [loads, selectedFilter]);

  const guestDisplayName = config.guestConfig?.displayName || 'Guest';
  const hasGuestLoads = useMemo(
    () => loads.some((l) => l.assignedTo === 'Guest' || l.originalOwner === 'Guest'),
    [loads]
  );

  // Delete one-off schedule with confirmation
  const handleConfirmDeleteLoad = useCallback(
    async (load: LaundryLoad) => {
      if (!currentUser) {
        setLoads((prev) => prev.filter((l) => l.id !== load.id));
        return;
      }
      const loadRef = doc(db, 'households', HOUSEHOLD_ID, 'loads', load.id);
      try {
        await deleteDoc(loadRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `households/${HOUSEHOLD_ID}/loads/${load.id}`);
        throw err;
      }
    },
    [currentUser]
  );

  // Device Notifications handling
  const handleSaveNotificationSettings = useCallback((newSettings: DeviceNotificationSettings) => {
    setDeviceNotificationSettings(newSettings);
    saveDeviceNotificationSettings(newSettings);
  }, []);

  const handleTriggerTestAlert = useCallback((title: string, message: string) => {
    setInAppAlerts((prev) => [
      ...prev,
      {
        id: `test_${Date.now()}`,
        title,
        message,
        type: 'info',
        timestamp: new Date().toISOString(),
      },
    ]);
  }, []);

  const handleDismissAlert = useCallback((id: string) => {
    setInAppAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  // Register service worker on mount to support mobile notifications (Chrome/Brave)
  useEffect(() => {
    registerServiceWorker();
  }, []);

  // Periodic & visibility check for due laundry reminders on this phone
  const runReminderCheck = useCallback(async () => {
    if (!deviceNotificationSettings.enabled) return;
    const result = await checkDueReminders(loads, deviceNotificationSettings, config.guestConfig?.displayName);
    if (result.inAppAlerts.length > 0) {
      setInAppAlerts((prev) => {
        const existingTitles = new Set(prev.map((a) => a.title));
        const fresh = result.inAppAlerts.filter((a) => !existingTitles.has(a.title));
        return [...prev, ...fresh];
      });
    }
  }, [loads, deviceNotificationSettings, config.guestConfig?.displayName]);

  useEffect(() => {
    runReminderCheck();
    const interval = setInterval(runReminderCheck, 30000);
    return () => clearInterval(interval);
  }, [runReminderCheck]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runReminderCheck();
      }
    };
    const handleFocus = () => {
      runReminderCheck();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [runReminderCheck]);

  // If Auth is loading
  if (isAuthLoading && !isDemoMode) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-sky-600 animate-spin mb-3" />
        <p className="text-xs font-semibold text-slate-600">Connecting to household scheduler...</p>
      </div>
    );
  }

  // If Not Logged In or Email Not Verified
  if (!isDemoMode && (!currentUser || !currentUser.emailVerified)) {
    return (
      <AuthScreen
        currentUser={currentUser}
        onRefreshAuth={handleRefreshAuth}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-sans">
      <Header
        selectedFilter={selectedFilter}
        onFilterChange={setSelectedFilter}
        todayAssigned={todayAssigned}
        guestConfig={config.guestConfig}
        hasGuestLoads={hasGuestLoads}
        notificationsEnabled={deviceNotificationSettings.enabled}
        onOpenScheduleModal={() => setIsScheduleModalOpen(true)}
        onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
        onOpenGuestModal={() => setIsGuestModalOpen(true)}
        onOpenNotificationsModal={() => setIsNotificationsModalOpen(true)}
        onToggleGuide={() => setIsGuideOpen(!isGuideOpen)}
        isGuideOpen={isGuideOpen}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-4 space-y-4">
        {/* Device In-App Reminder Banner Fallback */}
        <InAppNotificationBanner alerts={inAppAlerts} onDismissAlert={handleDismissAlert} />

        {/* Machine Capacity Guidance Banner */}
        {isGuideOpen && (
          <MachineGuideCard onClose={() => setIsGuideOpen(false)} />
        )}

        {/* Summary Stats & Next Upcoming Load */}
        <SummaryStats stats={stats} nextLoad={nextLoad} />

        {/* Fairness Protection: Postponed Loads Section */}
        <PostponedLoadsSection
          delayedLoads={delayedLoadsNeedingAttention}
          guestDisplayName={guestDisplayName}
          weeklyAllocation={config.weeklyAllocation}
          onOpenRainDelayModal={(load) => setRescheduleLoad(load)}
          onUpdateStatus={handleUpdateStatus}
          onOpenNotesModal={(load) => setNotesLoad(load)}
          onDeleteLoad={(load) => setDeleteTargetLoad(load)}
        />

        {/* 7-Day Weekly Calendar */}
        <WeekCalendar
          currentWeekDays={currentWeekDays}
          onPrevWeek={handlePrevWeek}
          onNextWeek={handleNextWeek}
          onJumpToToday={handleJumpToToday}
          isCurrentWeek={isCurrentWeek}
          loads={loads}
          weeklyAllocation={config.weeklyAllocation}
          selectedFilter={selectedFilter}
          guestDisplayName={guestDisplayName}
          onUpdateStatus={handleUpdateStatus}
          onOpenRainDelayModal={(load) => setRescheduleLoad(load)}
          onOpenNotesModal={(load) => setNotesLoad(load)}
          onAddExtraLoadForDay={handleAddExtraLoad}
          onDeleteLoad={(load) => setDeleteTargetLoad(load)}
        />
      </main>

      {/* Modals */}
      {rescheduleLoad && (
        <RainDelayModal
          load={rescheduleLoad}
          allLoads={loads}
          weeklyAllocation={config.weeklyAllocation}
          guestDisplayName={guestDisplayName}
          onClose={() => setRescheduleLoad(null)}
          onConfirmDelay={handleConfirmDelay}
        />
      )}

      {notesLoad && (
        <NotesModal
          load={notesLoad}
          guestDisplayName={guestDisplayName}
          onClose={() => setNotesLoad(null)}
          onSaveNote={handleSaveNote}
        />
      )}

      {isScheduleModalOpen && (
        <EditAllocationModal
          currentAllocation={config.weeklyAllocation}
          currentGuestConfig={config.guestConfig}
          onClose={() => setIsScheduleModalOpen(false)}
          onSaveSettings={handleSaveSettings}
        />
      )}

      {isHistoryModalOpen && (
        <LoadHistoryModal
          loads={loads}
          guestDisplayName={guestDisplayName}
          onClose={() => setIsHistoryModalOpen(false)}
        />
      )}

      {isGuestModalOpen && (
        <AddGuestLoadModal
          guestDisplayName={guestDisplayName}
          allLoads={loads}
          weeklyAllocation={config.weeklyAllocation}
          onClose={() => setIsGuestModalOpen(false)}
          onAddGuestLoad={handleAddGuestLoad}
        />
      )}

      {deleteTargetLoad && (
        <DeleteScheduleModal
          load={deleteTargetLoad}
          guestDisplayName={guestDisplayName}
          onClose={() => setDeleteTargetLoad(null)}
          onConfirmDelete={handleConfirmDeleteLoad}
        />
      )}

      {isNotificationsModalOpen && (
        <DeviceNotificationsModal
          currentSettings={deviceNotificationSettings}
          guestEnabled={config.guestConfig?.enabled}
          guestDisplayName={guestDisplayName}
          onClose={() => setIsNotificationsModalOpen(false)}
          onSaveSettings={handleSaveNotificationSettings}
          onTriggerTestAlert={handleTriggerTestAlert}
        />
      )}
    </div>
  );
}

```

---

## src/types/laundry.ts

<a id="srctypeslaundryts"></a>

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Occupant = 'Mother' | 'Father' | 'Me' | 'Bedding' | 'Guest';

export type LoadStatus = 'planned' | 'washing' | 'drying' | 'completed' | 'delayed' | 'skipped';

export interface WeeklyAllocation {
  // Day of week index 0=Sunday, 1=Monday, ..., 6=Saturday
  0: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Sunday
  1: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Monday
  2: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Tuesday
  3: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Wednesday
  4: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Thursday
  5: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Friday
  6: 'Mother' | 'Father' | 'Me' | 'Bedding'; // Saturday
}

export interface GuestConfig {
  enabled: boolean;
  displayName: string;
}

export interface HouseholdConfig {
  householdId: string;
  weeklyAllocation: WeeklyAllocation;
  machineCapacityKg: number;
  guestConfig?: GuestConfig;
  updatedAt: string;
  updatedBy?: string;
}

export interface LaundryLoad {
  id: string;
  scheduledDate: string; // YYYY-MM-DD in Asia/Kolkata
  originalDate: string;  // YYYY-MM-DD in Asia/Kolkata
  assignedTo: Occupant;
  originalOwner: Occupant;
  status: LoadStatus;
  notes?: string;
  delayReason?: string;
  isConflictApproved?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DelayReason = 'Rain' | 'Clothes not dry' | 'Machine unavailable' | 'Other';

export interface RescheduleConflict {
  hasConflict: boolean;
  conflictingLoads: LaundryLoad[];
  assignedPersonForDate?: 'Mother' | 'Father' | 'Me' | 'Bedding';
  message?: string;
}

export const OCCUPANT_DISPLAY_NAMES: Record<'Mother' | 'Father' | 'Me' | 'Bedding', string> = {
  Mother: 'Payal',
  Father: 'Ashok',
  Me: 'Arman',
  Bedding: 'Shared Bedding',
};

export function getOccupantDisplayName(occupant: Occupant, guestDisplayName?: string): string {
  if (occupant === 'Guest') {
    return guestDisplayName?.trim() || 'Guest';
  }
  return OCCUPANT_DISPLAY_NAMES[occupant as keyof typeof OCCUPANT_DISPLAY_NAMES] || occupant;
}

export interface DeviceNotificationSettings {
  enabled: boolean;
  occupant: Occupant;
  reminderTime: string; // "HH:MM" e.g. "08:00"
  notifyBedding: boolean;
}

export interface InAppAlert {
  id: string;
  title: string;
  message: string;
  type: 'reminder' | 'bedding' | 'info';
  timestamp: string;
}

```

---

## src/utils/kolkataDate.ts

<a id="srcutilskolkatadatets"></a>

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const KOLKATA_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns today's date in YYYY-MM-DD format within the Asia/Kolkata timezone.
 */
export function getTodayKolkata(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: KOLKATA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date()); // Outputs YYYY-MM-DD
}

/**
 * Returns the current day of the week in Asia/Kolkata (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
 */
export function getCurrentKolkataDayOfWeek(dateStr?: string): number {
  const d = dateStr ? parseKolkataDate(dateStr) : new Date();
  const dayStr = new Intl.DateTimeFormat('en-US', {
    timeZone: KOLKATA_TIMEZONE,
    weekday: 'short',
  }).format(d);

  const days: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return days[dayStr] ?? 0;
}

/**
 * Parses a YYYY-MM-DD string into a Date object anchored to midnight in Kolkata
 */
export function parseKolkataDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  // Construct date in UTC then adjust or construct standard Date
  const date = new Date(Date.UTC(year, month - 1, day, 6, 0, 0)); // Approx mid-day in IST
  return date;
}

/**
 * Adds or subtracts days to a YYYY-MM-DD string and returns the new YYYY-MM-DD string
 */
export function addDays(dateStr: string, daysToAdd: number): string {
  const d = parseKolkataDate(dateStr);
  d.setUTCDate(d.getUTCDate() + daysToAdd);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a YYYY-MM-DD string for display in Asia/Kolkata
 */
export function formatKolkataDisplay(
  dateStr: string,
  style: 'full' | 'short' | 'dayOnly' | 'dateOnly' = 'full'
): string {
  const d = parseKolkataDate(dateStr);

  if (style === 'dayOnly') {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: KOLKATA_TIMEZONE,
      weekday: 'long',
    }).format(d);
  }

  if (style === 'dateOnly') {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: KOLKATA_TIMEZONE,
      month: 'short',
      day: 'numeric',
    }).format(d);
  }

  if (style === 'short') {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: KOLKATA_TIMEZONE,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(d);
  }

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: KOLKATA_TIMEZONE,
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

/**
 * Returns an array of 7 date strings (Monday to Sunday) containing targetDateStr
 */
export function getMondayToSundayWeek(targetDateStr: string): string[] {
  const dayOfWeek = getCurrentKolkataDayOfWeek(targetDateStr);
  // If dayOfWeek is 0 (Sunday), offset from Monday is -6. If Monday (1), offset is 0. If Tuesday (2), offset is -1, etc.
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const mondayDate = addDays(targetDateStr, -daysSinceMonday);

  const week: string[] = [];
  for (let i = 0; i < 7; i++) {
    week.push(addDays(mondayDate, i));
  }
  return week;
}

/**
 * Returns a friendly relative label: "Today", "Tomorrow", "Yesterday", or "Oct 24"
 */
export function getRelativeKolkataLabel(dateStr: string): string {
  const today = getTodayKolkata();
  if (dateStr === today) return 'Today';
  if (dateStr === addDays(today, 1)) return 'Tomorrow';
  if (dateStr === addDays(today, -1)) return 'Yesterday';
  return formatKolkataDisplay(dateStr, 'short');
}

/**
 * Returns current time formatted as "HH:MM" (24h) in Asia/Kolkata
 */
export function getCurrentKolkataTime(): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: KOLKATA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return formatter.format(new Date());
}

```

---

## src/utils/scheduleRules.ts

<a id="srcutilsschedulerulests"></a>

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Occupant, WeeklyAllocation, LaundryLoad, RescheduleConflict, getOccupantDisplayName } from '../types/laundry';
import { getCurrentKolkataDayOfWeek, parseKolkataDate } from './kolkataDate';

export const DEFAULT_WEEKLY_ALLOCATION: WeeklyAllocation = {
  1: 'Mother',  // Monday
  2: 'Father',  // Tuesday
  3: 'Me',      // Wednesday
  4: 'Mother',  // Thursday
  5: 'Father',  // Friday
  6: 'Me',      // Saturday
  0: 'Bedding', // Sunday
};

export const OCCUPANTS: Array<'Mother' | 'Father' | 'Me' | 'Bedding'> = [
  'Mother',
  'Father',
  'Me',
  'Bedding',
];

/**
 * Validates that the weekly allocation contains:
 * - Exactly 2 days for Mother
 * - Exactly 2 days for Father
 * - Exactly 2 days for Me
 * - Exactly 1 day for Bedding
 */
export function validateWeeklyAllocation(allocation: WeeklyAllocation): { isValid: boolean; error?: string } {
  const counts: Record<'Mother' | 'Father' | 'Me' | 'Bedding', number> = {
    Mother: 0,
    Father: 0,
    Me: 0,
    Bedding: 0,
  };

  const days = [0, 1, 2, 3, 4, 5, 6] as const;
  for (const day of days) {
    const person = allocation[day];
    if (!person || !counts.hasOwnProperty(person)) {
      return { isValid: false, error: `Invalid assignee for day ${day}` };
    }
    counts[person]++;
  }

  if (counts.Mother !== 2) {
    return {
      isValid: false,
      error: `Payal must have exactly 2 allocated days per week (currently ${counts.Mother}).`,
    };
  }
  if (counts.Father !== 2) {
    return {
      isValid: false,
      error: `Ashok must have exactly 2 allocated days per week (currently ${counts.Father}).`,
    };
  }
  if (counts.Me !== 2) {
    return {
      isValid: false,
      error: `Arman must have exactly 2 allocated days per week (currently ${counts.Me}).`,
    };
  }
  if (counts.Bedding !== 1) {
    return {
      isValid: false,
      error: `Shared Bedding must have exactly 1 allocated day per week (currently ${counts.Bedding}).`,
    };
  }

  return { isValid: true };
}

/**
 * Validates the optional guest display name:
 * - Must not be blank
 * - Must not duplicate an existing occupant's display name or identifier
 * - Max length 64 chars
 */
export function validateGuestName(name: string): { isValid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { isValid: false, error: "Guest's display name cannot be blank." };
  }
  const lower = trimmed.toLowerCase();
  const existingNames = [
    'payal',
    'ashok',
    'arman',
    'shared bedding',
    'mother',
    'father',
    'me',
    'bedding',
    'guest',
  ];
  if (existingNames.includes(lower)) {
    return {
      isValid: false,
      error: `Guest name cannot duplicate existing occupant "${trimmed}".`,
    };
  }
  if (trimmed.length > 64) {
    return { isValid: false, error: 'Guest name must be 64 characters or fewer.' };
  }
  return { isValid: true };
}

/**
 * Checks for conflicts when rescheduling a load to a target date.
 */
export function detectRescheduleConflict(
  loadToReschedule: LaundryLoad,
  targetDate: string,
  existingLoads: LaundryLoad[],
  allocation: WeeklyAllocation
): RescheduleConflict {
  const targetDayOfWeek = getCurrentKolkataDayOfWeek(targetDate) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const normallyAssigned = allocation[targetDayOfWeek];

  // Other active loads on the target date (excluding the current load being rescheduled)
  const activeLoadsOnTargetDate = existingLoads.filter(
    (load) =>
      load.id !== loadToReschedule.id &&
      load.scheduledDate === targetDate &&
      load.status !== 'skipped'
  );

  const isDifferentPersonDay = normallyAssigned !== loadToReschedule.originalOwner;
  const hasExistingLoads = activeLoadsOnTargetDate.length > 0;

  if (isDifferentPersonDay || hasExistingLoads) {
    let message = '';
    const assignedDisplayName = getOccupantDisplayName(normallyAssigned);
    if (isDifferentPersonDay && hasExistingLoads) {
      message = `${targetDate} is ${assignedDisplayName}'s allocated day and already has ${activeLoadsOnTargetDate.length} active load(s). Household confirmation required.`;
    } else if (isDifferentPersonDay) {
      message = `${targetDate} is normally allocated to ${assignedDisplayName}. Rescheduling here requires household confirmation.`;
    } else {
      message = `${targetDate} already has ${activeLoadsOnTargetDate.length} load(s) scheduled. Rescheduling will add an extra load to this day.`;
    }

    return {
      hasConflict: true,
      conflictingLoads: activeLoadsOnTargetDate,
      assignedPersonForDate: normallyAssigned,
      message,
    };
  }

  return {
    hasConflict: false,
    conflictingLoads: [],
    assignedPersonForDate: normallyAssigned,
  };
}

export interface LaundryStats {
  planned: number;
  inProgress: number; // washing + drying
  delayed: number;
  completed: number;
  skipped: number;
  totalActive: number;
}

/**
 * Aggregates statistics for a set of laundry loads
 */
export function calculateLaundryStats(loads: LaundryLoad[]): LaundryStats {
  let planned = 0;
  let inProgress = 0;
  let delayed = 0;
  let completed = 0;
  let skipped = 0;

  for (const load of loads) {
    switch (load.status) {
      case 'planned':
        planned++;
        break;
      case 'washing':
      case 'drying':
        inProgress++;
        break;
      case 'delayed':
        delayed++;
        break;
      case 'completed':
        completed++;
        break;
      case 'skipped':
        skipped++;
        break;
    }
  }

  return {
    planned,
    inProgress,
    delayed,
    completed,
    skipped,
    totalActive: planned + inProgress + delayed,
  };
}

/**
 * Fairness prioritization:
 * Postponed loads retain original priority!
 * Compares two loads by their original scheduled date first, then by priority.
 */
export function compareLoadsPriority(a: LaundryLoad, b: LaundryLoad): number {
  // If one is delayed and still pending, it retains its original priority!
  const aDate = parseKolkataDate(a.originalDate).getTime();
  const bDate = parseKolkataDate(b.originalDate).getTime();

  if (aDate !== bDate) {
    return aDate - bDate;
  }
  return parseKolkataDate(a.scheduledDate).getTime() - parseKolkataDate(b.scheduledDate).getTime();
}

/**
 * Finds the next upcoming laundry session
 */
export function getNextUpcomingLoad(loads: LaundryLoad[], todayKolkata: string): LaundryLoad | null {
  // Filter loads that are not completed or skipped
  const pendingLoads = loads.filter(
    (load) => load.status === 'planned' || load.status === 'delayed' || load.status === 'washing' || load.status === 'drying'
  );

  if (pendingLoads.length === 0) return null;

  // First priority: any active or postponed load scheduled today or earlier
  const urgentOrToday = pendingLoads
    .filter((l) => l.scheduledDate <= todayKolkata)
    .sort(compareLoadsPriority);

  if (urgentOrToday.length > 0) {
    return urgentOrToday[0];
  }

  // Next: upcoming in the future, sorted by scheduled date then priority
  const future = pendingLoads
    .filter((l) => l.scheduledDate > todayKolkata)
    .sort((a, b) => parseKolkataDate(a.scheduledDate).getTime() - parseKolkataDate(b.scheduledDate).getTime());

  return future[0] || null;
}

/**
 * Determines whether a load is a manually added one-off schedule that can be deleted
 * (such as guest loads, extra wash loads, or manual one-offs).
 * The recurring base weekly allocation slots (load_YYYY-MM-DD_Occupant) are protected,
 * ensuring the recurring 2-2-2-1 household allocation is never accidentally deleted.
 */
export function isDeletableSchedule(load: LaundryLoad, weeklyAllocation: WeeklyAllocation): boolean {
  // 1. Guest loads are one-off manual schedules
  if (load.assignedTo === 'Guest' || load.originalOwner === 'Guest') {
    return true;
  }
  // 2. Extra loads created with timestamp in ID or marked as extra wash
  if (load.id.includes('_Guest_') || load.id.split('_').length >= 4) {
    return true;
  }
  if (load.notes === 'Extra wash load') {
    return true;
  }
  // 3. Demo guest loads
  if (load.id.includes('demo_') && load.id.includes('Guest')) {
    return true;
  }
  // 4. Any load where assigned occupant differs from the day's standard recurring allocation
  const dayIndex = getCurrentKolkataDayOfWeek(load.scheduledDate) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  if (weeklyAllocation[dayIndex] !== load.assignedTo) {
    return true;
  }
  return false;
}

```

---

## src/utils/scheduleRules.test.ts

<a id="srcutilsschedulerulestestts"></a>

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WEEKLY_ALLOCATION,
  validateWeeklyAllocation,
  detectRescheduleConflict,
  calculateLaundryStats,
  compareLoadsPriority,
  getNextUpcomingLoad,
  validateGuestName,
  isDeletableSchedule,
} from './scheduleRules';
import { WeeklyAllocation, LaundryLoad } from '../types/laundry';

test('validateWeeklyAllocation accepts default 2 Mother, 2 Father, 2 Me, 1 Bedding', () => {
  const result = validateWeeklyAllocation(DEFAULT_WEEKLY_ALLOCATION);
  assert.equal(result.isValid, true);
  assert.equal(result.error, undefined);
});

test('validateWeeklyAllocation rejects invalid distribution', () => {
  // 3 Mother, 1 Father, 2 Me, 1 Bedding
  const invalidAllocation: WeeklyAllocation = {
    1: 'Mother',
    2: 'Mother',
    3: 'Me',
    4: 'Mother',
    5: 'Father',
    6: 'Me',
    0: 'Bedding',
  };
  const result = validateWeeklyAllocation(invalidAllocation);
  assert.equal(result.isValid, false);
  assert.match(result.error || '', /Payal must have exactly 2 allocated days/);
});

test('validateWeeklyAllocation rejects missing bedding day', () => {
  const noBedding: WeeklyAllocation = {
    1: 'Mother',
    2: 'Father',
    3: 'Me',
    4: 'Mother',
    5: 'Father',
    6: 'Me',
    0: 'Father',
  };
  const result = validateWeeklyAllocation(noBedding);
  assert.equal(result.isValid, false);
  assert.ok(result.error && (result.error.includes('Ashok') || result.error.includes('Shared Bedding')));
});

test('detectRescheduleConflict flags conflict when moving onto another member day', () => {
  const motherLoad: LaundryLoad = {
    id: 'load_2026-10-19',
    scheduledDate: '2026-10-19', // Monday (Mother)
    originalDate: '2026-10-19',
    assignedTo: 'Mother',
    originalOwner: 'Mother',
    status: 'planned',
    createdAt: '2026-10-19T00:00:00Z',
    updatedAt: '2026-10-19T00:00:00Z',
  };

  // Move to Tuesday (2026-10-20), which is normally allocated to Father (Ashok)
  const conflict = detectRescheduleConflict(
    motherLoad,
    '2026-10-20',
    [],
    DEFAULT_WEEKLY_ALLOCATION
  );

  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.assignedPersonForDate, 'Father');
  assert.match(conflict.message || '', /allocated to Ashok/);
});

test('detectRescheduleConflict flags conflict when existing load is already present', () => {
  const meLoad: LaundryLoad = {
    id: 'load_2026-10-21',
    scheduledDate: '2026-10-21', // Wednesday
    originalDate: '2026-10-21',
    assignedTo: 'Me',
    originalOwner: 'Me',
    status: 'planned',
    createdAt: '2026-10-21T00:00:00Z',
    updatedAt: '2026-10-21T00:00:00Z',
  };

  const existingFatherLoad: LaundryLoad = {
    id: 'load_2026-10-23',
    scheduledDate: '2026-10-23', // Friday
    originalDate: '2026-10-23',
    assignedTo: 'Father',
    originalOwner: 'Father',
    status: 'planned',
    createdAt: '2026-10-23T00:00:00Z',
    updatedAt: '2026-10-23T00:00:00Z',
  };

  const conflict = detectRescheduleConflict(
    meLoad,
    '2026-10-23',
    [existingFatherLoad],
    DEFAULT_WEEKLY_ALLOCATION
  );

  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.conflictingLoads.length, 1);
});

test('calculateLaundryStats accurately tallies statuses', () => {
  const sampleLoads: LaundryLoad[] = [
    {
      id: '1',
      scheduledDate: '2026-10-20',
      originalDate: '2026-10-20',
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      scheduledDate: '2026-10-21',
      originalDate: '2026-10-21',
      assignedTo: 'Father',
      originalOwner: 'Father',
      status: 'washing',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '3',
      scheduledDate: '2026-10-22',
      originalDate: '2026-10-20',
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'delayed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '4',
      scheduledDate: '2026-10-18',
      originalDate: '2026-10-18',
      assignedTo: 'Bedding',
      originalOwner: 'Bedding',
      status: 'completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '5',
      scheduledDate: '2026-10-17',
      originalDate: '2026-10-17',
      assignedTo: 'Me',
      originalOwner: 'Me',
      status: 'skipped',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const stats = calculateLaundryStats(sampleLoads);
  assert.equal(stats.planned, 1);
  assert.equal(stats.inProgress, 1);
  assert.equal(stats.delayed, 1);
  assert.equal(stats.completed, 1);
  assert.equal(stats.skipped, 1);
  assert.equal(stats.totalActive, 3);
});

test('fairness rule: compareLoadsPriority respects original date priority for postponed loads', () => {
  const postponedOldLoad: LaundryLoad = {
    id: 'old',
    scheduledDate: '2026-10-24', // postponed to Saturday
    originalDate: '2026-10-20',  // original Tuesday
    assignedTo: 'Father',
    originalOwner: 'Father',
    status: 'delayed',
    createdAt: '',
    updatedAt: '',
  };

  const newerPlannedLoad: LaundryLoad = {
    id: 'newer',
    scheduledDate: '2026-10-22',
    originalDate: '2026-10-22',
    assignedTo: 'Me',
    originalOwner: 'Me',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };

  // Even though postponedOldLoad has scheduledDate on Oct 24, its originalDate is Oct 20 (earlier than Oct 22)
  const priority = compareLoadsPriority(postponedOldLoad, newerPlannedLoad);
  assert.ok(priority < 0, 'Postponed load should hold higher priority due to earlier original date');
});

test('getNextUpcomingLoad identifies urgent today load or next future load', () => {
  const loads: LaundryLoad[] = [
    {
      id: 'past',
      scheduledDate: '2026-10-10',
      originalDate: '2026-10-10',
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'today',
      scheduledDate: '2026-10-22',
      originalDate: '2026-10-22',
      assignedTo: 'Me',
      originalOwner: 'Me',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'tomorrow',
      scheduledDate: '2026-10-23',
      originalDate: '2026-10-23',
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const next = getNextUpcomingLoad(loads, '2026-10-22');
  assert.equal(next?.id, 'today');
});

test('validateGuestName rejects blank names and duplicates', () => {
  assert.equal(validateGuestName('').isValid, false);
  assert.equal(validateGuestName('   ').isValid, false);
  assert.equal(validateGuestName('Payal').isValid, false);
  assert.equal(validateGuestName('ashok').isValid, false);
  assert.equal(validateGuestName('Arman').isValid, false);
  assert.equal(validateGuestName('Shared Bedding').isValid, false);
  assert.equal(validateGuestName('Rohan').isValid, true);
});

test('detectRescheduleConflict flags conflict when scheduling guest laundry on allocated family day', () => {
  const guestLoad: LaundryLoad = {
    id: 'load_guest_test',
    scheduledDate: '2026-10-19', // Monday (allocated to Mother/Payal)
    originalDate: '2026-10-19',
    assignedTo: 'Guest',
    originalOwner: 'Guest',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };

  const conflict = detectRescheduleConflict(
    guestLoad,
    '2026-10-19',
    [],
    DEFAULT_WEEKLY_ALLOCATION
  );

  assert.equal(conflict.hasConflict, true);
  assert.match(conflict.message || '', /normally allocated to Payal/);
});

test('isDeletableSchedule correctly identifies manually added one-off schedules vs recurring base slots', () => {
  // 1. Regular recurring base load (Monday for Mother/Payal) -> Cannot be deleted
  const baseLoad: LaundryLoad = {
    id: 'load_2026-10-19_Mother',
    scheduledDate: '2026-10-19',
    originalDate: '2026-10-19',
    assignedTo: 'Mother',
    originalOwner: 'Mother',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isDeletableSchedule(baseLoad, DEFAULT_WEEKLY_ALLOCATION), false);

  // 2. Guest load -> Deletable
  const guestLoad: LaundryLoad = {
    id: 'load_2026-10-19_Guest_1792744957280',
    scheduledDate: '2026-10-19',
    originalDate: '2026-10-19',
    assignedTo: 'Guest',
    originalOwner: 'Guest',
    status: 'planned',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isDeletableSchedule(guestLoad, DEFAULT_WEEKLY_ALLOCATION), true);

  // 3. Extra wash load created with timestamp suffix -> Deletable
  const extraLoad: LaundryLoad = {
    id: 'load_2026-10-19_Mother_1792744957280',
    scheduledDate: '2026-10-19',
    originalDate: '2026-10-19',
    assignedTo: 'Mother',
    originalOwner: 'Mother',
    status: 'planned',
    notes: 'Extra wash load',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(isDeletableSchedule(extraLoad, DEFAULT_WEEKLY_ALLOCATION), true);
});

```

---

## src/utils/notifications.ts

<a id="srcutilsnotificationsts"></a>

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DeviceNotificationSettings, LaundryLoad, InAppAlert, getOccupantDisplayName } from '../types/laundry';
import { getTodayKolkata, getCurrentKolkataTime, formatKolkataDisplay } from './kolkataDate';

const STORAGE_SETTINGS_KEY = 'family_laundry_device_notifications_v1';
const STORAGE_NOTIFIED_KEY = 'family_laundry_notified_loads_v1';

export const DEFAULT_NOTIFICATION_SETTINGS: DeviceNotificationSettings = {
  enabled: false,
  occupant: 'Me', // Defaults to Arman
  reminderTime: '08:00',
  notifyBedding: true,
};

// Module-level diagnostic state
let lastNotificationError: string | null = null;
let cachedRegistration: ServiceWorkerRegistration | null = null;

export function getLastNotificationError(): string | null {
  return lastNotificationError;
}

export function clearLastNotificationError(): void {
  lastNotificationError = null;
}

/**
 * Loads device-specific notification preferences from localStorage
 */
export function getDeviceNotificationSettings(): DeviceNotificationSettings {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      occupant: parsed.occupant || 'Me',
      reminderTime: parsed.reminderTime || '08:00',
      notifyBedding: parsed.notifyBedding ?? true,
    };
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

/**
 * Saves device-specific notification preferences to localStorage
 */
export function saveDeviceNotificationSettings(settings: DeviceNotificationSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Failed to save notification settings:', err);
  }
}

/**
 * Checks if browser Notification API is available in current window
 */
export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/**
 * Checks if Service Worker API is available
 */
export function isServiceWorkerSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}

/**
 * Gets the current browser Notification permission
 */
export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

/**
 * Registers the service worker to support mobile notifications in Chrome and Brave
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isServiceWorkerSupported()) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    cachedRegistration = registration;
    return registration;
  } catch (err) {
    const errorMsg = (err as Error)?.message || 'Failed to register service worker';
    console.warn('Service worker registration failed:', err);
    lastNotificationError = `Service Worker registration error: ${errorMsg}`;
    return null;
  }
}

export interface NotificationDiagnosticStatus {
  permission: NotificationPermission | 'unsupported';
  swSupported: boolean;
  swStatus: 'ready' | 'registering' | 'unregistered' | 'unsupported' | 'failed';
  lastError: string | null;
}

/**
 * Returns comprehensive diagnostic status for notifications on this device
 */
export async function getNotificationDiagnosticStatus(): Promise<NotificationDiagnosticStatus> {
  const perm = getNotificationPermission();
  const swSupported = isServiceWorkerSupported();

  let swStatus: NotificationDiagnosticStatus['swStatus'] = 'unregistered';
  if (!swSupported) {
    swStatus = 'unsupported';
  } else if (lastNotificationError?.startsWith('Service Worker registration error')) {
    swStatus = 'failed';
  } else {
    try {
      const reg = cachedRegistration || (await navigator.serviceWorker.getRegistration());
      if (reg) {
        if (reg.active) {
          swStatus = 'ready';
        } else if (reg.installing || reg.waiting) {
          swStatus = 'registering';
        } else {
          swStatus = 'ready';
        }
      } else {
        swStatus = 'unregistered';
      }
    } catch {
      swStatus = 'failed';
    }
  }

  return {
    permission: perm,
    swSupported,
    swStatus,
    lastError: lastNotificationError,
  };
}

/**
 * Requests browser permission for notifications and ensures service worker is registered
 */
export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isBrowserNotificationSupported()) {
    lastNotificationError = 'Notification API not supported on this device/browser.';
    return 'unsupported';
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted' && isServiceWorkerSupported()) {
      await registerServiceWorker();
    }
    return permission;
  } catch (err) {
    const errorMsg = (err as Error)?.message || 'Error requesting notification permission';
    console.warn('Error requesting notification permission:', err);
    lastNotificationError = errorMsg;
    return Notification.permission;
  }
}

export interface NotificationDispatchResult {
  success: boolean;
  error?: string;
  method?: 'service_worker' | 'standard_api';
}

/**
 * Triggers a native notification using ServiceWorkerRegistration.showNotification()
 * which is required on Android Chrome/Brave, falling back to new Notification()
 * only when ServiceWorker is unavailable.
 */
export async function sendBrowserNotification(
  title: string,
  options?: NotificationOptions
): Promise<NotificationDispatchResult> {
  if (!isBrowserNotificationSupported()) {
    const error = 'Browser notification API is not supported on this device.';
    lastNotificationError = error;
    return { success: false, error };
  }

  if (Notification.permission !== 'granted') {
    const error = `Notification permission is not granted (current status: "${Notification.permission}").`;
    lastNotificationError = error;
    return { success: false, error };
  }

  const notificationOptions: NotificationOptions = {
    icon: '/icon.svg',
    badge: '/icon.svg',
    ...options,
  };

  // 1. First preference: ServiceWorkerRegistration.showNotification()
  // This is the only API that works on mobile Chrome and Brave (Android),
  // which reject `new Notification()` with "Illegal constructor".
  if (isServiceWorkerSupported()) {
    try {
      let reg = cachedRegistration;
      if (!reg) {
        // Attempt fast getRegistration or ready
        reg = (await navigator.serviceWorker.getRegistration()) || null;
      }
      if (!reg) {
        reg = await registerServiceWorker();
      }

      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, notificationOptions);
        lastNotificationError = null;
        return { success: true, method: 'service_worker' };
      }
    } catch (err) {
      const errMessage = (err as Error)?.message || String(err);
      console.warn('Service worker showNotification failed:', err);
      lastNotificationError = `Service Worker notification error: ${errMessage}`;
      // Continue to try fallback below
    }
  }

  // 2. Fallback: new Notification() for legacy/desktop browsers
  try {
    new Notification(title, notificationOptions);
    lastNotificationError = null;
    return { success: true, method: 'standard_api' };
  } catch (err) {
    const errMessage = (err as Error)?.message || String(err);
    console.warn('Fallback new Notification() failed:', err);
    lastNotificationError = errMessage;
    return { success: false, error: errMessage };
  }
}

// In-memory fallback for environments where window.localStorage is not accessible
const inMemoryNotifiedLog: Record<string, string> = {};

/**
 * Retrieves the log of already notified load IDs for this device
 */
function getNotifiedLog(): Record<string, string> {
  if (typeof window === 'undefined') return inMemoryNotifiedLog;
  try {
    const raw = localStorage.getItem(STORAGE_NOTIFIED_KEY);
    return raw ? JSON.parse(raw) : inMemoryNotifiedLog;
  } catch {
    return inMemoryNotifiedLog;
  }
}

/**
 * Checks if this load on this day has already been notified on this device
 */
export function hasBeenNotifiedToday(loadId: string, todayKolkata: string): boolean {
  const log = getNotifiedLog();
  const key = `${todayKolkata}_${loadId}`;
  return Boolean(log[key]);
}

/**
 * Records that a load reminder was dispatched on this date
 */
export function markNotifiedToday(loadId: string, todayKolkata: string): void {
  const key = `${todayKolkata}_${loadId}`;
  const nowIso = new Date().toISOString();
  inMemoryNotifiedLog[key] = nowIso;

  if (typeof window === 'undefined') return;
  try {
    const log = getNotifiedLog();
    log[key] = nowIso;

    // Clean up entries older than 14 days to keep storage lean
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 14);
    const cutoffStr = cutoffDate.toISOString().slice(0, 10);

    const pruned: Record<string, string> = {};
    for (const [k, v] of Object.entries(log)) {
      if (k >= cutoffStr) {
        pruned[k] = v;
      }
    }

    localStorage.setItem(STORAGE_NOTIFIED_KEY, JSON.stringify(pruned));
  } catch (err) {
    console.warn('Failed to update notified loads log:', err);
  }
}

export interface CheckRemindersResult {
  inAppAlerts: InAppAlert[];
  sentBrowserNotificationsCount: number;
}

/**
 * Evaluates active loads scheduled for today and dispatches reminders when due.
 * Checks timing, occupant assignment, bedding day, and duplicate prevention.
 */
export async function checkDueReminders(
  loads: LaundryLoad[],
  settings: DeviceNotificationSettings,
  guestDisplayName?: string
): Promise<CheckRemindersResult> {
  const result: CheckRemindersResult = {
    inAppAlerts: [],
    sentBrowserNotificationsCount: 0,
  };

  if (!settings.enabled) return result;

  const todayKolkata = getTodayKolkata();
  const currentTimeKolkata = getCurrentKolkataTime();

  // If current Kolkata time is before configured reminderTime, don't trigger yet
  if (currentTimeKolkata < settings.reminderTime) {
    return result;
  }

  // Active loads for today
  const todaysLoads = loads.filter((l) => l.scheduledDate === todayKolkata);

  for (const load of todaysLoads) {
    // Only remind for incomplete / active loads
    if (load.status === 'completed' || load.status === 'skipped') {
      continue;
    }

    const isUsersTurn = load.assignedTo === settings.occupant || load.originalOwner === settings.occupant;
    const isBeddingTurn = load.assignedTo === 'Bedding' && settings.notifyBedding;

    if (!isUsersTurn && !isBeddingTurn) {
      continue;
    }

    // Duplicate check
    if (hasBeenNotifiedToday(load.id, todayKolkata)) {
      continue;
    }

    // Determine notification copy
    const occupantName = getOccupantDisplayName(load.assignedTo, guestDisplayName);
    let title = '';
    let message = '';
    let alertType: 'reminder' | 'bedding' = 'reminder';

    if (isUsersTurn) {
      title = `🧺 Laundry Due Today: ${occupantName}`;
      message = `Your laundry is scheduled for today (${formatKolkataDisplay(todayKolkata, 'short')}). Current status: ${load.status}.`;
      alertType = 'reminder';
    } else if (isBeddingTurn) {
      title = `🛏️ Shared Bedding Day`;
      message = `Household bedsheets and pillowcases are scheduled for washing today.`;
      alertType = 'bedding';
    }

    // Attempt browser notification using registered service worker
    const dispatchResult = await sendBrowserNotification(title, {
      body: message,
      tag: `laundry-${load.id}-${todayKolkata}`,
    });

    if (dispatchResult.success) {
      result.sentBrowserNotificationsCount++;
    }

    // Always create an in-app alert fallback so the user sees it even if browser notifications are blocked/denied
    result.inAppAlerts.push({
      id: `alert_${load.id}_${Date.now()}`,
      title,
      message,
      type: alertType,
      timestamp: new Date().toISOString(),
    });

    // Mark as notified so it never triggers again for this load on this phone today
    markNotifiedToday(load.id, todayKolkata);
  }

  return result;
}

```

---

## src/utils/notifications.test.ts

<a id="srcutilsnotificationstestts"></a>

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  hasBeenNotifiedToday,
  checkDueReminders,
  markNotifiedToday,
} from './notifications';
import { LaundryLoad, DeviceNotificationSettings } from '../types/laundry';
import { getTodayKolkata } from './kolkataDate';

test('DEFAULT_NOTIFICATION_SETTINGS has disabled state and default occupant', () => {
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.enabled, false);
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.occupant, 'Me');
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.reminderTime, '08:00');
  assert.equal(DEFAULT_NOTIFICATION_SETTINGS.notifyBedding, true);
});

test('checkDueReminders returns empty when notifications are disabled', async () => {
  const loads: LaundryLoad[] = [
    {
      id: 'load_today_Me',
      scheduledDate: getTodayKolkata(),
      originalDate: getTodayKolkata(),
      assignedTo: 'Me',
      originalOwner: 'Me',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const result = await checkDueReminders(loads, {
    enabled: false,
    occupant: 'Me',
    reminderTime: '00:00',
    notifyBedding: true,
  });

  assert.equal(result.inAppAlerts.length, 0);
  assert.equal(result.sentBrowserNotificationsCount, 0);
});

test('checkDueReminders generates in-app alert fallback for active user load when enabled and time is met', async () => {
  const today = getTodayKolkata();
  const testLoadId = `load_test_${Date.now()}`;
  const loads: LaundryLoad[] = [
    {
      id: testLoadId,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'Mother',
      originalOwner: 'Mother',
      status: 'planned',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const settings: DeviceNotificationSettings = {
    enabled: true,
    occupant: 'Mother',
    reminderTime: '00:00', // Ensures time check passes regardless of time of day
    notifyBedding: true,
  };

  const result = await checkDueReminders(loads, settings, 'Guest');

  assert.equal(result.inAppAlerts.length, 1);
  assert.match(result.inAppAlerts[0].title, /Laundry Due Today: Payal/);
  assert.equal(result.inAppAlerts[0].type, 'reminder');

  // Verify that duplicate detection marks it so calling again returns 0 alerts
  const resultSecondPass = await checkDueReminders(loads, settings, 'Guest');
  assert.equal(resultSecondPass.inAppAlerts.length, 0);
});

test('checkDueReminders does not remind for completed or skipped loads', async () => {
  const today = getTodayKolkata();
  const loads: LaundryLoad[] = [
    {
      id: `completed_${Date.now()}`,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'Father',
      originalOwner: 'Father',
      status: 'completed',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: `skipped_${Date.now()}`,
      scheduledDate: today,
      originalDate: today,
      assignedTo: 'Father',
      originalOwner: 'Father',
      status: 'skipped',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const settings: DeviceNotificationSettings = {
    enabled: true,
    occupant: 'Father',
    reminderTime: '00:00',
    notifyBedding: false,
  };

  const result = await checkDueReminders(loads, settings);
  assert.equal(result.inAppAlerts.length, 0);
});

test('hasBeenNotifiedToday and markNotifiedToday prevent multiple reminders on same date', () => {
  const testId = `load_unique_${Date.now()}`;
  const today = getTodayKolkata();

  // In Node.js environment without window.localStorage, defaults gracefully to false
  assert.equal(hasBeenNotifiedToday(testId, today), false);
  markNotifiedToday(testId, today);
  // Does not throw in non-browser env
});

```

---

## src/components/Header.tsx

<a id="srccomponentsheadertsx"></a>

```tsx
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

```

---

## src/components/AuthScreen.tsx

<a id="srccomponentsauthscreentsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  User,
} from 'firebase/auth';
import { auth } from '../firebase';
import { Shirt, Lock, Mail, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

interface AuthScreenProps {
  currentUser: User | null;
  onRefreshAuth: () => Promise<void>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ currentUser, onRefreshAuth }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('doyourhome@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // If user is logged in but email is not verified
  if (currentUser && !currentUser.emailVerified) {
    const handleResendVerification = async () => {
      try {
        setIsLoading(true);
        setError(null);
        await sendEmailVerification(currentUser);
        setInfoMessage('A verification link has been sent to ' + currentUser.email + '. Please check your inbox and spam folder.');
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to send verification email.');
      } finally {
        setIsLoading(false);
      }
    };

    const handleCheckVerification = async () => {
      try {
        setIsRefreshing(true);
        setError(null);
        await onRefreshAuth();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to reload authentication state.');
      } finally {
        setIsRefreshing(false);
      }
    };

    const handleSignOut = async () => {
      await auth.signOut();
    };

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-8">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 text-center">
          <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-2xl mx-auto flex items-center justify-center mb-4">
            <Mail className="w-7 h-7" />
          </div>

          <h2 className="text-xl font-bold text-slate-900 mb-2">Verify Household Email</h2>
          <p className="text-sm text-slate-600 mb-4 leading-relaxed">
            For security and privacy, your shared household email (<strong>{currentUser.email}</strong>) must be verified before accessing family laundry records.
          </p>

          {infoMessage && (
            <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl flex items-start gap-2 text-left border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-rose-50 text-rose-800 text-xs rounded-xl flex items-start gap-2 text-left border border-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <button
              onClick={handleCheckVerification}
              disabled={isRefreshing}
              className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white font-medium rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Checking verification...' : "I've Verified My Email — Continue"}
            </button>

            <button
              onClick={handleResendVerification}
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              Resend Verification Link
            </button>

            <button
              onClick={handleSignOut}
              className="w-full py-2 text-xs text-slate-500 hover:text-slate-800 transition-colors"
            >
              Sign out / Use another email
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Login or Register flow
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      if (isRegistering) {
        const userCred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(userCred.user);
        setInfoMessage('Registration successful! A verification email has been sent to ' + email.trim());
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password') || msg.includes('auth/user-not-found')) {
        setError('Incorrect email or password. Please verify your credentials or register if this is your first time.');
      } else if (msg.includes('auth/email-already-in-use')) {
        setError('This email is already registered. Please switch to Log In below.');
      } else if (msg.includes('auth/weak-password')) {
        setError('Password should be at least 6 characters long.');
      } else if (msg.includes('auth/invalid-email')) {
        setError('Please enter a valid email address.');
      } else {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError('Please enter your household email above to reset password.');
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMessage('Password reset link has been sent to ' + email.trim());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send password reset email.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-sky-100 text-sky-700 rounded-2xl mx-auto flex items-center justify-center mb-3">
            <Shirt className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Family Laundry</h1>
          <p className="text-xs text-slate-500 mt-1">
            Single shared login for Payal, Ashok & Arman (3-Person Household)
          </p>
        </div>

        {infoMessage && (
          <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl flex items-start gap-2 border border-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
            <span>{infoMessage}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-rose-50 text-rose-800 text-xs rounded-xl flex items-start gap-2 border border-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Shared Household Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="household@example.com"
                className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Configured for approved household: <span className="font-medium text-slate-700">doyourhome@gmail.com</span>
            </p>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Household Password
              </label>
              {!isRegistering && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[11px] text-sky-600 hover:text-sky-700 hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : isRegistering ? (
              'Create Shared Account'
            ) : (
              'Log In to Household'
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center space-y-2">
          <p className="text-xs text-slate-600">
            {isRegistering ? 'Already created the household account?' : 'First time setting up the household?'}
            <button
              type="button"
              onClick={() => {
                setIsRegistering(!isRegistering);
                setError(null);
                setInfoMessage(null);
              }}
              className="ml-1 text-sky-600 font-semibold hover:underline cursor-pointer"
            >
              {isRegistering ? 'Log In' : 'Register Account'}
            </button>
          </p>

          <div>
            <a
              href="?demo=1"
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-600 transition-colors"
            >
              <span>Explore Dashboard Preview (Demo Mode)</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

```

---

## src/components/WeekCalendar.tsx

<a id="srccomponentsweekcalendartsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LaundryLoad, Occupant, WeeklyAllocation, LoadStatus, getOccupantDisplayName } from '../types/laundry';
import { LoadCard } from './LoadCard';
import {
  formatKolkataDisplay,
  getTodayKolkata,
  getCurrentKolkataDayOfWeek,
  addDays,
} from '../utils/kolkataDate';
import { isDeletableSchedule } from '../utils/scheduleRules';
import { ChevronLeft, ChevronRight, Calendar, Plus } from 'lucide-react';

interface WeekCalendarProps {
  currentWeekDays: string[]; // 7 dates: Monday to Sunday
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onJumpToToday: () => void;
  isCurrentWeek: boolean;
  loads: LaundryLoad[];
  weeklyAllocation: WeeklyAllocation;
  selectedFilter: Occupant | 'All';
  guestDisplayName?: string;
  onUpdateStatus: (load: LaundryLoad, status: LoadStatus) => Promise<void>;
  onOpenRainDelayModal: (load: LaundryLoad) => void;
  onOpenNotesModal: (load: LaundryLoad) => void;
  onAddExtraLoadForDay: (dateStr: string, assignedTo: Occupant) => Promise<void>;
  onDeleteLoad?: (load: LaundryLoad) => void;
}

export const WeekCalendar: React.FC<WeekCalendarProps> = ({
  currentWeekDays,
  onPrevWeek,
  onNextWeek,
  onJumpToToday,
  isCurrentWeek,
  loads,
  weeklyAllocation,
  selectedFilter,
  guestDisplayName,
  onUpdateStatus,
  onOpenRainDelayModal,
  onOpenNotesModal,
  onAddExtraLoadForDay,
  onDeleteLoad,
}) => {
  const todayStr = getTodayKolkata();

  const weekStartStr = currentWeekDays[0];
  const weekEndStr = currentWeekDays[6];
  const weekRangeLabel = `${formatKolkataDisplay(weekStartStr, 'short')} — ${formatKolkataDisplay(
    weekEndStr,
    'short'
  )}`;

  return (
    <section aria-labelledby="weekly-schedule-heading" className="space-y-3">
      {/* Week Navigator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onPrevWeek}
            aria-label="Previous week"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={onNextWeek}
            aria-label="Next week"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="text-xs font-bold text-slate-800 ml-1">
            {weekRangeLabel}
          </div>
        </div>

        {!isCurrentWeek && (
          <button
            onClick={onJumpToToday}
            className="text-xs font-semibold px-2.5 py-1 bg-sky-50 text-sky-700 hover:bg-sky-100 rounded-lg border border-sky-200 transition-colors cursor-pointer"
          >
            Jump to Today
          </button>
        )}
      </div>

      {/* 7 Days List */}
      <div className="space-y-3">
        {currentWeekDays.map((dateStr) => {
          const isToday = dateStr === todayStr;
          const dayOfWeekIndex = getCurrentKolkataDayOfWeek(dateStr) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
          const allocatedOccupant = weeklyAllocation[dayOfWeekIndex];
          const dayName = formatKolkataDisplay(dateStr, 'dayOnly');
          const dayFormatted = formatKolkataDisplay(dateStr, 'dateOnly');

          // Find all loads scheduled for this date
          const dateLoads = loads.filter((l) => l.scheduledDate === dateStr);

          // Apply occupant filter if selected
          const filteredLoads = dateLoads.filter((l) => {
            if (selectedFilter === 'All') return true;
            return l.assignedTo === selectedFilter || l.originalOwner === selectedFilter;
          });

          // Check if allocated occupant matches filter when no loads exist yet
          const matchesFilterAllocated =
            selectedFilter === 'All' || allocatedOccupant === selectedFilter;

          if (!matchesFilterAllocated && filteredLoads.length === 0) {
            return null; // hide days not matching the person filter
          }

          return (
            <div
              key={dateStr}
              className={`rounded-2xl transition-all border ${
                isToday
                  ? 'bg-sky-50/50 border-sky-400 ring-2 ring-sky-200/70 p-3.5 shadow-xs'
                  : 'bg-white border-slate-200/90 p-3'
              }`}
            >
              {/* Day Header Row */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold ${isToday ? 'text-sky-900' : 'text-slate-800'}`}>
                    {dayName}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    {dayFormatted}
                  </span>
                  {isToday && (
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-sky-600 text-white px-2 py-0.5 rounded-full shadow-2xs">
                      Today
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Regular:</span>
                  <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                    {getOccupantDisplayName(allocatedOccupant, guestDisplayName)}
                  </span>

                  <button
                    onClick={() => onAddExtraLoadForDay(dateStr, allocatedOccupant)}
                    aria-label={`Add extra load on ${dayName}`}
                    title="Add extra load on this day"
                    className="p-1 text-slate-400 hover:text-sky-600 hover:bg-slate-100 rounded-md transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Day Loads */}
              {filteredLoads.length > 0 ? (
                <div className="space-y-2">
                  {filteredLoads.map((load) => (
                    <LoadCard
                      key={load.id}
                      load={load}
                      guestDisplayName={guestDisplayName}
                      isDeletable={isDeletableSchedule(load, weeklyAllocation)}
                      onUpdateStatus={onUpdateStatus}
                      onOpenRainDelayModal={onOpenRainDelayModal}
                      onOpenNotesModal={onOpenNotesModal}
                      onDeleteLoad={onDeleteLoad}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-2.5 px-3 bg-slate-50/70 rounded-xl text-center border border-dashed border-slate-200">
                  <p className="text-xs text-slate-400">
                    {allocatedOccupant === 'Bedding'
                      ? 'Shared Bedding scheduled • No active loads yet'
                      : `Allocated to ${getOccupantDisplayName(allocatedOccupant, guestDisplayName)} • Ready for wash`}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

```

---

## src/components/LoadCard.tsx

<a id="srccomponentsloadcardtsx"></a>

```tsx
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
            <div className="absolute right-0 top-7 w-36 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-30 text-xs">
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
            </div>
          )}
        </div>
      </div>

      {load.notes && (
        <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
          "{load.notes}"
        </p>
      )}

      {/* Action buttons */}
      <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-slate-100 flex-wrap">
        {load.status !== 'completed' && load.status !== 'skipped' && (
          <button
            onClick={handleNextStatus}
            className="py-1 px-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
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
        )}

        <button
          onClick={() => onOpenRainDelayModal(load)}
          className="py-1 px-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
        >
          <CloudRain className="w-3 h-3 text-amber-600" /> Rain Delay
        </button>

        <button
          onClick={() => onOpenNotesModal(load)}
          className="py-1 px-2 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
        >
          <MessageSquare className="w-3 h-3 text-slate-400" />
          {load.notes ? 'Edit Note' : 'Add Note'}
        </button>

        {isDeletable && onDeleteLoad && (
          <button
            type="button"
            onClick={() => onDeleteLoad(load)}
            aria-label={`Delete schedule for ${getOccupantDisplayName(load.assignedTo, guestDisplayName)}`}
            title="Delete this schedule"
            className="ml-auto p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

```

---

## src/components/SummaryStats.tsx

<a id="srccomponentssummarystatstsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LaundryLoad, getOccupantDisplayName } from '../types/laundry';
import { LaundryStats } from '../utils/scheduleRules';
import { getRelativeKolkataLabel, formatKolkataDisplay } from '../utils/kolkataDate';
import { CalendarClock, AlertCircle, CheckCircle2, Clock, PlayCircle } from 'lucide-react';

interface SummaryStatsProps {
  stats: LaundryStats;
  nextLoad: LaundryLoad | null;
}

export const SummaryStats: React.FC<SummaryStatsProps> = ({ stats, nextLoad }) => {
  return (
    <div className="space-y-3 mb-4">
      {/* Prominent Next Upcoming Session Card */}
      {nextLoad ? (
        <div className="bg-gradient-to-r from-sky-600 to-indigo-600 text-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-sky-100 mb-1">
            <span className="flex items-center gap-1 font-semibold uppercase tracking-wider text-[10px]">
              <CalendarClock className="w-3.5 h-3.5" /> Next Upcoming Load
            </span>
            <span className="bg-white/20 px-2 py-0.5 rounded-full text-[11px] font-medium">
              {getRelativeKolkataLabel(nextLoad.scheduledDate)}
            </span>
          </div>

          <div className="flex items-center justify-between mt-1">
            <div>
              <div className="text-xl font-bold tracking-tight">
                {nextLoad.assignedTo === 'Bedding' ? 'Shared Bedding' : `${getOccupantDisplayName(nextLoad.assignedTo)}'s Clothes`}
              </div>
              <div className="text-xs text-sky-100 mt-0.5">
                {formatKolkataDisplay(nextLoad.scheduledDate, 'full')}
                {nextLoad.scheduledDate !== nextLoad.originalDate && (
                  <span className="ml-1 text-amber-200 font-medium">
                    (Rescheduled from {formatKolkataDisplay(nextLoad.originalDate, 'dateOnly')})
                  </span>
                )}
              </div>
            </div>

            <span className={`text-xs font-semibold px-2.5 py-1 rounded-xl capitalize shadow-xs ${
              nextLoad.status === 'delayed'
                ? 'bg-amber-400 text-amber-950 font-bold'
                : nextLoad.status === 'washing' || nextLoad.status === 'drying'
                ? 'bg-emerald-400 text-emerald-950 font-bold'
                : 'bg-white text-sky-900'
            }`}>
              {nextLoad.status}
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-slate-100 rounded-2xl p-3.5 text-center text-xs text-slate-500 font-medium">
          No pending loads for this period. All up to date!
        </div>
      )}

      {/* Quick Counts Row */}
      <div className="grid grid-cols-4 gap-2">
        <div className="bg-white border border-slate-200/90 rounded-xl p-2 text-center">
          <div className="text-base font-bold text-slate-800">{stats.planned}</div>
          <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-0.5">
            <Clock className="w-2.5 h-2.5 text-sky-600" /> Planned
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-2 text-center">
          <div className="text-base font-bold text-amber-700">{stats.delayed}</div>
          <div className="text-[10px] text-amber-800 font-semibold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-0.5">
            <AlertCircle className="w-2.5 h-2.5 text-amber-600" /> Delayed
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-2 text-center">
          <div className="text-base font-bold text-emerald-700">{stats.inProgress}</div>
          <div className="text-[10px] text-emerald-800 font-semibold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-0.5">
            <PlayCircle className="w-2.5 h-2.5 text-emerald-600" /> Active
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-2 text-center">
          <div className="text-base font-bold text-slate-700">{stats.completed}</div>
          <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-0.5">
            <CheckCircle2 className="w-2.5 h-2.5 text-slate-500" /> Done
          </div>
        </div>
      </div>
    </div>
  );
};

```

---

## src/components/MachineGuideCard.tsx

<a id="srccomponentsmachineguidecardtsx"></a>

```tsx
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

```

---

## src/components/PostponedLoadsSection.tsx

<a id="srccomponentspostponedloadssectiontsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LaundryLoad, LoadStatus, WeeklyAllocation, getOccupantDisplayName } from '../types/laundry';
import { formatKolkataDisplay, getRelativeKolkataLabel } from '../utils/kolkataDate';
import { isDeletableSchedule } from '../utils/scheduleRules';
import { AlertCircle, Calendar, ArrowRight, Play, Check, CloudRain, MessageSquare, Trash2 } from 'lucide-react';

interface PostponedLoadsSectionProps {
  delayedLoads: LaundryLoad[];
  guestDisplayName?: string;
  weeklyAllocation: WeeklyAllocation;
  onOpenRainDelayModal: (load: LaundryLoad) => void;
  onUpdateStatus: (load: LaundryLoad, newStatus: LoadStatus) => Promise<void>;
  onOpenNotesModal: (load: LaundryLoad) => void;
  onDeleteLoad?: (load: LaundryLoad) => void;
}

export const PostponedLoadsSection: React.FC<PostponedLoadsSectionProps> = ({
  delayedLoads,
  guestDisplayName,
  weeklyAllocation,
  onOpenRainDelayModal,
  onUpdateStatus,
  onOpenNotesModal,
  onDeleteLoad,
}) => {
  if (delayedLoads.length === 0) return null;

  return (
    <section aria-labelledby="postponed-loads-heading" className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4 mb-5 shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <h2 id="postponed-loads-heading" className="text-sm font-bold text-amber-950">
              Postponed Loads ({delayedLoads.length}) — Priority Retained
            </h2>
            <p className="text-[11px] text-amber-800">
              Fairness rule: Delayed loads stay visible here until completed or skipped.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 mt-3">
        {delayedLoads.map((load) => (
          <div
            key={load.id}
            className="bg-white rounded-xl p-3 border border-amber-200/80 shadow-xs flex flex-col gap-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {load.assignedTo === 'Bedding' ? 'Shared Bedding' : `${getOccupantDisplayName(load.assignedTo, guestDisplayName)}'s Laundry`}
                  </span>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    Delayed
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span className="line-through text-slate-400">
                    Orig: {formatKolkataDisplay(load.originalDate, 'short')}
                  </span>
                  <ArrowRight className="w-3 h-3 text-amber-600" />
                  <span className="font-semibold text-amber-900">
                    Target: {formatKolkataDisplay(load.scheduledDate, 'short')} ({getRelativeKolkataLabel(load.scheduledDate)})
                  </span>
                </div>
              </div>

              {load.delayReason && (
                <span className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg shrink-0 flex items-center gap-1">
                  <CloudRain className="w-3 h-3 text-sky-600" />
                  {load.delayReason}
                </span>
              )}
            </div>

            {load.notes && (
              <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                "{load.notes}"
              </div>
            )}

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2 pt-1 border-t border-slate-100 mt-1 flex-wrap">
              <button
                onClick={() => onUpdateStatus(load, 'washing')}
                className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Play className="w-3 h-3" /> Start Washing
              </button>

              <button
                onClick={() => onOpenRainDelayModal(load)}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Calendar className="w-3 h-3" /> Reschedule Again
              </button>

              <button
                onClick={() => onOpenNotesModal(load)}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3 h-3" /> Notes
              </button>

              <button
                onClick={() => onUpdateStatus(load, 'skipped')}
                className="py-1 px-2 text-slate-400 hover:text-rose-600 text-xs font-medium transition-colors cursor-pointer"
              >
                Mark Skipped
              </button>

              {isDeletableSchedule(load, weeklyAllocation) && onDeleteLoad && (
                <button
                  type="button"
                  onClick={() => onDeleteLoad(load)}
                  aria-label="Delete schedule"
                  title="Delete this schedule"
                  className="ml-auto p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

```

---

## src/components/AddGuestLoadModal.tsx

<a id="srccomponentsaddguestloadmodaltsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { LaundryLoad, LoadStatus, WeeklyAllocation } from '../types/laundry';
import { addDays, formatKolkataDisplay, getTodayKolkata } from '../utils/kolkataDate';
import { detectRescheduleConflict } from '../utils/scheduleRules';
import { UserPlus, AlertTriangle, Calendar, X, CheckCircle2 } from 'lucide-react';

interface AddGuestLoadModalProps {
  guestDisplayName: string;
  allLoads: LaundryLoad[];
  weeklyAllocation: WeeklyAllocation;
  onClose: () => void;
  onAddGuestLoad: (
    dateStr: string,
    status: LoadStatus,
    note: string,
    confirmedConflict: boolean
  ) => Promise<void>;
}

export const AddGuestLoadModal: React.FC<AddGuestLoadModalProps> = ({
  guestDisplayName,
  allLoads,
  weeklyAllocation,
  onClose,
  onAddGuestLoad,
}) => {
  const todayStr = getTodayKolkata();
  const [date, setDate] = useState<string>(todayStr);
  const [status, setStatus] = useState<LoadStatus>('planned');
  const [note, setNote] = useState('');
  const [confirmedConflict, setConfirmedConflict] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Synthetic load to check conflict on target date
  const conflict = useMemo(() => {
    if (!date) return { hasConflict: false, conflictingLoads: [] };
    const tempLoad: LaundryLoad = {
      id: 'temp_guest',
      scheduledDate: date,
      originalDate: date,
      assignedTo: 'Guest',
      originalOwner: 'Guest',
      status,
      createdAt: '',
      updatedAt: '',
    };
    return detectRescheduleConflict(tempLoad, date, allLoads, weeklyAllocation);
  }, [date, status, allLoads, weeklyAllocation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!date) {
      setError('Please select a date for guest laundry.');
      return;
    }

    if (conflict.hasConflict && !confirmedConflict) {
      setError('Please confirm that the household agrees to schedule guest laundry on this allocated day.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onAddGuestLoad(date, status, note.trim(), confirmedConflict);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to schedule guest laundry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Add Guest Laundry</h2>
              <p className="text-xs text-slate-500">Scheduled for {guestDisplayName}</p>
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Date Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select Laundry Date (Asia/Kolkata)
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setConfirmedConflict(false);
              }}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
            />
            <div className="flex items-center gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => {
                  setDate(todayStr);
                  setConfirmedConflict(false);
                }}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  setDate(addDays(todayStr, 1));
                  setConfirmedConflict(false);
                }}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => {
                  setDate(addDays(todayStr, 2));
                  setConfirmedConflict(false);
                }}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                In 2 Days
              </button>
            </div>
          </div>

          {/* Initial Status Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Initial Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['planned', 'washing', 'completed'] as LoadStatus[]).map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => setStatus(st)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border capitalize transition-colors cursor-pointer ${
                    status === st
                      ? 'bg-purple-50 border-purple-400 text-purple-900 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Optional Note
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="e.g., Guest towels, bedsheets, cold wash..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
            />
          </div>

          {/* Conflict Warning Card */}
          {conflict.hasConflict && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-900 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-amber-950">Schedule Conflict Detected</span>
                  <p className="mt-0.5 leading-snug">{conflict.message}</p>
                </div>
              </div>

              <label className="flex items-start gap-2 pt-1 border-t border-amber-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedConflict}
                  onChange={(e) => setConfirmedConflict(e.target.checked)}
                  className="mt-0.5 rounded text-purple-600 focus:ring-purple-500"
                />
                <span className="text-[11px] font-semibold text-amber-950 leading-tight">
                  Household agrees to schedule guest laundry on {formatKolkataDisplay(date, 'short')}.
                </span>
              </label>
            </div>
          )}

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-3.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (conflict.hasConflict && !confirmedConflict)}
              className="py-2 px-4 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {isSubmitting ? 'Scheduling...' : 'Add Guest Load'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

```

---

## src/components/DeleteScheduleModal.tsx

<a id="srccomponentsdeleteschedulemodaltsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LaundryLoad, getOccupantDisplayName } from '../types/laundry';
import { formatKolkataDisplay } from '../utils/kolkataDate';
import { Trash2, AlertTriangle, X, ShieldAlert } from 'lucide-react';

interface DeleteScheduleModalProps {
  load: LaundryLoad;
  guestDisplayName?: string;
  onClose: () => void;
  onConfirmDelete: (load: LaundryLoad) => Promise<void>;
}

export const DeleteScheduleModal: React.FC<DeleteScheduleModalProps> = ({
  load,
  guestDisplayName,
  onClose,
  onConfirmDelete,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const occupantLabel = getOccupantDisplayName(load.assignedTo, guestDisplayName);
  const isGuest = load.assignedTo === 'Guest' || load.originalOwner === 'Guest';

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      setError(null);
      await onConfirmDelete(load);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete schedule.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Delete Schedule</h2>
              <p className="text-xs text-slate-500">Remove one-off schedule</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close delete modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-4 space-y-3">
          <div className="p-3 bg-rose-50 rounded-xl border border-rose-100 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-900 leading-relaxed">
              <p className="font-bold">Are you sure you want to delete this schedule?</p>
              <p className="mt-1">
                <strong>{occupantLabel}</strong> on{' '}
                <span className="font-semibold">{formatKolkataDisplay(load.scheduledDate, 'short')}</span>
              </p>
              {load.notes && (
                <p className="mt-1 italic text-rose-800">"{load.notes}"</p>
              )}
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <p>
              {isGuest
                ? 'This guest load will be permanently removed from the calendar.'
                : 'This one-off schedule will be removed. The repeating household weekly template will not be changed.'}
            </p>
          </div>

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="py-1.5 px-3.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {isDeleting ? 'Deleting...' : 'Delete Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
};

```

---

## src/components/DeviceNotificationsModal.tsx

<a id="srccomponentsdevicenotificationsmodaltsx"></a>

```tsx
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

```

---

## src/components/EditAllocationModal.tsx

<a id="srccomponentseditallocationmodaltsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { WeeklyAllocation, Occupant, GuestConfig, getOccupantDisplayName } from '../types/laundry';
import { OCCUPANTS, validateWeeklyAllocation, validateGuestName } from '../utils/scheduleRules';
import { Settings, X, CheckCircle2, AlertCircle, UserPlus, Users } from 'lucide-react';

interface EditAllocationModalProps {
  currentAllocation: WeeklyAllocation;
  currentGuestConfig?: GuestConfig;
  onClose: () => void;
  onSaveSettings: (newAllocation: WeeklyAllocation, guestConfig: GuestConfig) => Promise<void>;
}

export const EditAllocationModal: React.FC<EditAllocationModalProps> = ({
  currentAllocation,
  currentGuestConfig,
  onClose,
  onSaveSettings,
}) => {
  const [allocation, setAllocation] = useState<WeeklyAllocation>({ ...currentAllocation });
  const [guestEnabled, setGuestEnabled] = useState(currentGuestConfig?.enabled ?? false);
  const [guestName, setGuestName] = useState(currentGuestConfig?.displayName ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Day metadata starting from Monday (1) to Sunday (0)
  const daysOrder: Array<{ dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6; name: string }> = [
    { dayIndex: 1, name: 'Monday' },
    { dayIndex: 2, name: 'Tuesday' },
    { dayIndex: 3, name: 'Wednesday' },
    { dayIndex: 4, name: 'Thursday' },
    { dayIndex: 5, name: 'Friday' },
    { dayIndex: 6, name: 'Saturday' },
    { dayIndex: 0, name: 'Sunday' },
  ];

  // Count distribution for family (Mother, Father, Me, Bedding)
  const counts: Record<'Mother' | 'Father' | 'Me' | 'Bedding', number> = {
    Mother: 0,
    Father: 0,
    Me: 0,
    Bedding: 0,
  };
  (Object.values(allocation) as Array<'Mother' | 'Father' | 'Me' | 'Bedding'>).forEach((person) => {
    if (counts[person] !== undefined) {
      counts[person]++;
    }
  });

  const allocationValidation = validateWeeklyAllocation(allocation);
  const guestValidation = guestEnabled ? validateGuestName(guestName) : { isValid: true };

  const isFormValid = allocationValidation.isValid && guestValidation.isValid;

  const handleSelectDay = (dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6, occupant: 'Mother' | 'Father' | 'Me' | 'Bedding') => {
    setAllocation((prev) => ({
      ...prev,
      [dayIndex]: occupant,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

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
      await onSaveSettings(allocation, {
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
              <p className="text-xs text-slate-500">Weekly allocation & optional guest profile</p>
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

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          {/* SECTION 1: Master Weekly Allocation */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Users className="w-4 h-4 text-sky-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Recurring Weekly Allocation
              </h3>
            </div>

            {/* Fairness Constraint Badges */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 mb-3">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                Allocation Balance Rule (2 per person, 1 bedding)
              </span>
              <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
                <div
                  className={`p-1.5 rounded-lg border font-semibold ${
                    counts.Mother === 2
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-rose-50 border-rose-300 text-rose-800'
                  }`}
                >
                  Payal: {counts.Mother}/2
                </div>
                <div
                  className={`p-1.5 rounded-lg border font-semibold ${
                    counts.Father === 2
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-rose-50 border-rose-300 text-rose-800'
                  }`}
                >
                  Ashok: {counts.Father}/2
                </div>
                <div
                  className={`p-1.5 rounded-lg border font-semibold ${
                    counts.Me === 2
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-rose-50 border-rose-300 text-rose-800'
                  }`}
                >
                  Arman: {counts.Me}/2
                </div>
                <div
                  className={`p-1.5 rounded-lg border font-semibold ${
                    counts.Bedding === 1
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-rose-50 border-rose-300 text-rose-800'
                  }`}
                >
                  Shared Bedding: {counts.Bedding}/1
                </div>
              </div>
            </div>

            {/* Day Selector Rows */}
            <div className="space-y-2">
              {daysOrder.map(({ dayIndex, name }) => (
                <div
                  key={dayIndex}
                  className="flex items-center justify-between p-2 rounded-xl border border-slate-100 bg-slate-50/60"
                >
                  <span className="text-xs font-semibold text-slate-800 w-24">{name}</span>
                  <div className="flex items-center gap-1">
                    {OCCUPANTS.map((occupant) => {
                      const isSelected = allocation[dayIndex] === occupant;
                      return (
                        <button
                          type="button"
                          key={occupant}
                          onClick={() => handleSelectDay(dayIndex, occupant)}
                          className={`py-1 px-2 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-sky-600 text-white shadow-2xs'
                              : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {getOccupantDisplayName(occupant)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {!allocationValidation.isValid && (
              <div className="p-2.5 mt-2 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <span>{allocationValidation.error}</span>
              </div>
            )}
          </div>

          {/* SECTION 2: Optional Guest Profile */}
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
              Enable guest laundry for visitors. Guest loads are scheduled on-demand and do not take away from the family's 2-2-2-1 recurring schedule.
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
                  placeholder="e.g., Rohan, Maya, Cousin"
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
        </form>
      </div>
    </div>
  );
};

```

---

## src/components/LoadHistoryModal.tsx

<a id="srccomponentsloadhistorymodaltsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LaundryLoad, Occupant, getOccupantDisplayName } from '../types/laundry';
import { formatKolkataDisplay } from '../utils/kolkataDate';
import { History, X, CheckCircle2, AlertCircle, CloudRain, Filter } from 'lucide-react';

interface LoadHistoryModalProps {
  loads: LaundryLoad[];
  guestDisplayName?: string;
  onClose: () => void;
}

export const LoadHistoryModal: React.FC<LoadHistoryModalProps> = ({
  loads,
  guestDisplayName,
  onClose,
}) => {
  const [filterOccupant, setFilterOccupant] = useState<Occupant | 'All'>('All');
  const [filterType, setFilterType] = useState<'all' | 'completed' | 'delayed' | 'skipped'>('all');

  const hasGuestHistory = loads.some((l) => l.assignedTo === 'Guest' || l.originalOwner === 'Guest') || Boolean(guestDisplayName);
  const occupantOptions: (Occupant | 'All')[] = hasGuestHistory
    ? ['All', 'Mother', 'Father', 'Me', 'Bedding', 'Guest']
    : ['All', 'Mother', 'Father', 'Me', 'Bedding'];

  const historyLoads = loads
    .filter((l) => {
      if (filterType === 'completed') return l.status === 'completed';
      if (filterType === 'delayed') return l.status === 'delayed';
      if (filterType === 'skipped') return l.status === 'skipped';
      return l.status === 'completed' || l.status === 'delayed' || l.status === 'skipped';
    })
    .filter((l) => {
      if (filterOccupant === 'All') return true;
      return l.assignedTo === filterOccupant || l.originalOwner === filterOccupant;
    })
    .sort((a, b) => (b.scheduledDate > a.scheduledDate ? 1 : -1));

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Laundry History</h2>
              <p className="text-xs text-slate-500">Completed, delayed, and skipped sessions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close history modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="py-3 border-b border-slate-100 space-y-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-slate-400 font-medium text-[11px] mr-1">Status:</span>
            {(['all', 'completed', 'delayed', 'skipped'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`py-1 px-2.5 rounded-lg capitalize font-medium transition-colors cursor-pointer ${
                  filterType === t
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-slate-400 font-medium text-[11px] mr-1">Person:</span>
            {occupantOptions.map((occ) => (
              <button
                key={occ}
                onClick={() => setFilterOccupant(occ)}
                className={`py-1 px-2.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterOccupant === occ
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {occ === 'All' ? 'All' : getOccupantDisplayName(occ, guestDisplayName)}
              </button>
            ))}
          </div>
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
          {historyLoads.length > 0 ? (
            historyLoads.map((load) => (
              <div
                key={load.id}
                className="p-3 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">
                    {load.assignedTo === 'Bedding' ? 'Shared Bedding' : `${getOccupantDisplayName(load.assignedTo, guestDisplayName)}'s Load`}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      load.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : load.status === 'delayed'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {load.status}
                  </span>
                </div>

                <div className="text-[11px] text-slate-500 flex items-center gap-2 flex-wrap">
                  <span>Scheduled: {formatKolkataDisplay(load.scheduledDate, 'short')}</span>
                  {load.scheduledDate !== load.originalDate && (
                    <span className="text-amber-800 font-medium">
                      (Originally: {formatKolkataDisplay(load.originalDate, 'short')})
                    </span>
                  )}
                </div>

                {load.delayReason && (
                  <div className="text-xs text-amber-900 bg-amber-50/80 p-1.5 rounded-lg border border-amber-200 flex items-center gap-1.5">
                    <CloudRain className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Reason: {load.delayReason}</span>
                  </div>
                )}

                {load.notes && (
                  <p className="text-xs text-slate-600 italic bg-white p-2 rounded-lg border border-slate-100">
                    "{load.notes}"
                  </p>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              No historical records match the selected filter.
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 text-right shrink-0">
          <button
            onClick={onClose}
            className="py-2 px-4 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

```

---

## src/components/NotesModal.tsx

<a id="srccomponentsnotesmodaltsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LaundryLoad, getOccupantDisplayName } from '../types/laundry';
import { MessageSquare, X } from 'lucide-react';

interface NotesModalProps {
  load: LaundryLoad;
  guestDisplayName?: string;
  onClose: () => void;
  onSaveNote: (load: LaundryLoad, note: string) => Promise<void>;
}

export const NotesModal: React.FC<NotesModalProps> = ({ load, guestDisplayName, onClose, onSaveNote }) => {
  const [note, setNote] = useState(load.notes || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      setError(null);
      await onSaveNote(load, note.trim());
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save note.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Laundry Notes</h2>
              <p className="text-xs text-slate-500">
                {load.assignedTo === 'Bedding' ? 'Shared Bedding' : `${getOccupantDisplayName(load.assignedTo, guestDisplayName)}'s Load`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close notes modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Instructions / Garment Notes
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="e.g., Heavy towels, delicate wool cycle, cold water only..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
            <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
              <span>Fabric & temperature reminders</span>
              <span>{note.length}/500</span>
            </div>
          </div>

          {error && (
            <div className="p-2 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="py-1.5 px-4 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

```

---

## src/components/RainDelayModal.tsx

<a id="srccomponentsraindelaymodaltsx"></a>

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { LaundryLoad, DelayReason, WeeklyAllocation, getOccupantDisplayName } from '../types/laundry';
import { addDays, formatKolkataDisplay, parseKolkataDate, getTodayKolkata } from '../utils/kolkataDate';
import { detectRescheduleConflict } from '../utils/scheduleRules';
import { CloudRain, AlertTriangle, Calendar, X, CheckCircle2 } from 'lucide-react';

interface RainDelayModalProps {
  load: LaundryLoad;
  allLoads: LaundryLoad[];
  weeklyAllocation: WeeklyAllocation;
  guestDisplayName?: string;
  onClose: () => void;
  onConfirmDelay: (
    load: LaundryLoad,
    newDate: string,
    reason: string,
    confirmedConflict: boolean
  ) => Promise<void>;
}

export const RainDelayModal: React.FC<RainDelayModalProps> = ({
  load,
  allLoads,
  weeklyAllocation,
  guestDisplayName,
  onClose,
  onConfirmDelay,
}) => {
  const todayStr = getTodayKolkata();
  const defaultNextDate = addDays(load.scheduledDate, 1);

  const [selectedReason, setSelectedReason] = useState<DelayReason>('Rain');
  const [customReason, setCustomReason] = useState('');
  const [newDate, setNewDate] = useState<string>(defaultNextDate);
  const [confirmedConflict, setConfirmedConflict] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Compute conflict dynamically for target date
  const conflict = useMemo(() => {
    if (!newDate) return { hasConflict: false, conflictingLoads: [] };
    return detectRescheduleConflict(load, newDate, allLoads, weeklyAllocation);
  }, [load, newDate, allLoads, weeklyAllocation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!newDate) {
      setError('Please select a proposed new date.');
      return;
    }

    if (newDate <= load.scheduledDate && newDate < todayStr) {
      setError('New date cannot be in the past.');
      return;
    }

    // If there is a conflict (especially moving onto another person's allocated day), require explicit check
    if (conflict.hasConflict && !confirmedConflict) {
      setError('Please confirm that the household agrees to this date change before proceeding.');
      return;
    }

    const finalReason = selectedReason === 'Other' && customReason.trim()
      ? customReason.trim()
      : selectedReason;

    try {
      setIsSubmitting(true);
      await onConfirmDelay(load, newDate, finalReason, confirmedConflict);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reschedule load.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <CloudRain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Postpone / Rain Delay</h2>
              <p className="text-xs text-slate-500">
                {load.assignedTo === 'Bedding' ? 'Shared Bedding' : `${getOccupantDisplayName(load.assignedTo, guestDisplayName)}'s Load`}
              </p>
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Fairness notice */}
          <div className="bg-sky-50 rounded-xl p-3 text-xs text-sky-800 border border-sky-100 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-sky-600 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Fairness Protection:</strong> This load keeps its original turn priority from{' '}
              <span className="font-semibold">{formatKolkataDisplay(load.originalDate, 'short')}</span>.
              It will remain visible until finished.
            </p>
          </div>

          {/* Reason Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Reason for Postponement
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Rain', 'Clothes not dry', 'Machine unavailable', 'Other'] as DelayReason[]).map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setSelectedReason(r)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border text-left transition-colors cursor-pointer ${
                    selectedReason === r
                      ? 'bg-amber-50 border-amber-400 text-amber-900 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {selectedReason === 'Other' && (
              <input
                type="text"
                placeholder="Specify delay reason..."
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                maxLength={200}
                className="w-full mt-2 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            )}
          </div>

          {/* New Target Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Proposed New Date (Asia/Kolkata)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => {
                  setNewDate(e.target.value);
                  setConfirmedConflict(false);
                }}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => setNewDate(addDays(todayStr, 1))}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => setNewDate(addDays(todayStr, 2))}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                In 2 Days
              </button>
              <button
                type="button"
                onClick={() => setNewDate(addDays(todayStr, 3))}
                className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
              >
                In 3 Days
              </button>
            </div>
          </div>

          {/* Conflict Display */}
          {conflict.hasConflict && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-900 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-amber-950">Schedule Conflict Detected</span>
                  <p className="mt-0.5 leading-snug">{conflict.message}</p>
                </div>
              </div>

              <label className="flex items-start gap-2 pt-1 border-t border-amber-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedConflict}
                  onChange={(e) => setConfirmedConflict(e.target.checked)}
                  className="mt-0.5 rounded text-sky-600 focus:ring-sky-500"
                />
                <span className="text-[11px] font-semibold text-amber-950 leading-tight">
                  Household agrees to share/move laundry on {formatKolkataDisplay(newDate, 'short')}.
                </span>
              </label>
            </div>
          )}

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Dialog Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-3.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (conflict.hasConflict && !confirmedConflict)}
              className="py-2 px-4 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {isSubmitting ? 'Saving...' : 'Confirm Delay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

```

---

## src/components/InAppNotificationBanner.tsx

<a id="srccomponentsinappnotificationbannertsx"></a>

```tsx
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

```

---

