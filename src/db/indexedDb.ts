import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AppSettings,
  ConsultationRecord,
  DoctorRecommendationRecord,
  PatientRecord,
  SyncLogRecord,
  SyncQueueItem,
  UserProfile,
  VitalSignsRecord,
} from '../types/models';

interface RuralTelemedDB extends DBSchema {
  patients: {
    key: string;
    value: PatientRecord;
    indexes: { 'by-syncStatus': string; 'by-createdBy': string };
  };
  consultations: {
    key: string;
    value: ConsultationRecord;
    indexes: {
      'by-patientId': string;
      'by-healthWorkerId': string;
      'by-doctorId': string;
      'by-status': string;
      'by-syncStatus': string;
    };
  };
  vitalSigns: {
    key: string;
    value: VitalSignsRecord;
    indexes: { 'by-consultationId': string; 'by-syncStatus': string };
  };
  doctorRecommendations: {
    key: string;
    value: DoctorRecommendationRecord;
    indexes: { 'by-consultationId': string; 'by-doctorId': string; 'by-syncStatus': string };
  };
  syncQueue: {
    key: string;
    value: SyncQueueItem;
    indexes: { 'by-status': string; 'by-recordType': string };
  };
  syncLogs: {
    key: string;
    value: SyncLogRecord;
    indexes: { 'by-userId': string };
  };
  users: {
    key: string;
    value: UserProfile;
    indexes: { 'by-role': string };
  };
  appMeta: {
    key: string;
    value: { key: string; value: unknown };
  };
}

const DB_NAME = 'rural_teleconsultation_lite_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<RuralTelemedDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<RuralTelemedDB>> {
  if (!dbPromise) {
    dbPromise = openDB<RuralTelemedDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('patients')) {
          const store = db.createObjectStore('patients', { keyPath: 'patientId' });
          store.createIndex('by-syncStatus', 'syncStatus');
          store.createIndex('by-createdBy', 'createdBy');
        }
        if (!db.objectStoreNames.contains('consultations')) {
          const store = db.createObjectStore('consultations', { keyPath: 'consultationId' });
          store.createIndex('by-patientId', 'patientId');
          store.createIndex('by-healthWorkerId', 'healthWorkerId');
          store.createIndex('by-doctorId', 'doctorId');
          store.createIndex('by-status', 'status');
          store.createIndex('by-syncStatus', 'syncStatus');
        }
        if (!db.objectStoreNames.contains('vitalSigns')) {
          const store = db.createObjectStore('vitalSigns', { keyPath: 'vitalId' });
          store.createIndex('by-consultationId', 'consultationId');
          store.createIndex('by-syncStatus', 'syncStatus');
        }
        if (!db.objectStoreNames.contains('doctorRecommendations')) {
          const store = db.createObjectStore('doctorRecommendations', { keyPath: 'recommendationId' });
          store.createIndex('by-consultationId', 'consultationId');
          store.createIndex('by-doctorId', 'doctorId');
          store.createIndex('by-syncStatus', 'syncStatus');
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          const store = db.createObjectStore('syncQueue', { keyPath: 'queueId' });
          store.createIndex('by-status', 'status');
          store.createIndex('by-recordType', 'recordType');
        }
        if (!db.objectStoreNames.contains('syncLogs')) {
          const store = db.createObjectStore('syncLogs', { keyPath: 'logId' });
          store.createIndex('by-userId', 'userId');
        }
        if (!db.objectStoreNames.contains('users')) {
          const store = db.createObjectStore('users', { keyPath: 'uid' });
          store.createIndex('by-role', 'role');
        }
        if (!db.objectStoreNames.contains('appMeta')) {
          db.createObjectStore('appMeta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export const DEFAULT_SETTINGS: AppSettings = {
  autoSyncOnReconnect: true,
  simulatedOffline: false,
  lowBandwidthMode: true,
  clinicName: 'Sub-Center Primary Health Unit',
  lastSuccessfulSync: null,
};

export async function getMetaValue<T>(key: string, fallback: T): Promise<T> {
  const db = await getDB();
  const row = await db.get('appMeta', key);
  return row ? (row.value as T) : fallback;
}

export async function setMetaValue<T>(key: string, value: T): Promise<void> {
  const db = await getDB();
  await db.put('appMeta', { key, value });
}

export async function getSettings(): Promise<AppSettings> {
  return getMetaValue<AppSettings>('settings', DEFAULT_SETTINGS);
}

export async function saveSettings(partial: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getSettings();
  const next = { ...current, ...partial };
  await setMetaValue('settings', next);
  return next;
}

export async function getAllPatients(): Promise<PatientRecord[]> {
  const db = await getDB();
  const list = await db.getAll('patients');
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function putPatient(patient: PatientRecord): Promise<void> {
  const db = await getDB();
  await db.put('patients', patient);
}

export async function getAllConsultations(): Promise<ConsultationRecord[]> {
  const db = await getDB();
  const list = await db.getAll('consultations');
  return list.sort((a, b) => b.clientCreatedAt.localeCompare(a.clientCreatedAt));
}

export async function putConsultation(consultation: ConsultationRecord): Promise<void> {
  const db = await getDB();
  await db.put('consultations', consultation);
}

export async function getAllVitalSigns(): Promise<VitalSignsRecord[]> {
  const db = await getDB();
  const list = await db.getAll('vitalSigns');
  return list.sort((a, b) => b.clientRecordedAt.localeCompare(a.clientRecordedAt));
}

export async function putVitalSigns(vitals: VitalSignsRecord): Promise<void> {
  const db = await getDB();
  await db.put('vitalSigns', vitals);
}

export async function getAllRecommendations(): Promise<DoctorRecommendationRecord[]> {
  const db = await getDB();
  const list = await db.getAll('doctorRecommendations');
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function putRecommendation(rec: DoctorRecommendationRecord): Promise<void> {
  const db = await getDB();
  await db.put('doctorRecommendations', rec);
}

export async function getAllUsers(): Promise<UserProfile[]> {
  const db = await getDB();
  return db.getAll('users');
}

export async function putUser(user: UserProfile): Promise<void> {
  const db = await getDB();
  await db.put('users', user);
}

export async function getAllSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getDB();
  const list = await db.getAll('syncQueue');
  return list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function enqueueSyncItem(item: SyncQueueItem): Promise<void> {
  const db = await getDB();
  await db.put('syncQueue', item);
}

export async function removeSyncQueueItem(queueId: string): Promise<void> {
  const db = await getDB();
  await db.delete('syncQueue', queueId);
}

export async function getAllSyncLogs(): Promise<SyncLogRecord[]> {
  const db = await getDB();
  const list = await db.getAll('syncLogs');
  return list.sort((a, b) => b.lastSyncTime.localeCompare(a.lastSyncTime));
}

export async function putSyncLog(log: SyncLogRecord): Promise<void> {
  const db = await getDB();
  await db.put('syncLogs', log);
}

export async function clearAllStores(): Promise<void> {
  const db = await getDB();
  const stores = [
    'patients',
    'consultations',
    'vitalSigns',
    'doctorRecommendations',
    'syncQueue',
    'syncLogs',
    'users',
    'appMeta',
  ] as const;
  for (const storeName of stores) {
    await db.clear(storeName);
  }
}
