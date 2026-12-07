/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { User, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  getFriendlyFirestoreErrorMessage,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  LaundryLoad,
  LoadStatus,
  Occupant,
  HouseholdMember,
  WeeklyAllocation,
  HouseholdConfig,
  GuestConfig,
  DeviceNotificationSettings,
  InAppAlert,
  EMPTY_WEEKLY_ALLOCATION,
} from './types/laundry';
import { getNextUpcomingLoad } from './utils/scheduleRules';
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
  syncScheduledNativeNotifications,
} from './utils/notifications';

import { Header } from './components/Header';
import { SummaryStats } from './components/SummaryStats';
import { PostponedLoadsSection } from './components/PostponedLoadsSection';
import { WeekCalendar } from './components/WeekCalendar';
import { RainDelayModal } from './components/RainDelayModal';
import { EditAllocationModal } from './components/EditAllocationModal';
import { FirstTimeSetupModal } from './components/FirstTimeSetupModal';
import { AddGuestLoadModal } from './components/AddGuestLoadModal';
import { LoadHistoryModal } from './components/LoadHistoryModal';
import { NotesModal } from './components/NotesModal';
import { DeleteScheduleModal } from './components/DeleteScheduleModal';
import { DeviceNotificationsModal } from './components/DeviceNotificationsModal';
import { InAppNotificationBanner } from './components/InAppNotificationBanner';
import { LaundryLoopLogo } from './components/LaundryLoopLogo';
import { Loader2, RefreshCw, KeyRound, Shuffle, AlertCircle, ArrowRight, X } from 'lucide-react';

const HOUSEHOLD_STORAGE_KEY = 'laundryloop_household_id_v1';
const HOUSEHOLD_CODE_REGEX = /^[a-zA-Z0-9-]{10,48}$/;
const WEAK_HOUSEHOLD_CODES = new Set([
  'familyhome',
  'laundryloop',
  'password123',
  'household1',
  'familylaundry',
  'qwertyuiop',
  '1234567890',
  '0987654321',
  'abcdefghij',
]);

function isWeakHouseholdCode(code: string): boolean {
  const normalized = code.toLowerCase().replace(/-/g, '');
  if (!normalized || WEAK_HOUSEHOLD_CODES.has(normalized) || WEAK_HOUSEHOLD_CODES.has(code.toLowerCase())) {
    return true;
  }
  // Reject all identical characters (e.g., "aaaaaaaaaa", "1111-1111-11")
  if (/^(.)\1+$/.test(normalized)) {
    return true;
  }
  // Reject purely sequential ascending or descending sequences
  const ascDigits = '01234567890123456789';
  const descDigits = '98765432109876543210';
  const ascAlpha = 'abcdefghijklmnopqrstuvwxyz';
  const descAlpha = 'zyxwvutsrqponmlkjihgfedcba';
  if (
    ascDigits.includes(normalized) ||
    descDigits.includes(normalized) ||
    ascAlpha.includes(normalized) ||
    descAlpha.includes(normalized)
  ) {
    return true;
  }
  return false;
}

function getSavedHouseholdId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const saved = localStorage.getItem(HOUSEHOLD_STORAGE_KEY)?.trim() || '';
    return HOUSEHOLD_CODE_REGEX.test(saved) ? saved : '';
  } catch {
    return '';
  }
}

function generateRandomHouseholdCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const maxValidByte = Math.floor(256 / chars.length) * chars.length;
  const picked: string[] = [];
  const buf = new Uint8Array(24);

  while (picked.length < 12) {
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && picked.length < 12; i++) {
      if (buf[i] < maxValidByte) {
        picked.push(chars[buf[i] % chars.length]);
      }
    }
  }

  return `home-${picked.slice(0, 4).join('')}-${picked.slice(4, 8).join('')}-${picked.slice(8, 12).join('')}`;
}

