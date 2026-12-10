import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase/config';
import {
  clearAllStores,
  DEFAULT_SETTINGS,
  getAllSyncQueue,
  getMetaValue,
  getSettings,
  putConsultation,
  putPatient,
  putRecommendation,
  putUser,
  putVitalSigns,
  saveSettings,
  setMetaValue,
} from '../db/indexedDb';
import { DEMO_USERS, ensureDemoDataSeeded } from '../data/demoSeed';
import {
  loadLocalSnapshot,
  pullFromFirestore,
  pushDoctorReviewToFirestore,
  queueRecordSync,
  runSynchronization,
} from '../services/syncService';
import {
  generateRecordId,
  type AppSettings,
  type ConsultationRecord,
  type ConsultationStatus,
  type DoctorRecommendationRecord,
  type PatientRecord,
  type StaffDirectoryEntry,
  type SyncLogRecord,
  type SyncQueueItem,
  type SyncStatus,
  type UserProfile,
  type UserRole,
  type VitalSignsRecord,
} from '../types/models';

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  description?: string;
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  currentUser: UserProfile | null;
  needsOnboarding: boolean;
  isOnline: boolean;
  navigatorOnline: boolean;
  settings: AppSettings;
  isSyncing: boolean;
  patients: PatientRecord[];
  consultations: ConsultationRecord[];
  vitalSigns: VitalSignsRecord[];
  recommendations: DoctorRecommendationRecord[];
  syncQueue: SyncQueueItem[];
  syncLogs: SyncLogRecord[];
  users: UserProfile[];
  staffDirectory: StaffDirectoryEntry[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  signInWithGoogle: () => Promise<void>;
  signInDemoAccount: (demoUid: string) => Promise<void>;
  completeRegistration: (data: {
    name: string;
    role: 'health_worker' | 'doctor';
    assignedLocation: string;
  }) => Promise<void>;
  registerDemoAccount: (data: {
    name: string;
    email: string;
    role: 'health_worker' | 'doctor';
    assignedLocation: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  registerPatient: (
    input: Omit<
      PatientRecord,
      'patientId' | 'createdBy' | 'createdAt' | 'updatedAt' | 'syncStatus' | 'consentDate' | 'registrationDate'
    >
  ) => Promise<PatientRecord>;
  createConsultationWithVitals: (input: {
    patientId: string;
    doctorId: string;
    mainComplaint: string;
    symptoms: string;
    symptomDuration: string;
    existingConditions: string;
    additionalNotes: string;
    vitals: {
      temperature: number;
      bloodPressure: string;
      heartRate: number;
      oxygenSaturation: number;
      weight: number;
      respiratoryRate: number;
    };
  }) => Promise<{ consultation: ConsultationRecord; vitals: VitalSignsRecord }>;
  submitDoctorReview: (input: {
    consultationId: string;
    status: ConsultationStatus;
    clinicalNotes: string;
    recommendations: string;
    requestedInfo: string;
    followUpRequired: boolean;
    followUpDate: string;
  }) => Promise<void>;
  updateUserProfile: (updates: { name: string; assignedLocation: string }) => Promise<void>;
  adminUpdateUserRole: (uid: string, role: UserRole, isActive: boolean) => Promise<void>;
  triggerSync: (silent?: boolean) => Promise<void>;
  updateAppSettings: (partial: Partial<AppSettings>) => Promise<void>;
  resetDemoSandbox: () => Promise<void>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function isoFromFirestore(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const [navigatorOnline, setNavigatorOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isSyncing, setIsSyncing] = useState(false);

  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);
  const [vitalSigns, setVitalSigns] = useState<VitalSignsRecord[]>([]);
  const [recommendations, setRecommendations] = useState<DoctorRecommendationRecord[]>([]);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLogRecord[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [staffDirectory, setStaffDirectory] = useState<StaffDirectoryEntry[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isSyncingRef = useRef(false);
  const isOnline = navigatorOnline && !settings.simulatedOffline;
  const prevOnlineRef = useRef(isOnline);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const refreshLocalState = useCallback(async () => {
    const snap = await loadLocalSnapshot();
    setPatients(snap.patients);
    setConsultations(snap.consultations);
    setVitalSigns(snap.vitalSigns);
    setRecommendations(snap.recommendations);
    setSyncQueue(snap.syncQueue);
    setSyncLogs(snap.syncLogs);
    setUsers(snap.users);
    if (snap.users.length > 0 && staffDirectory.length === 0) {
      setStaffDirectory(
        snap.users.map((u) => ({
          uid: u.uid,
          name: u.name,
          role: u.role,
          assignedLocation: u.assignedLocation,
          updatedAt: u.updatedAt,
        }))
      );
    }
  }, [staffDirectory.length]);

  const refreshData = useCallback(async () => {
    if (currentUser && !currentUser.isDemo && isOnline) {
      const remoteStaff = await pullFromFirestore(currentUser);
      if (remoteStaff.length > 0) {
        setStaffDirectory(remoteStaff);
      }
    }
    await refreshLocalState();
  }, [currentUser, isOnline, refreshLocalState]);

  const triggerSync = useCallback(
    async (silent = false) => {
      if (!currentUser) return;
      if (!isOnline) {
        if (!silent) {
          addToast({
            type: 'warning',
            title: 'Device is offline',
            description: 'Pending records remain safely stored in IndexedDB until connectivity returns.',
          });
        }
        return;
      }
      if (isSyncingRef.current) return;

      isSyncingRef.current = true;
      setIsSyncing(true);
      try {
        const result = await runSynchronization(currentUser);
        const nextSettings = await getSettings();
        setSettings(nextSettings);

        if (!currentUser.isDemo) {
          const remoteStaff = await pullFromFirestore(currentUser);
          if (remoteStaff.length > 0) {
            setStaffDirectory(remoteStaff);
          }
        }
        await refreshLocalState();

        if (!silent) {
          if (result.failedCount > 0) {
            addToast({
              type: 'error',
              title: `Sync finished with ${result.failedCount} error(s)`,
              description: `${result.syncedCount} record(s) synced. Failed items remain queued.`,
            });
          } else if (result.syncedCount > 0) {
            addToast({
              type: 'success',
              title:
                result.mode === 'demo_local'
                  ? `Demo Sync Complete (${result.syncedCount} local record${result.syncedCount > 1 ? 's' : ''})`
                  : `Synchronized ${result.syncedCount} record${result.syncedCount > 1 ? 's' : ''} to Cloud Firestore`,
              description:
                result.mode === 'demo_local'
                  ? 'Simulated offline-to-online sync in Demo Sandbox.'
                  : 'All pending records uploaded securely.',
            });
          } else {
            addToast({
              type: 'info',
              title: 'Everything is up to date',
              description: 'No pending records waiting for synchronization.',
            });
          }
        }
      } catch (err) {
        if (!silent) {
          addToast({
            type: 'error',
            title: 'Synchronization interrupted',
            description: err instanceof Error ? err.message : 'Unable to complete sync.',
          });
        }
      } finally {
        isSyncingRef.current = false;
        setIsSyncing(false);
      }
    },
    [currentUser, isOnline, addToast, refreshLocalState]
  );

  // Boot: load IndexedDB settings, demo session if active, and listen to browser online/offline
  useEffect(() => {
    let mounted = true;

    async function init() {
      const savedSettings = await getSettings();
      if (mounted) setSettings(savedSettings);

      const activeDemoUid = await getMetaValue<string | null>('activeDemoUid', null);
      if (activeDemoUid) {
        await ensureDemoDataSeeded();
        const snap = await loadLocalSnapshot();
        const found = snap.users.find((u) => u.uid === activeDemoUid) || DEMO_USERS[0];
        if (mounted) {
          setCurrentUser(found);
          setStaffDirectory(
            snap.users.map((u) => ({
              uid: u.uid,
              name: u.name,
              role: u.role,
              assignedLocation: u.assignedLocation,
              updatedAt: u.updatedAt,
            }))
          );
          setPatients(snap.patients);
          setConsultations(snap.consultations);
          setVitalSigns(snap.vitalSigns);
          setRecommendations(snap.recommendations);
          setSyncQueue(snap.syncQueue);
          setSyncLogs(snap.syncLogs);
          setUsers(snap.users);
          setAuthReady(true);
        }
        return;
      }
    }

    void init();

    const onOnline = () => setNavigatorOnline(true);
    const onOffline = () => setNavigatorOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!mounted) return;
      setFirebaseUser(fbUser);

      const activeDemoUid = await getMetaValue<string | null>('activeDemoUid', null);
      if (activeDemoUid && !fbUser) {
        setAuthReady(true);
        return;
      }

      if (!fbUser) {
        setCurrentUser(null);
        setNeedsOnboarding(false);
        setAuthReady(true);
        return;
      }

      // Live Firebase Auth user
      await setMetaValue('activeDemoUid', null);
      const userPath = `users/${fbUser.uid}`;
      try {
        const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
        if (userSnap.exists()) {
          const data = userSnap.data();
          const profile: UserProfile = {
            uid: data.uid,
            name: data.name,
            email: data.email,
            role: data.role,
            assignedLocation: data.assignedLocation,
            isActive: Boolean(data.isActive),
            createdAt: isoFromFirestore(data.createdAt),
            updatedAt: isoFromFirestore(data.updatedAt),
            isDemo: false,
          };
          await putUser(profile);
          setCurrentUser(profile);
          setNeedsOnboarding(false);
          try {
            const remoteStaff = await pullFromFirestore(profile);
            if (remoteStaff.length > 0) setStaffDirectory(remoteStaff);
          } catch (pullErr) {
            console.warn('Initial Firestore pull warning:', pullErr);
          }
          await refreshLocalState();
        } else {
          setCurrentUser(null);
          setNeedsOnboarding(true);
        }
      } catch (err) {
        // Fallback to cached IndexedDB user profile if offline
        const snap = await loadLocalSnapshot();
        const cached = snap.users.find((u) => u.uid === fbUser.uid && !u.isDemo);
        if (cached) {
          setCurrentUser(cached);
          setNeedsOnboarding(false);
          await refreshLocalState();
        } else {
          console.warn('Could not load Firestore user profile:', err);
          setNeedsOnboarding(true);
        }
      } finally {
        if (mounted) setAuthReady(true);
      }
      void userPath;
    });

    return () => {
      mounted = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      unsubscribe();
    };
  }, [refreshLocalState]);

  // Automatic synchronization when connectivity returns or app resumes with pending items
  useEffect(() => {
    const justReconnected = !prevOnlineRef.current && isOnline;
    prevOnlineRef.current = isOnline;

    if (!authReady || !currentUser || !isOnline || !settings.autoSyncOnReconnect) {
      return;
    }
    const hasPending = syncQueue.some((q) => q.status === 'Pending');
    const hasFailed = syncQueue.some((q) => q.status === 'Failed');
    if (hasPending || (justReconnected && hasFailed)) {
      void triggerSync(false);
    }
  }, [
    authReady,
    currentUser,
    isOnline,
    settings.autoSyncOnReconnect,
    syncQueue,
    triggerSync,
  ]);

  // Cross-tab IndexedDB refresh (keeps Demo Mode and offline tabs in sync)
  useEffect(() => {
    const channel =
      typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel('rural_telemed_sync')
        : null;
    const handleRefresh = () => {
      void refreshLocalState();
    };
    channel?.addEventListener('message', handleRefresh);
    window.addEventListener('focus', handleRefresh);
    return () => {
      channel?.removeEventListener('message', handleRefresh);
      channel?.close();
      window.removeEventListener('focus', handleRefresh);
    };
  }, [refreshLocalState]);

  // Real-time Firestore listeners for consultations, recommendations, vitals, and patients
  useEffect(() => {
    if (!authReady || !currentUser || currentUser.isDemo || !isOnline) return;

    const uid = currentUser.uid;
    const role = currentUser.role;
    const unsubs: Array<() => void> = [];

    const onSnapshotError = (err: unknown, path: string) => {
      if (err instanceof Error && err.message.toLowerCase().includes('offline')) return;
      handleFirestoreError(err, OperationType.LIST, path);
    };

    const syncConsultDocs = async (docs: Array<Record<string, any>>) => {
      const queue = await getAllSyncQueue();
      const pendingConsults = new Set(
        queue.filter((q) => q.recordType === 'consultation').map((q) => q.recordId)
      );
      for (const data of docs) {
        if (pendingConsults.has(data.consultationId)) continue;
        await putConsultation({
          consultationId: data.consultationId,
          patientId: data.patientId,
          patientName: data.patientName,
          patientAge: Number(data.patientAge),
          patientVillage: data.patientVillage,
          healthWorkerId: data.healthWorkerId,
          doctorId: data.doctorId,
          mainComplaint: data.mainComplaint,
          symptoms: data.symptoms,
          symptomDuration: data.symptomDuration,
          existingConditions: data.existingConditions || '',
          additionalNotes: data.additionalNotes || '',
          status: data.status as ConsultationStatus,
          syncStatus: (data.syncStatus as SyncStatus) || 'Synced',
          clientCreatedAt: data.clientCreatedAt || isoFromFirestore(data.createdAt),
          createdAt: isoFromFirestore(data.createdAt),
          updatedAt: isoFromFirestore(data.updatedAt),
        });
      }
      await refreshLocalState();
    };

    if (role === 'admin') {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'consultations'), limit(100)),
          (snap) => void syncConsultDocs(snap.docs.map((d) => d.data())),
          (err) => onSnapshotError(err, 'consultations')
        )
      );
    } else if (role === 'health_worker') {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'consultations'), where('healthWorkerId', '==', uid), limit(100)),
          (snap) => void syncConsultDocs(snap.docs.map((d) => d.data())),
          (err) => onSnapshotError(err, 'consultations')
        )
      );
    } else if (role === 'doctor') {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'consultations'), where('doctorId', '==', uid), limit(100)),
          (snap) => void syncConsultDocs(snap.docs.map((d) => d.data())),
          (err) => onSnapshotError(err, 'consultations')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'consultations'), where('doctorId', '==', 'unassigned'), limit(100)),
          (snap) => void syncConsultDocs(snap.docs.map((d) => d.data())),
          (err) => onSnapshotError(err, 'consultations')
        )
      );
    }

    const recQuery =
      role === 'admin'
        ? query(collection(db, 'doctorRecommendations'), limit(100))
        : role === 'doctor'
          ? query(collection(db, 'doctorRecommendations'), where('doctorId', '==', uid), limit(100))
          : query(
              collection(db, 'doctorRecommendations'),
              where('healthWorkerId', '==', uid),
              limit(100)
            );

    unsubs.push(
      onSnapshot(
        recQuery,
        (snap) => {
          void (async () => {
            const queue = await getAllSyncQueue();
            const pendingRecs = new Set(
              queue.filter((q) => q.recordType === 'recommendation').map((q) => q.recordId)
            );
            for (const d of snap.docs) {
              const data = d.data();
              if (pendingRecs.has(data.recommendationId)) continue;
              await putRecommendation({
                recommendationId: data.recommendationId,
                consultationId: data.consultationId,
                patientId: data.patientId,
                healthWorkerId: data.healthWorkerId,
                doctorId: data.doctorId,
                doctorName: data.doctorName,
                clinicalNotes: data.clinicalNotes,
                recommendations: data.recommendations,
                requestedInfo: data.requestedInfo || '',
                followUpRequired: Boolean(data.followUpRequired),
                followUpDate: data.followUpDate || '',
                createdAt: isoFromFirestore(data.createdAt),
                syncStatus: 'Synced',
              });
            }
            await refreshLocalState();
          })();
        },
        (err) => onSnapshotError(err, 'doctorRecommendations')
      )
    );

    if (role === 'doctor' || role === 'admin') {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'patients'), limit(100)),
          (snap) => {
            void (async () => {
              const queue = await getAllSyncQueue();
              const pendingPatients = new Set(
                queue.filter((q) => q.recordType === 'patient').map((q) => q.recordId)
              );
              for (const d of snap.docs) {
                const data = d.data();
                if (pendingPatients.has(data.patientId)) continue;
                await putPatient({
                  patientId: data.patientId,
                  name: data.name,
                  age: Number(data.age),
                  gender: data.gender,
                  village: data.village,
                  district: data.district,
                  state: data.state,
                  contact: data.contact || '',
                  emergencyContact: data.emergencyContact || '',
                  medicalHistory: data.medicalHistory || '',
                  allergies: data.allergies || '',
                  consentGiven: Boolean(data.consentGiven),
                  consentDate: data.consentDate || '',
                  registrationDate: data.registrationDate || '',
                  createdBy: data.createdBy,
                  createdAt: isoFromFirestore(data.createdAt),
                  updatedAt: isoFromFirestore(data.updatedAt),
                  syncStatus: 'Synced',
                });
              }
              await refreshLocalState();
            })();
          },
          (err) => onSnapshotError(err, 'patients')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'vitalSigns'), limit(150)),
          (snap) => {
            void (async () => {
              const queue = await getAllSyncQueue();
              const pendingVitals = new Set(
                queue.filter((q) => q.recordType === 'vitalSigns').map((q) => q.recordId)
              );
              for (const d of snap.docs) {
                const data = d.data();
                if (pendingVitals.has(data.vitalId)) continue;
                await putVitalSigns({
                  vitalId: data.vitalId,
                  consultationId: data.consultationId,
                  patientId: data.patientId,
                  recordedBy: data.recordedBy,
                  temperature: Number(data.temperature),
                  bloodPressure: data.bloodPressure,
                  heartRate: Number(data.heartRate),
                  oxygenSaturation: Number(data.oxygenSaturation),
                  weight: Number(data.weight),
                  respiratoryRate: Number(data.respiratoryRate),
                  clientRecordedAt: data.clientRecordedAt || isoFromFirestore(data.recordedAt),
                  recordedAt: isoFromFirestore(data.recordedAt),
                  syncStatus: 'Synced',
                });
              }
              await refreshLocalState();
            })();
          },
          (err) => onSnapshotError(err, 'vitalSigns')
        )
      );
    }

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, currentUser?.uid, currentUser?.role, currentUser?.isDemo, isOnline, refreshLocalState]);

  const signInWithGoogle = useCallback(async () => {
    await setMetaValue('activeDemoUid', null);
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInDemoAccount = useCallback(
    async (demoUid: string) => {
      if (auth.currentUser) {
        await firebaseSignOut(auth);
      }
      await ensureDemoDataSeeded();
      await setMetaValue('activeDemoUid', demoUid);
      const snap = await loadLocalSnapshot();
      const target = snap.users.find((u) => u.uid === demoUid) || DEMO_USERS[0];
      setCurrentUser(target);
      setNeedsOnboarding(false);
      setStaffDirectory(
        snap.users.map((u) => ({
          uid: u.uid,
          name: u.name,
          role: u.role,
          assignedLocation: u.assignedLocation,
          updatedAt: u.updatedAt,
        }))
      );
      setPatients(snap.patients);
      setConsultations(snap.consultations);
      setVitalSigns(snap.vitalSigns);
      setRecommendations(snap.recommendations);
      setSyncQueue(snap.syncQueue);
      setSyncLogs(snap.syncLogs);
      setUsers(snap.users);
      addToast({
        type: 'info',
        title: `Signed in to Demo Mode as ${target.name}`,
        description: 'All demonstration records are fictional and stored locally in IndexedDB.',
      });
    },
    [addToast]
  );

  const completeRegistration = useCallback(
    async (data: { name: string; role: 'health_worker' | 'doctor'; assignedLocation: string }) => {
      const fbUser = auth.currentUser;
      if (!fbUser) throw new Error('Please sign in with Google first.');
      const nowIso = new Date().toISOString();
      const profile: UserProfile = {
        uid: fbUser.uid,
        name: data.name.trim(),
        email: fbUser.email || 'user@example.com',
        role: data.role,
        assignedLocation: data.assignedLocation.trim(),
        isActive: true,
        createdAt: nowIso,
        updatedAt: nowIso,
        isDemo: false,
      };

      try {
        await setDoc(doc(db, 'users', fbUser.uid), {
          uid: profile.uid,
          name: profile.name.slice(0, 120),
          email: profile.email.slice(0, 254),
          role: profile.role,
          assignedLocation: profile.assignedLocation.slice(0, 160),
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await setDoc(doc(db, 'staffDirectory', fbUser.uid), {
          uid: profile.uid,
          name: profile.name.slice(0, 120),
          role: profile.role,
          assignedLocation: profile.assignedLocation.slice(0, 160),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
      }

      await putUser(profile);
      setCurrentUser(profile);
      setNeedsOnboarding(false);
      await refreshData();
      addToast({
        type: 'success',
        title: 'Account activated',
        description: `Registered as ${data.role === 'doctor' ? 'Doctor' : 'Health Worker'}.`,
      });
    },
    [addToast, refreshData]
  );

  const registerDemoAccount = useCallback(
    async (data: {
      name: string;
      email: string;
      role: 'health_worker' | 'doctor';
      assignedLocation: string;
    }) => {
      await ensureDemoDataSeeded();
      const uid = generateRecordId(data.role === 'doctor' ? 'demo_doc' : 'demo_hw');
      const nowIso = new Date().toISOString();
      const newUser: UserProfile = {
        uid,
        name: `${data.name.trim()} (Demo)`,
        email: data.email.trim(),
        role: data.role,
        assignedLocation: data.assignedLocation.trim(),
        isActive: true,
        createdAt: nowIso,
        updatedAt: nowIso,
        isDemo: true,
      };
      await putUser(newUser);
      await setMetaValue('activeDemoUid', uid);
      setCurrentUser(newUser);
      setNeedsOnboarding(false);
      await refreshLocalState();
      addToast({
        type: 'success',
        title: 'Demo account created',
        description: 'Signed in locally in Demo Sandbox Mode.',
      });
    },
    [addToast, refreshLocalState]
  );

  const logout = useCallback(async () => {
    await setMetaValue('activeDemoUid', null);
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    setCurrentUser(null);
    setNeedsOnboarding(false);
  }, []);

  const registerPatient: AppContextValue['registerPatient'] = useCallback(
    async (input) => {
      if (!currentUser) throw new Error('Authentication required');
      const nowIso = new Date().toISOString();
      const patientId = generateRecordId('PAT');
      const record: PatientRecord = {
        ...input,
        patientId,
        consentDate: nowIso,
        registrationDate: nowIso.slice(0, 10),
        createdBy: currentUser.uid,
        createdAt: nowIso,
        updatedAt: nowIso,
        syncStatus: 'Pending',
        isDemo: currentUser.isDemo,
      };

      await putPatient(record);
      await queueRecordSync(patientId, 'patient', 'create', currentUser.uid);
      await refreshLocalState();

      if (isOnline && settings.autoSyncOnReconnect) {
        void triggerSync(true);
      }
      return record;
    },
    [currentUser, isOnline, settings.autoSyncOnReconnect, refreshLocalState, triggerSync]
  );

  const createConsultationWithVitals: AppContextValue['createConsultationWithVitals'] = useCallback(
    async (input) => {
      if (!currentUser) throw new Error('Authentication required');
      const patient = patients.find((p) => p.patientId === input.patientId);
      if (!patient) throw new Error('Selected patient record was not found.');

      const nowIso = new Date().toISOString();
      const consultationId = generateRecordId('CON');
      const vitalId = generateRecordId('VIT');

      const consultation: ConsultationRecord = {
        consultationId,
        patientId: patient.patientId,
        patientName: patient.name,
        patientAge: patient.age,
        patientVillage: patient.village,
        healthWorkerId: currentUser.uid,
        doctorId: input.doctorId || 'unassigned',
        mainComplaint: input.mainComplaint.trim(),
        symptoms: input.symptoms.trim(),
        symptomDuration: input.symptomDuration.trim(),
        existingConditions: input.existingConditions.trim(),
        additionalNotes: input.additionalNotes.trim(),
        status: 'Pending',
        syncStatus: 'Pending',
        clientCreatedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
        isDemo: currentUser.isDemo,
      };

      const vitals: VitalSignsRecord = {
        vitalId,
        consultationId,
        patientId: patient.patientId,
        recordedBy: currentUser.uid,
        temperature: input.vitals.temperature,
        bloodPressure: input.vitals.bloodPressure.trim(),
        heartRate: input.vitals.heartRate,
        oxygenSaturation: input.vitals.oxygenSaturation,
        weight: input.vitals.weight,
        respiratoryRate: input.vitals.respiratoryRate,
        clientRecordedAt: nowIso,
        recordedAt: nowIso,
        syncStatus: 'Pending',
        isDemo: currentUser.isDemo,
      };

      await putConsultation(consultation);
      await putVitalSigns(vitals);
      await queueRecordSync(consultationId, 'consultation', 'create', currentUser.uid);
      await queueRecordSync(vitalId, 'vitalSigns', 'create', currentUser.uid);
      await refreshLocalState();

      if (isOnline && settings.autoSyncOnReconnect) {
        void triggerSync(true);
      }

      return { consultation, vitals };
    },
    [currentUser, patients, isOnline, settings.autoSyncOnReconnect, refreshLocalState, triggerSync]
  );

  const submitDoctorReview: AppContextValue['submitDoctorReview'] = useCallback(
    async (input) => {
      if (!currentUser) throw new Error('Authentication required');
      const target = consultations.find((c) => c.consultationId === input.consultationId);
      if (!target) throw new Error('Consultation not found');

      const nowIso = new Date().toISOString();
      // Preserve target.syncStatus unchanged when a doctor reviews a consultation
      const updatedConsultation: ConsultationRecord = {
        ...target,
        doctorId: currentUser.uid,
        status: input.status,
        syncStatus: target.syncStatus,
        updatedAt: nowIso,
      };
      await putConsultation(updatedConsultation);

      const existingRec = recommendations.find((r) => r.consultationId === input.consultationId);
      const recId = existingRec ? existingRec.recommendationId : generateRecordId('REC');
      const recOperation: 'create' | 'update' = existingRec ? 'update' : 'create';
      const recRecord: DoctorRecommendationRecord = {
        recommendationId: recId,
        consultationId: target.consultationId,
        patientId: target.patientId,
        healthWorkerId: target.healthWorkerId,
        doctorId: currentUser.uid,
        doctorName: currentUser.name,
        clinicalNotes: input.clinicalNotes.trim(),
        recommendations: input.recommendations.trim(),
        requestedInfo: input.requestedInfo.trim(),
        followUpRequired: input.followUpRequired,
        followUpDate: input.followUpRequired ? input.followUpDate : '',
        createdAt: existingRec ? existingRec.createdAt : nowIso,
        syncStatus: isOnline ? 'Synced' : 'Pending',
        isDemo: currentUser.isDemo,
      };

      if (isOnline && !currentUser.isDemo) {
        try {
          await pushDoctorReviewToFirestore(
            updatedConsultation,
            recRecord,
            recOperation,
            currentUser.uid
          );
          await putRecommendation({ ...recRecord, syncStatus: 'Synced' });
        } catch (err) {
          const msg = err instanceof Error ? err.message.toLowerCase() : '';
          const isNet =
            msg.includes('offline') ||
            msg.includes('network') ||
            msg.includes('unavailable') ||
            msg.includes('failed to fetch');
          if (!isNet) {
            throw err;
          }
          await putRecommendation({ ...recRecord, syncStatus: 'Pending' });
          await queueRecordSync(target.consultationId, 'consultation', 'update', currentUser.uid);
          await queueRecordSync(recId, 'recommendation', recOperation, currentUser.uid);
        }
      } else {
        await putRecommendation(recRecord);
        if (!isOnline) {
          await queueRecordSync(target.consultationId, 'consultation', 'update', currentUser.uid);
          await queueRecordSync(recId, 'recommendation', recOperation, currentUser.uid);
        }
      }

      await refreshLocalState();
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('rural_telemed_sync');
        bc.postMessage({ type: 'doctor_review_saved', consultationId: target.consultationId });
        bc.close();
      }
    },
    [currentUser, consultations, recommendations, isOnline, refreshLocalState]
  );

  const updateUserProfile = useCallback(
    async (updates: { name: string; assignedLocation: string }) => {
      if (!currentUser) return;
      const updated: UserProfile = {
        ...currentUser,
        name: updates.name.trim(),
        assignedLocation: updates.assignedLocation.trim(),
        updatedAt: new Date().toISOString(),
      };
      if (!currentUser.isDemo && isOnline) {
        try {
          await updateDoc(doc(db, 'users', currentUser.uid), {
            name: updated.name.slice(0, 120),
            assignedLocation: updated.assignedLocation.slice(0, 160),
            updatedAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'staffDirectory', currentUser.uid), {
            name: updated.name.slice(0, 120),
            assignedLocation: updated.assignedLocation.slice(0, 160),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
        }
      }
      await putUser(updated);
      setCurrentUser(updated);
      await refreshLocalState();
      addToast({ type: 'success', title: 'Profile updated' });
    },
    [currentUser, isOnline, refreshLocalState, addToast]
  );

  const adminUpdateUserRole = useCallback(
    async (uid: string, role: UserRole, isActive: boolean) => {
      if (!currentUser || currentUser.role !== 'admin') {
        throw new Error('Only administrators can manage user roles.');
      }
      const target = users.find((u) => u.uid === uid);
      if (!target) throw new Error('User not found');

      const updated: UserProfile = {
        ...target,
        role,
        isActive,
        updatedAt: new Date().toISOString(),
      };
      if (!currentUser.isDemo && isOnline) {
        try {
          await updateDoc(doc(db, 'users', uid), {
            role,
            isActive,
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'staffDirectory', uid), {
            uid: target.uid,
            name: target.name.slice(0, 120),
            role,
            assignedLocation: target.assignedLocation.slice(0, 160),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
        }
      }
      await putUser(updated);
      await refreshLocalState();
      addToast({ type: 'success', title: `Updated ${target.name} to ${role}` });
    },
    [currentUser, users, isOnline, refreshLocalState, addToast]
  );

  const updateAppSettings = useCallback(async (partial: Partial<AppSettings>) => {
    const next = await saveSettings(partial);
    setSettings(next);
  }, []);

  const resetDemoSandbox = useCallback(async () => {
    await clearAllStores();
    await ensureDemoDataSeeded(true);
    await setMetaValue('activeDemoUid', currentUser?.uid || DEMO_USERS[0].uid);
    const saved = await saveSettings(DEFAULT_SETTINGS);
    setSettings(saved);
    await refreshLocalState();
    addToast({
      type: 'info',
      title: 'Demo dataset reset',
      description: 'Restored 10 fictional patients, 5 staff accounts, and sample consultations.',
    });
  }, [currentUser, refreshLocalState, addToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      authReady,
      firebaseUser,
      currentUser,
      needsOnboarding,
      isOnline,
      navigatorOnline,
      settings,
      isSyncing,
      patients,
      consultations,
      vitalSigns,
      recommendations,
      syncQueue,
      syncLogs,
      users,
      staffDirectory,
      toasts,
      dismissToast,
      addToast,
      signInWithGoogle,
      signInDemoAccount,
      completeRegistration,
      registerDemoAccount,
      logout,
      registerPatient,
      createConsultationWithVitals,
      submitDoctorReview,
      updateUserProfile,
      adminUpdateUserRole,
      triggerSync,
      updateAppSettings,
      resetDemoSandbox,
      refreshData,
    }),
    [
      authReady,
      firebaseUser,
      currentUser,
      needsOnboarding,
      isOnline,
      navigatorOnline,
      settings,
      isSyncing,
      patients,
      consultations,
      vitalSigns,
      recommendations,
      syncQueue,
      syncLogs,
      users,
      staffDirectory,
      toasts,
      dismissToast,
      addToast,
      signInWithGoogle,
      signInDemoAccount,
      completeRegistration,
      registerDemoAccount,
      logout,
      registerPatient,
      createConsultationWithVitals,
      submitDoctorReview,
      updateUserProfile,
      adminUpdateUserRole,
      triggerSync,
      updateAppSettings,
      resetDemoSandbox,
      refreshData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
