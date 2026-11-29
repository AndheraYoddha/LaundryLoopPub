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