function createEmptyConfig(householdId: string): HouseholdConfig {
  return {
    householdId,
    members: [],
    weeklyAllocation: { ...EMPTY_WEEKLY_ALLOCATION },
    setupCompleted: false,
    machineCapacityKg: 9,
    updatedAt: new Date().toISOString(),
  };
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [householdId, setHouseholdId] = useState<string>(() => getSavedHouseholdId());
  const [householdInput, setHouseholdInput] = useState<string>('');
  const [householdError, setHouseholdError] = useState<string | null>(null);

  // Household settings & loads
  const [config, setConfig] = useState<HouseholdConfig>(() =>
    createEmptyConfig(getSavedHouseholdId() || 'unassigned')
  );
  const [loads, setLoads] = useState<LaundryLoad[]>([]);
  const [isConfigLoading, setIsConfigLoading] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const inFlightLoadIdsRef = useRef<Set<string>>(new Set());

  // Active view states (reactive date so midnight rollover updates automatically)
  const [todayStr, setTodayStr] = useState<string>(() => getTodayKolkata());
  const [currentWeekDays, setCurrentWeekDays] = useState<string[]>(() =>
    getMondayToSundayWeek(getTodayKolkata())
  );
  const [selectedFilter, setSelectedFilter] = useState<Occupant | 'All'>('All');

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

  // 1. Keep Kolkata date & current week synchronized across midnight rollovers
  useEffect(() => {
    const syncToday = () => {
      const nextToday = getTodayKolkata();
      setTodayStr((prevToday) => {
        if (prevToday !== nextToday) {
          const prevDefaultMonday = getMondayToSundayWeek(prevToday)[0];
          setCurrentWeekDays((prevWeek) =>
            prevWeek[0] === prevDefaultMonday ? getMondayToSundayWeek(nextToday) : prevWeek
          );
        }
        return nextToday;
      });
    };

    const interval = setInterval(syncToday, 60000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncToday();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncToday);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncToday);
    };
  }, []);

  // 2. Silent Anonymous Auth State Listener
  const ensureAnonymousSession = useCallback(async () => {
    setIsAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInAnonymously(auth);
      setCurrentUser(cred.user);
    } catch (err) {
      console.error('Anonymous sign-in failed:', err);
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Unable to connect anonymous sync session.'
      );
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        setAuthError(null);
        setIsAuthLoading(false);
      } else {
        ensureAnonymousSession();
      }
    });
    return () => unsubscribe();
  }, [ensureAnonymousSession]);

  const handleJoinHousehold = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = householdInput.trim().toLowerCase();
    if (!HOUSEHOLD_CODE_REGEX.test(cleaned)) {
      setHouseholdError('Use 10–48 letters, numbers, or hyphens (e.g., home-4k9x-m2p7-q8r3).');
      return;
    }
    if (isWeakHouseholdCode(cleaned)) {
      setHouseholdError(
        'This household code is too easy to guess. Tap "Generate Random Code" below or choose a stronger unique phrase.'
      );
      return;
    }
    setHouseholdError(null);
    try {
      localStorage.setItem(HOUSEHOLD_STORAGE_KEY, cleaned);
    } catch {
      // Continue in-memory if storage is restricted
    }
    setLoads([]);
    setSelectedFilter('All');
    setIsConfigLoading(true);
    setIsDataLoading(true);
    setConfig(createEmptyConfig(cleaned));
    setHouseholdId(cleaned);
  };

  const handleGenerateCode = () => {
    setHouseholdInput(generateRandomHouseholdCode());
    setHouseholdError(null);
  };

  const handleSwitchHousehold = useCallback(() => {
    try {
      localStorage.removeItem(HOUSEHOLD_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setIsScheduleModalOpen(false);
    setLoads([]);
    setSelectedFilter('All');
    setHouseholdInput(householdId);
    setHouseholdError(null);
    setHouseholdId('');
  }, [householdId]);

  // 3. Firestore Realtime Listeners (Only when anonymous user and householdId are ready)
  useEffect(() => {
    if (!currentUser || !householdId) {
      setIsConfigLoading(false);
      setIsDataLoading(false);
      return;
    }

    setIsConfigLoading(true);
    setIsDataLoading(true);
    setSyncError(null);

    const configDocRef = doc(db, 'households', householdId, 'config', 'master');
    const loadsColRef = collection(db, 'households', householdId, 'loads');

    const unsubConfig = onSnapshot(
      configDocRef,
      async (snapshot) => {
        if (snapshot.exists()) {
          const raw = snapshot.data() as Partial<HouseholdConfig>;
          const members = Array.isArray(raw.members) ? raw.members : [];
          setConfig({
            householdId: raw.householdId || householdId,
            members,
            weeklyAllocation: raw.weeklyAllocation || { ...EMPTY_WEEKLY_ALLOCATION },
            setupCompleted: Boolean(raw.setupCompleted),
            machineCapacityKg: raw.machineCapacityKg || 9,
            guestConfig: raw.guestConfig,
            updatedAt: raw.updatedAt || new Date().toISOString(),
            updatedBy: raw.updatedBy,
          });
          setSyncError(null);
          setIsConfigLoading(false);
        } else {
          const initialConfig: HouseholdConfig = {
            ...createEmptyConfig(householdId),
            updatedBy: currentUser.uid,
          };
          try {
            await setDoc(configDocRef, initialConfig);
            setConfig(initialConfig);
            setSyncError(null);
          } catch (err) {
            setSyncError(
              getFriendlyFirestoreErrorMessage(
                err,
                OperationType.WRITE,
                `households/${householdId}/config/master`
              )
            );
          } finally {
            setIsConfigLoading(false);
          }
        }
      },
      (error) => {
        setIsConfigLoading(false);
        setSyncError(
          getFriendlyFirestoreErrorMessage(
            error,
            OperationType.GET,
            `households/${householdId}/config/master`
          )
        );
      }
    );

    const unsubLoads = onSnapshot(
      loadsColRef,
      (snapshot) => {
        const docs: LaundryLoad[] = [];
        snapshot.forEach((d) => {
          docs.push(d.data() as LaundryLoad);
        });
        setLoads(docs);
        setSyncError(null);
        setIsDataLoading(false);
      },
      (error) => {
        setIsDataLoading(false);
        setSyncError(
          getFriendlyFirestoreErrorMessage(
            error,
            OperationType.GET,
            `households/${householdId}/loads`
          )
        );
      }
    );

    return () => {
      unsubConfig();
      unsubLoads();
    };
  }, [currentUser, householdId]);

  // 4. Safe Auto-Generation of Missing Loads for Assigned Days in the Active Week
  useEffect(() => {
    if (!currentUser || !householdId || isDataLoading || isConfigLoading || !config.setupCompleted) return;

    const populateMissingWeekLoads = async () => {
      for (const dateStr of currentWeekDays) {
        const dayOfWeekIndex = getCurrentKolkataDayOfWeek(dateStr) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
        const assignedPerson = config.weeklyAllocation[dayOfWeekIndex];
        if (!assignedPerson) {
          continue; // Skip unassigned days
        }

        const docId = `load_${dateStr}_${assignedPerson}`;
        const existsLocally = loads.some(
          (l) => l.id === docId || (l.scheduledDate === dateStr && l.assignedTo === assignedPerson)
        );

        if (!existsLocally && !inFlightLoadIdsRef.current.has(docId)) {
          inFlightLoadIdsRef.current.add(docId);
          const loadDocRef = doc(db, 'households', householdId, 'loads', docId);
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
            console.warn('Note on safe load init:', err);
          } finally {
            inFlightLoadIdsRef.current.delete(docId);
          }
        }
      }
    };

    populateMissingWeekLoads();
  }, [
    currentUser,
    householdId,
    isDataLoading,
    isConfigLoading,
    config.setupCompleted,
    currentWeekDays,
    config.weeklyAllocation,
    loads,
  ]);

  // Complete First-Time Setup
  const handleCompleteSetup = useCallback(
    async (members: HouseholdMember[], weeklyAllocation: WeeklyAllocation) => {
      if (!currentUser || !householdId) return;
      const configDocRef = doc(db, 'households', householdId, 'config', 'master');
      const nextConfig: HouseholdConfig = {
        householdId,
        members,
        weeklyAllocation,
        setupCompleted: true,
        machineCapacityKg: 9,
        ...(config.guestConfig ? { guestConfig: config.guestConfig } : {}),
        updatedAt: new Date().toISOString(),
        updatedBy: currentUser.uid,
      };
      try {
        await setDoc(configDocRef, nextConfig, { merge: true });
        setSyncError(null);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `households/${householdId}/config/master`);
      }
    },
    [currentUser, householdId, config.guestConfig]
  );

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
      if (!currentUser || !householdId) return;
      const loadRef = doc(db, 'households', householdId, 'loads', load.id);
      try {
        await updateDoc(loadRef, {
          status,
          updatedAt: new Date().toISOString(),
        });
        setSyncError(null);
      } catch (err) {
        setSyncError(
          getFriendlyFirestoreErrorMessage(
            err,
            OperationType.UPDATE,
            `households/${householdId}/loads/${load.id}`
          )
        );
      }
    },
    [currentUser, householdId]
  );

  // Manual Rain Delay / Postpone
  const handleConfirmDelay = useCallback(
    async (
      load: LaundryLoad,
      newDate: string,
      reason: string,
      confirmedConflict: boolean
    ) => {
      if (!currentUser || !householdId) return;
      const loadRef = doc(db, 'households', householdId, 'loads', load.id);
      try {
        await updateDoc(loadRef, {
          status: 'delayed',
          scheduledDate: newDate,
          delayReason: reason,
          isConflictApproved: confirmedConflict,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `households/${householdId}/loads/${load.id}`);
      }
    },
    [currentUser, householdId]
  );

  // Save Note
  const handleSaveNote = useCallback(
    async (load: LaundryLoad, note: string) => {
      if (!currentUser || !householdId) return;
      const loadRef = doc(db, 'households', householdId, 'loads', load.id);
      try {
        await updateDoc(loadRef, {
          notes: note,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `households/${householdId}/loads/${load.id}`);
      }
    },
    [currentUser, householdId]
  );

  // Save Members, Weekly Allocation & Guest Configuration
  const handleSaveSettings = useCallback(
    async (
      newMembers: HouseholdMember[],
      newAllocation: WeeklyAllocation,
      guestConfig: GuestConfig
    ) => {
      if (!currentUser || !householdId) return;
      const configDocRef = doc(db, 'households', householdId, 'config', 'master');
      try {
        await updateDoc(configDocRef, {
          members: newMembers,
          weeklyAllocation: newAllocation,
          guestConfig,
          setupCompleted: true,
          updatedAt: new Date().toISOString(),
          updatedBy: currentUser.uid,
        });
        if (
          selectedFilter !== 'All' &&
          selectedFilter !== 'Guest' &&
          !newMembers.some((m) => m.id === selectedFilter)
        ) {
          setSelectedFilter('All');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `households/${householdId}/config/master`);
      }
    },
    [currentUser, householdId, selectedFilter]
  );

  // Add guest load
  const handleAddGuestLoad = useCallback(
    async (
      dateStr: string,
      status: LoadStatus,
      note: string,
      confirmedConflict: boolean
    ) => {
      if (!currentUser || !householdId) return;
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

      const loadRef = doc(db, 'households', householdId, 'loads', docId);
      try {
        await setDoc(loadRef, guestLoad);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `households/${householdId}/loads/${docId}`);
        throw err;
      }
    },
    [currentUser, householdId]
  );

  // Add extra load for a day
  const handleAddExtraLoad = useCallback(
    async (dateStr: string, assignedTo: Occupant) => {
      if (!currentUser || !householdId || !assignedTo) return;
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

      const loadRef = doc(db, 'households', householdId, 'loads', docId);
      try {
        await setDoc(loadRef, extraLoad);
        setSyncError(null);
      } catch (err) {
        setSyncError(
          getFriendlyFirestoreErrorMessage(
            err,
            OperationType.WRITE,
            `households/${householdId}/loads/${docId}`
          )
        );
      }
    },
    [currentUser, householdId]
  );

  // Derived state: today's assigned occupant
  const todayDayOfWeekIndex = getCurrentKolkataDayOfWeek(todayStr) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const todayAssigned = config.weeklyAllocation[todayDayOfWeekIndex];

  // Derived state: upcoming load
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
      if (!currentUser || !householdId) return;
      const loadRef = doc(db, 'households', householdId, 'loads', load.id);
      try {
        await deleteDoc(loadRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `households/${householdId}/loads/${load.id}`);
        throw err;
      }
    },
    [currentUser, householdId]
  );

  // Device Notifications handling
  const handleSaveNotificationSettings = useCallback((newSettings: DeviceNotificationSettings) => {
    setDeviceNotificationSettings(newSettings);
    saveDeviceNotificationSettings(newSettings);
  }, []);

  const handleDismissAlert = useCallback((id: string) => {
    setInAppAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  // Register service worker on mount to support mobile web notifications
  useEffect(() => {
    registerServiceWorker();
  }, []);

  // Periodic & visibility check for due laundry reminders on this phone
  const runReminderCheck = useCallback(async () => {
    if (!deviceNotificationSettings.enabled || !config.setupCompleted) return;
    const result = await checkDueReminders(
      loads,
      deviceNotificationSettings,
      config.members,
      config.guestConfig?.displayName
    );
    if (result.inAppAlerts.length > 0) {
      setInAppAlerts((prev) => {
        const existingTitles = new Set(prev.map((a) => a.title));
        const fresh = result.inAppAlerts.filter((a) => !existingTitles.has(a.title));
        return [...prev, ...fresh];
      });
    }
  }, [loads, deviceNotificationSettings, config.setupCompleted, config.members, config.guestConfig?.displayName]);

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

  // Keep OS-level native Android scheduled notifications synced
  useEffect(() => {
    if (!currentUser || !householdId || !config.setupCompleted) return;
    syncScheduledNativeNotifications(
      loads,
      config.weeklyAllocation,
      config.members,
      deviceNotificationSettings,
      config.guestConfig?.displayName
    );
  }, [
    currentUser,
    householdId,
    config.setupCompleted,
    loads,
    config.weeklyAllocation,
    config.members,
    config.guestConfig?.displayName,
    deviceNotificationSettings,
  ]);

  // If no Household Code is saved yet, show Join or Create Household screen
  if (!householdId) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-8">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="text-center mb-6">
            <LaundryLoopLogo className="w-14 h-14 mx-auto mb-3 shadow-sm rounded-2xl" />
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">LaundryLoop</h1>
            <p className="text-xs text-slate-500 mt-1">
              Join or Create Household • Real-time sync with no login required
            </p>
          </div>

          {householdError && (
            <div className="mb-4 p-3 bg-rose-50 text-rose-800 text-xs rounded-xl flex items-start gap-2 border border-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{householdError}</span>
            </div>
          )}

          <form onSubmit={handleJoinHousehold} className="space-y-4">
            <div>
              <label htmlFor="household-code-input" className="block text-xs font-semibold text-slate-700 mb-1">
                Household Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  id="household-code-input"
                  type="text"
                  required
                  minLength={10}
                  maxLength={48}
                  value={householdInput}
                  onChange={(e) => {
                    setHouseholdInput(e.target.value);
                    setHouseholdError(null);
                  }}
                  placeholder="e.g., home-4k9x-m2p7-q8r3"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                10–48 letters, numbers, or hyphens. Every phone using the same code shares this laundry schedule.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateCode}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-sky-600" />
              Generate Random Code
            </button>

            <button
              type="submit"
              className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <span>Join Household</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-4 text-[11px] text-slate-400">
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
        </div>
      </div>
    );
  }

  // If Anonymous Auth or Initial Config is still loading
  if (isAuthLoading || (currentUser && isConfigLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-sky-600 animate-spin mb-3" />
        <p className="text-xs font-semibold text-slate-600">Connecting to household scheduler...</p>
      </div>
    );
  }

  // If Anonymous Auth failed to start
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-sm space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Connection Error</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {authError || 'Could not start an anonymous Firebase sync session. Check your internet connection and try again.'}
          </p>
          <button
            type="button"
            onClick={ensureAnonymousSession}
            className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  // If First-Time Setup is not yet completed for this household
  if (!config.setupCompleted) {
    return (
      <FirstTimeSetupModal
        householdId={householdId}
        initialMembers={config.members}
        initialAllocation={config.weeklyAllocation}
        onCompleteSetup={handleCompleteSetup}
        onSwitchHousehold={handleSwitchHousehold}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-sans">
      <Header
        selectedFilter={selectedFilter}
        onFilterChange={setSelectedFilter}
        todayAssigned={todayAssigned}
        members={config.members}
        guestConfig={config.guestConfig}
        hasGuestLoads={hasGuestLoads}
        notificationsEnabled={deviceNotificationSettings.enabled}
        onOpenScheduleModal={() => setIsScheduleModalOpen(true)}
        onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
        onOpenGuestModal={() => setIsGuestModalOpen(true)}
        onOpenNotificationsModal={() => setIsNotificationsModalOpen(true)}
      />

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-4 space-y-4">
        {/* Cloud Sync Error Banner */}
        {syncError && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl p-3 flex items-start justify-between gap-2 text-xs shadow-2xs"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{syncError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              aria-label="Dismiss sync error"
              className="p-0.5 text-rose-500 hover:text-rose-800 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Device In-App Reminder Banner Fallback */}
        <InAppNotificationBanner alerts={inAppAlerts} onDismissAlert={handleDismissAlert} />

        {/* Next Upcoming Load */}
        <SummaryStats
          nextLoad={nextLoad}
          members={config.members}
          guestDisplayName={guestDisplayName}
        />

        {/* Fairness Protection: Postponed Loads Section */}
        <PostponedLoadsSection
          delayedLoads={delayedLoadsNeedingAttention}
          members={config.members}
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
          members={config.members}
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
          members={config.members}
          weeklyAllocation={config.weeklyAllocation}
          guestDisplayName={guestDisplayName}
          onClose={() => setRescheduleLoad(null)}
          onConfirmDelay={handleConfirmDelay}
        />
      )}

      {notesLoad && (
        <NotesModal
          load={notesLoad}
          members={config.members}
          guestDisplayName={guestDisplayName}
          onClose={() => setNotesLoad(null)}
          onSaveNote={handleSaveNote}
        />
      )}

      {isScheduleModalOpen && (
        <EditAllocationModal
          householdId={householdId}
          currentMembers={config.members}
          currentAllocation={config.weeklyAllocation}
          currentGuestConfig={config.guestConfig}
          onClose={() => setIsScheduleModalOpen(false)}
          onSaveSettings={handleSaveSettings}
          onSwitchHousehold={handleSwitchHousehold}
        />
      )}

      {isHistoryModalOpen && (
        <LoadHistoryModal
          loads={loads}
          members={config.members}
          guestDisplayName={guestDisplayName}
          onClose={() => setIsHistoryModalOpen(false)}
        />
      )}

      {isGuestModalOpen && (
        <AddGuestLoadModal
          guestDisplayName={guestDisplayName}
          allLoads={loads}
          members={config.members}
          weeklyAllocation={config.weeklyAllocation}
          onClose={() => setIsGuestModalOpen(false)}
          onAddGuestLoad={handleAddGuestLoad}
        />
      )}

      {deleteTargetLoad && (
        <DeleteScheduleModal
          load={deleteTargetLoad}
          members={config.members}
          guestDisplayName={guestDisplayName}
          onClose={() => setDeleteTargetLoad(null)}
          onConfirmDelete={handleConfirmDeleteLoad}
        />
      )}

      {isNotificationsModalOpen && (
        <DeviceNotificationsModal
          currentSettings={deviceNotificationSettings}
          members={config.members}
          guestEnabled={config.guestConfig?.enabled}
          guestDisplayName={guestDisplayName}
          onClose={() => setIsNotificationsModalOpen(false)}
          onSaveSettings={handleSaveNotificationSettings}
        />
      )}
    </div>
  );
}
