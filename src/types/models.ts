export type UserRole = 'health_worker' | 'doctor' | 'admin';

export type ConsultationStatus =
  | 'Pending'
  | 'Under Review'
  | 'Reviewed'
  | 'Follow-up Required'
  | 'Completed';

export type SyncStatus = 'Pending' | 'Syncing' | 'Synced' | 'Failed';

export type RecordType = 'patient' | 'consultation' | 'vitalSigns' | 'recommendation';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  assignedLocation: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface StaffDirectoryEntry {
  uid: string;
  name: string;
  role: UserRole;
  assignedLocation: string;
  updatedAt: string;
}

export interface PatientRecord {
  patientId: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  village: string;
  district: string;
  state: string;
  contact: string;
  emergencyContact: string;
  medicalHistory: string;
  allergies: string;
  consentGiven: boolean;
  consentDate: string;
  registrationDate: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
  syncError?: string;
  isDemo?: boolean;
}

export interface ConsultationRecord {
  consultationId: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  patientVillage: string;
  healthWorkerId: string;
  doctorId: string;
  mainComplaint: string;
  symptoms: string;
  symptomDuration: string;
  existingConditions: string;
  additionalNotes: string;
  status: ConsultationStatus;
  syncStatus: SyncStatus;
  clientCreatedAt: string;
  createdAt: string;
  updatedAt: string;
  syncError?: string;
  isDemo?: boolean;
}

export interface VitalSignsRecord {
  vitalId: string;
  consultationId: string;
  patientId: string;
  recordedBy: string;
  temperature: number;
  bloodPressure: string;
  heartRate: number;
  oxygenSaturation: number;
  weight: number;
  respiratoryRate: number;
  clientRecordedAt: string;
  recordedAt: string;
  syncStatus: SyncStatus;
  syncError?: string;
  isDemo?: boolean;
}

export interface DoctorRecommendationRecord {
  recommendationId: string;
  consultationId: string;
  patientId: string;
  healthWorkerId: string;
  doctorId: string;
  doctorName: string;
  clinicalNotes: string;
  recommendations: string;
  requestedInfo: string;
  followUpRequired: boolean;
  followUpDate: string;
  createdAt: string;
  syncStatus: SyncStatus;
  syncError?: string;
  isDemo?: boolean;
}

export interface SyncLogRecord {
  logId: string;
  userId: string;
  recordId: string;
  recordType: RecordType;
  syncStatus: SyncStatus;
  lastSyncTime: string;
  errorMessage: string;
}

export interface SyncQueueItem {
  queueId: string;
  recordId: string;
  recordType: RecordType;
  operation: 'create' | 'update';
  userId: string;
  status: SyncStatus;
  attempts: number;
  lastAttemptAt?: string;
  errorMessage?: string;
  createdAt: string;
}

export interface AppSettings {
  autoSyncOnReconnect: boolean;
  simulatedOffline: boolean;
  lowBandwidthMode: boolean;
  clinicName: string;
  lastSuccessfulSync: string | null;
}

export interface VitalAlert {
  field: string;
  severity: 'warning' | 'critical';
  message: string;
}

export const FIELD_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  nameMin: 2,
  nameMax: 120,
  locationMax: 160,
  villageMax: 100,
  contactMax: 20,
  historyMax: 1000,
  complaintMax: 200,
  symptomsMax: 2000,
  durationMax: 100,
  notesMax: 2000,
  clinicalMax: 3000,
} as const;

export function generateRecordId(prefix: string): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}_${ts}_${rand}`;
}

/**
 * Evaluates vital sign measurements for out-of-range warnings.
 * Strictly advisory for triage — does NOT diagnose or prescribe.
 */
export function evaluateVitalAlerts(vitals: {
  temperature: number;
  bloodPressure: string;
  heartRate: number;
  oxygenSaturation: number;
  respiratoryRate: number;
}): VitalAlert[] {
  const alerts: VitalAlert[] = [];

  if (vitals.oxygenSaturation < 90) {
    alerts.push({
      field: 'oxygenSaturation',
      severity: 'critical',
      message: `SpO2 is ${vitals.oxygenSaturation}% (below 90%). Seek immediate local medical assistance and notify the physician.`,
    });
  } else if (vitals.oxygenSaturation < 94) {
    alerts.push({
      field: 'oxygenSaturation',
      severity: 'warning',
      message: `SpO2 is ${vitals.oxygenSaturation}% (below 94%). Highlighted for prompt doctor review.`,
    });
  }

  if (vitals.temperature >= 39.5) {
    alerts.push({
      field: 'temperature',
      severity: 'critical',
      message: `Temperature is ${vitals.temperature}°C (high fever threshold). Urgent physician review advised.`,
    });
  } else if (vitals.temperature >= 38.0) {
    alerts.push({
      field: 'temperature',
      severity: 'warning',
      message: `Temperature is ${vitals.temperature}°C (elevated above 38.0°C).`,
    });
  } else if (vitals.temperature < 35.5) {
    alerts.push({
      field: 'temperature',
      severity: 'warning',
      message: `Temperature is ${vitals.temperature}°C (below 35.5°C). Verify reading and monitor closely.`,
    });
  }

  const bpParts = vitals.bloodPressure.split('/').map((n) => Number(n.trim()));
  if (bpParts.length === 2 && !Number.isNaN(bpParts[0]) && !Number.isNaN(bpParts[1])) {
    const [systolic, diastolic] = bpParts;
    if (systolic >= 180 || diastolic >= 120) {
      alerts.push({
        field: 'bloodPressure',
        severity: 'critical',
        message: `Blood pressure ${vitals.bloodPressure} mmHg is markedly elevated. Seek immediate clinical attention.`,
      });
    } else if (systolic >= 140 || diastolic >= 90) {
      alerts.push({
        field: 'bloodPressure',
        severity: 'warning',
        message: `Blood pressure ${vitals.bloodPressure} mmHg is above typical resting range.`,
      });
    } else if (systolic < 90 || diastolic < 60) {
      alerts.push({
        field: 'bloodPressure',
        severity: 'warning',
        message: `Blood pressure ${vitals.bloodPressure} mmHg is below typical resting range.`,
      });
    }
  }

  if (vitals.heartRate > 120 || vitals.heartRate < 50) {
    alerts.push({
      field: 'heartRate',
      severity: 'critical',
      message: `Heart rate is ${vitals.heartRate} BPM (outside 50–120 BPM). Escalate for rapid doctor review.`,
    });
  } else if (vitals.heartRate > 100) {
    alerts.push({
      field: 'heartRate',
      severity: 'warning',
      message: `Heart rate is ${vitals.heartRate} BPM (above 100 BPM).`,
    });
  }

  if (vitals.respiratoryRate > 28 || vitals.respiratoryRate < 10) {
    alerts.push({
      field: 'respiratoryRate',
      severity: 'critical',
      message: `Respiratory rate is ${vitals.respiratoryRate}/min (outside 10–28/min). Urgent attention advised.`,
    });
  } else if (vitals.respiratoryRate > 22) {
    alerts.push({
      field: 'respiratoryRate',
      severity: 'warning',
      message: `Respiratory rate is ${vitals.respiratoryRate}/min (above 22/min).`,
    });
  }

  return alerts;
}
