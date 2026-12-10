import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import {
  enqueueSyncItem,
  getAllConsultations,
  getAllPatients,
  getAllRecommendations,
  getAllSyncLogs,
  getAllSyncQueue,
  getAllUsers,
  getAllVitalSigns,
  putConsultation,
  putPatient,
  putRecommendation,
  putSyncLog,
  putUser,
  putVitalSigns,
  removeSyncQueueItem,
  saveSettings,
} from '../db/indexedDb';
import {
  generateRecordId,
  type ConsultationRecord,
  type ConsultationStatus,
  type DoctorRecommendationRecord,
  type PatientRecord,
  type RecordType,
  type StaffDirectoryEntry,
  type SyncLogRecord,
  type SyncQueueItem,
  type SyncStatus,
  type UserProfile,
  type VitalSignsRecord,
} from '../types/models';

const RECORD_ORDER: Record<RecordType, number> = {
  patient: 1,
  consultation: 2,
  vitalSigns: 3,
  recommendation: 4,
};

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('unavailable') ||
    msg.includes('failed to fetch') ||
    msg.includes('client is offline')
  );
}

export async function queueRecordSync(
  recordId: string,
  recordType: RecordType,
  operation: 'create' | 'update',
  userId: string
): Promise<void> {
  const existingQueue = await getAllSyncQueue();
  const pendingCreate = existingQueue.find(
    (q) => q.recordId === recordId && q.recordType === recordType && q.operation === 'create'
  );
  const effectiveOp = pendingCreate ? 'create' : operation;
  const queueId = `${recordType}_${recordId}`;
  const item: SyncQueueItem = {
    queueId,
    recordId,
    recordType,
    operation: effectiveOp,
    userId,
    status: 'Pending',
    attempts: 0,
    createdAt: pendingCreate?.createdAt || new Date().toISOString(),
  };
  await enqueueSyncItem(item);
}

export async function pushDoctorReviewToFirestore(
  consultation: ConsultationRecord,
  recommendation: DoctorRecommendationRecord,
  recOperation: 'create' | 'update',
  doctorUid: string
): Promise<void> {
  const consultRef = doc(db, 'consultations', consultation.consultationId);
  const consultPath = `consultations/${consultation.consultationId}`;
  try {
    await updateDoc(consultRef, {
      status: consultation.status,
      doctorId: doctorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isNetworkError(err)) throw err;
    handleFirestoreError(err, OperationType.UPDATE, consultPath);
  }

  await syncSingleRecommendation(recommendation, recOperation, doctorUid);
}

async function syncSinglePatient(
  patient: PatientRecord,
  operation: 'create' | 'update',
  userId: string
): Promise<void> {
  const docRef = doc(db, 'patients', patient.patientId);
  const path = `patients/${patient.patientId}`;

  if (operation === 'create') {
    let existsSnap;
    try {
      existsSnap = await getDoc(docRef);
    } catch (err) {
      if (isNetworkError(err)) throw err;
      handleFirestoreError(err, OperationType.GET, path);
    }
    if (existsSnap.exists()) {
      return; // Idempotent: already synced
    }
    try {
      await setDoc(docRef, {
        patientId: patient.patientId,
        name: patient.name.slice(0, 120),
        age: Number(patient.age),
        gender: patient.gender,
        village: patient.village.slice(0, 100),
        district: patient.district.slice(0, 100),
        state: patient.state.slice(0, 100),
        contact: patient.contact.slice(0, 20),
        emergencyContact: patient.emergencyContact.slice(0, 20),
        medicalHistory: patient.medicalHistory.slice(0, 1000),
        allergies: patient.allergies.slice(0, 1000),
        consentGiven: Boolean(patient.consentGiven),
        consentDate: patient.consentDate.slice(0, 64),
        registrationDate: patient.registrationDate.slice(0, 64),
        createdBy: userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (isNetworkError(err)) throw err;
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(docRef, {
        name: patient.name.slice(0, 120),
        age: Number(patient.age),
        gender: patient.gender,
        village: patient.village.slice(0, 100),
        district: patient.district.slice(0, 100),
        state: patient.state.slice(0, 100),
        contact: patient.contact.slice(0, 20),
        emergencyContact: patient.emergencyContact.slice(0, 20),
        medicalHistory: patient.medicalHistory.slice(0, 1000),
        allergies: patient.allergies.slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (isNetworkError(err)) throw err;
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }
}

async function syncSingleConsultation(
  consultation: ConsultationRecord,
  operation: 'create' | 'update',
  user: UserProfile
): Promise<void> {
  const docRef = doc(db, 'consultations', consultation.consultationId);
  const path = `consultations/${consultation.consultationId}`;

  if (operation === 'create') {
    let existsSnap;
    try {
      existsSnap = await getDoc(docRef);
    } catch (err) {
      if (isNetworkError(err)) throw err;
      handleFirestoreError(err, OperationType.GET, path);
    }
    if (existsSnap.exists()) {
      return;
    }
    try {
      await setDoc(docRef, {
        consultationId: consultation.consultationId,
        patientId: consultation.patientId,
        patientName: consultation.patientName.slice(0, 120),
        patientAge: Number(consultation.patientAge),
        patientVillage: consultation.patientVillage.slice(0, 100),
        healthWorkerId: user.uid,
        doctorId: consultation.doctorId || 'unassigned',
        mainComplaint: consultation.mainComplaint.slice(0, 200),
        symptoms: consultation.symptoms.slice(0, 2000),
        symptomDuration: consultation.symptomDuration.slice(0, 100),
        existingConditions: consultation.existingConditions.slice(0, 1000),
        additionalNotes: consultation.additionalNotes.slice(0, 2000),
        status: consultation.status || 'Pending',
        syncStatus: 'Synced',
        clientCreatedAt: consultation.clientCreatedAt.slice(0, 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (isNetworkError(err)) throw err;
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  } else {
    try {
      if (user.role === 'doctor' || user.role === 'admin') {
        await updateDoc(docRef, {
          status: consultation.status,
          doctorId: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(docRef, {
          symptoms: consultation.symptoms.slice(0, 2000),
          symptomDuration: consultation.symptomDuration.slice(0, 100),
          additionalNotes: consultation.additionalNotes.slice(0, 2000),
          syncStatus: 'Synced',
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      if (isNetworkError(err)) throw err;
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }
}

async function syncSingleVitalSigns(vitals: VitalSignsRecord, userId: string): Promise<void> {
  const docRef = doc(db, 'vitalSigns', vitals.vitalId);
  const path = `vitalSigns/${vitals.vitalId}`;

  let existsSnap;
  try {
    existsSnap = await getDoc(docRef);
  } catch (err) {
    if (isNetworkError(err)) throw err;
    handleFirestoreError(err, OperationType.GET, path);
  }
  if (existsSnap.exists()) {
    return;
  }
  try {
    await setDoc(docRef, {
      vitalId: vitals.vitalId,
      consultationId: vitals.consultationId,
      patientId: vitals.patientId,
      recordedBy: userId,
      temperature: Number(vitals.temperature),
      bloodPressure: vitals.bloodPressure.slice(0, 20),
      heartRate: Number(vitals.heartRate),
      oxygenSaturation: Number(vitals.oxygenSaturation),
      weight: Number(vitals.weight),
      respiratoryRate: Number(vitals.respiratoryRate),
      clientRecordedAt: vitals.clientRecordedAt.slice(0, 64),
      recordedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isNetworkError(err)) throw err;
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

async function syncSingleRecommendation(
  rec: DoctorRecommendationRecord,
  operation: 'create' | 'update',
  userId: string
): Promise<void> {
  const docRef = doc(db, 'doctorRecommendations', rec.recommendationId);
  const path = `doctorRecommendations/${rec.recommendationId}`;

  if (operation === 'create') {
    let existsSnap;
    try {
      existsSnap = await getDoc(docRef);
    } catch (err) {
      if (isNetworkError(err)) throw err;
      handleFirestoreError(err, OperationType.GET, path);
    }
    if (existsSnap.exists()) return;

    try {
      await setDoc(docRef, {
        recommendationId: rec.recommendationId,
        consultationId: rec.consultationId,
        patientId: rec.patientId,
        healthWorkerId: rec.healthWorkerId,
        doctorId: userId,
        doctorName: rec.doctorName.slice(0, 120),
        clinicalNotes: rec.clinicalNotes.slice(0, 3000),
        recommendations: rec.recommendations.slice(0, 3000),
        requestedInfo: rec.requestedInfo.slice(0, 1000),
        followUpRequired: Boolean(rec.followUpRequired),
        followUpDate: rec.followUpDate.slice(0, 32),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      if (isNetworkError(err)) throw err;
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(docRef, {
        clinicalNotes: rec.clinicalNotes.slice(0, 3000),
        recommendations: rec.recommendations.slice(0, 3000),
        requestedInfo: rec.requestedInfo.slice(0, 1000),
        followUpRequired: Boolean(rec.followUpRequired),
        followUpDate: rec.followUpDate.slice(0, 32),
      });
    } catch (err) {
      if (isNetworkError(err)) throw err;
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }
}

export interface SyncRunResult {
  syncedCount: number;
  failedCount: number;
  lastSyncTime: string;
  mode: 'firebase' | 'demo_local';
}

export async function runSynchronization(user: UserProfile): Promise<SyncRunResult> {
  const queue = await getAllSyncQueue();
  const ordered = [...queue].sort((a, b) => {
    const orderDiff = RECORD_ORDER[a.recordType] - RECORD_ORDER[b.recordType];
    return orderDiff !== 0 ? orderDiff : a.createdAt.localeCompare(b.createdAt);
  });

  const patients = await getAllPatients();
  const consultations = await getAllConsultations();
  const vitals = await getAllVitalSigns();
  const recs = await getAllRecommendations();

  let syncedCount = 0;
  let failedCount = 0;

  for (const item of ordered) {
    // Mark as Syncing
    await enqueueSyncItem({ ...item, status: 'Syncing', lastAttemptAt: new Date().toISOString() });

    try {
      if (item.recordType === 'patient') {
        const rec = patients.find((p) => p.patientId === item.recordId);
        if (rec) {
          await putPatient({ ...rec, syncStatus: 'Syncing', syncError: undefined });
          if (!user.isDemo) {
            await syncSinglePatient(rec, item.operation, user.uid);
          }
          await putPatient({ ...rec, syncStatus: 'Synced', syncError: undefined });
        }
      } else if (item.recordType === 'consultation') {
        const rec = consultations.find((c) => c.consultationId === item.recordId);
        if (rec) {
          const isDoctorUpdate =
            (user.role === 'doctor' || user.role === 'admin') && item.operation === 'update';
          if (!isDoctorUpdate) {
            await putConsultation({ ...rec, syncStatus: 'Syncing', syncError: undefined });
          }
          if (!user.isDemo) {
            await syncSingleConsultation(rec, item.operation, user);
          }
          await putConsultation({
            ...rec,
            // Do not change consultation syncStatus when a doctor reviews a consultation
            syncStatus: isDoctorUpdate ? rec.syncStatus : 'Synced',
            syncError: undefined,
          });
        }
      } else if (item.recordType === 'vitalSigns') {
        const rec = vitals.find((v) => v.vitalId === item.recordId);
        if (rec) {
          await putVitalSigns({ ...rec, syncStatus: 'Syncing', syncError: undefined });
          if (!user.isDemo) {
            await syncSingleVitalSigns(rec, user.uid);
          }
          await putVitalSigns({ ...rec, syncStatus: 'Synced', syncError: undefined });
        }
      } else if (item.recordType === 'recommendation') {
        const rec = recs.find((r) => r.recommendationId === item.recordId);
        if (rec) {
          await putRecommendation({ ...rec, syncStatus: 'Syncing', syncError: undefined });
          if (!user.isDemo) {
            await syncSingleRecommendation(rec, item.operation, user.uid);
          }
          await putRecommendation({ ...rec, syncStatus: 'Synced', syncError: undefined });
        }
      }

      const logId = generateRecordId('LOG');
      const nowIso = new Date().toISOString();
      const logEntry: SyncLogRecord = {
        logId,
        userId: user.uid,
        recordId: item.recordId,
        recordType: item.recordType,
        syncStatus: 'Synced',
        lastSyncTime: nowIso,
        errorMessage: '',
      };
      await putSyncLog(logEntry);

      if (!user.isDemo) {
        try {
          await setDoc(doc(db, 'syncLogs', logId), {
            logId,
            userId: user.uid,
            recordId: item.recordId,
            recordType: item.recordType,
            syncStatus: 'Synced',
            lastSyncTime: serverTimestamp(),
            errorMessage: '',
          });
        } catch {
          // Non-fatal if log write fails
        }
      }

      await removeSyncQueueItem(item.queueId);
      syncedCount += 1;
    } catch (error) {
      failedCount += 1;
      const errMsg = error instanceof Error ? error.message.slice(0, 480) : 'Synchronization failed';
      await enqueueSyncItem({
        ...item,
        status: 'Failed',
        attempts: item.attempts + 1,
        errorMessage: errMsg,
      });

      if (item.recordType === 'patient') {
        const rec = patients.find((p) => p.patientId === item.recordId);
        if (rec) await putPatient({ ...rec, syncStatus: 'Failed', syncError: errMsg });
      } else if (item.recordType === 'consultation') {
        const rec = consultations.find((c) => c.consultationId === item.recordId);
        if (rec) {
          const isDoctorUpdate =
            (user.role === 'doctor' || user.role === 'admin') && item.operation === 'update';
          await putConsultation({
            ...rec,
            syncStatus: isDoctorUpdate ? rec.syncStatus : 'Failed',
            syncError: errMsg,
          });
        }
      } else if (item.recordType === 'vitalSigns') {
        const rec = vitals.find((v) => v.vitalId === item.recordId);
        if (rec) await putVitalSigns({ ...rec, syncStatus: 'Failed', syncError: errMsg });
      } else if (item.recordType === 'recommendation') {
        const rec = recs.find((r) => r.recommendationId === item.recordId);
        if (rec) await putRecommendation({ ...rec, syncStatus: 'Failed', syncError: errMsg });
      }

      await putSyncLog({
        logId: generateRecordId('LOG'),
        userId: user.uid,
        recordId: item.recordId,
        recordType: item.recordType,
        syncStatus: 'Failed',
        lastSyncTime: new Date().toISOString(),
        errorMessage: errMsg,
      });
    }
  }

  const lastSyncTime = new Date().toISOString();
  await saveSettings({ lastSuccessfulSync: lastSyncTime });

  return {
    syncedCount,
    failedCount,
    lastSyncTime,
    mode: user.isDemo ? 'demo_local' : 'firebase',
  };
}

/**
 * Pulls latest cloud records for Live Firebase users into IndexedDB
 * without overwriting any unsynchronized local Pending/Failed records.
 */
export async function pullFromFirestore(user: UserProfile): Promise<StaffDirectoryEntry[]> {
  if (user.isDemo) return [];

  const queue = await getAllSyncQueue();
  const pendingIds = new Set(queue.map((q) => `${q.recordType}:${q.recordId}`));

  // 1. Staff Directory
  const staffList: StaffDirectoryEntry[] = [];
  try {
    const staffSnap = await getDocs(query(collection(db, 'staffDirectory'), limit(100)));
    staffSnap.forEach((d) => {
      const data = d.data();
      staffList.push({
        uid: data.uid,
        name: data.name,
        role: data.role,
        assignedLocation: data.assignedLocation,
        updatedAt: tsToIso(data.updatedAt),
      });
    });
  } catch (err) {
    if (!isNetworkError(err)) {
      handleFirestoreError(err, OperationType.LIST, 'staffDirectory');
    }
  }

  // 2. Patients
  try {
    const patientsQ =
      user.role === 'health_worker'
        ? query(collection(db, 'patients'), where('createdBy', '==', user.uid), limit(100))
        : query(collection(db, 'patients'), limit(100));
    const patientsSnap = await getDocs(patientsQ);
    for (const d of patientsSnap.docs) {
      const data = d.data();
      if (pendingIds.has(`patient:${data.patientId}`)) continue;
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
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
        syncStatus: 'Synced',
      });
    }
  } catch (err) {
    if (!isNetworkError(err)) {
      handleFirestoreError(err, OperationType.LIST, 'patients');
    }
  }

  // 3. Consultations
  try {
    const consultDocs: Record<string, unknown>[] = [];
    if (user.role === 'admin') {
      const snap = await getDocs(query(collection(db, 'consultations'), limit(100)));
      snap.forEach((d) => consultDocs.push(d.data()));
    } else if (user.role === 'health_worker') {
      const snap = await getDocs(
        query(collection(db, 'consultations'), where('healthWorkerId', '==', user.uid), limit(100))
      );
      snap.forEach((d) => consultDocs.push(d.data()));
    } else if (user.role === 'doctor') {
      const assignedSnap = await getDocs(
        query(collection(db, 'consultations'), where('doctorId', '==', user.uid), limit(100))
      );
      const unassignedSnap = await getDocs(
        query(collection(db, 'consultations'), where('doctorId', '==', 'unassigned'), limit(100))
      );
      assignedSnap.forEach((d) => consultDocs.push(d.data()));
      unassignedSnap.forEach((d) => consultDocs.push(d.data()));
    }

    for (const raw of consultDocs) {
      const data = raw as Record<string, any>;
      if (pendingIds.has(`consultation:${data.consultationId}`)) continue;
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
        clientCreatedAt: data.clientCreatedAt || tsToIso(data.createdAt),
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      });
    }
  } catch (err) {
    if (!isNetworkError(err)) {
      handleFirestoreError(err, OperationType.LIST, 'consultations');
    }
  }

  // 4. Vital Signs
  try {
    const vitalsQ =
      user.role === 'health_worker'
        ? query(collection(db, 'vitalSigns'), where('recordedBy', '==', user.uid), limit(150))
        : query(collection(db, 'vitalSigns'), limit(150));
    const vitalsSnap = await getDocs(vitalsQ);
    for (const d of vitalsSnap.docs) {
      const data = d.data();
      if (pendingIds.has(`vitalSigns:${data.vitalId}`)) continue;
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
        clientRecordedAt: data.clientRecordedAt || tsToIso(data.recordedAt),
        recordedAt: tsToIso(data.recordedAt),
        syncStatus: 'Synced',
      });
    }
  } catch (err) {
    if (!isNetworkError(err)) {
      handleFirestoreError(err, OperationType.LIST, 'vitalSigns');
    }
  }

  // 5. Doctor Recommendations
  try {
    const recQ =
      user.role === 'admin'
        ? query(collection(db, 'doctorRecommendations'), limit(100))
        : user.role === 'doctor'
          ? query(collection(db, 'doctorRecommendations'), where('doctorId', '==', user.uid), limit(100))
          : query(
              collection(db, 'doctorRecommendations'),
              where('healthWorkerId', '==', user.uid),
              limit(100)
            );
    const recSnap = await getDocs(recQ);
    for (const d of recSnap.docs) {
      const data = d.data();
      if (pendingIds.has(`recommendation:${data.recommendationId}`)) continue;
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
        createdAt: tsToIso(data.createdAt),
        syncStatus: 'Synced',
      });
    }
  } catch (err) {
    if (!isNetworkError(err)) {
      handleFirestoreError(err, OperationType.LIST, 'doctorRecommendations');
    }
  }

  // 6. Users (Admin only) & Sync Logs
  if (user.role === 'admin') {
    try {
      const usersSnap = await getDocs(query(collection(db, 'users'), limit(100)));
      for (const d of usersSnap.docs) {
        const data = d.data();
        await putUser({
          uid: data.uid,
          name: data.name,
          email: data.email,
          role: data.role,
          assignedLocation: data.assignedLocation,
          isActive: Boolean(data.isActive),
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        });
      }
    } catch (err) {
      if (!isNetworkError(err)) {
        handleFirestoreError(err, OperationType.LIST, 'users');
      }
    }
  }

  try {
    const logsQ =
      user.role === 'admin'
        ? query(collection(db, 'syncLogs'), limit(100))
        : query(collection(db, 'syncLogs'), where('userId', '==', user.uid), limit(100));
    const logsSnap = await getDocs(logsQ);
    for (const d of logsSnap.docs) {
      const data = d.data();
      await putSyncLog({
        logId: data.logId,
        userId: data.userId,
        recordId: data.recordId,
        recordType: data.recordType,
        syncStatus: data.syncStatus,
        lastSyncTime: tsToIso(data.lastSyncTime),
        errorMessage: data.errorMessage || '',
      });
    }
  } catch (err) {
    if (!isNetworkError(err)) {
      handleFirestoreError(err, OperationType.LIST, 'syncLogs');
    }
  }

  return staffList;
}

export async function loadLocalSnapshot() {
  const [patients, consultations, vitalSigns, recommendations, syncQueue, syncLogs, users] =
    await Promise.all([
      getAllPatients(),
      getAllConsultations(),
      getAllVitalSigns(),
      getAllRecommendations(),
      getAllSyncQueue(),
      getAllSyncLogs(),
      getAllUsers(),
    ]);

  return {
    patients,
    consultations,
    vitalSigns,
    recommendations,
    syncQueue,
    syncLogs,
    users,
  };
}
