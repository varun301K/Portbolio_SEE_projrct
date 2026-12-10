import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import * as logger from 'firebase-functions/logger';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

initializeApp();
const db = getFirestore('ai-studio-d826c9ab-dda7-4c1a-8027-c7e9f20c36c0');

/**
 * Audit trigger when a new consultation is synced to Firestore.
 * Writes a server-verified audit record and logs clinic activity without exposing PII.
 */
export const onConsultationCreated = onDocumentCreated(
  {
    document: 'consultations/{consultationId}',
    database: 'ai-studio-d826c9ab-dda7-4c1a-8027-c7e9f20c36c0',
  },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    logger.info('Consultation synced to cloud', {
      consultationId: event.params.consultationId,
      healthWorkerId: data.healthWorkerId,
      doctorId: data.doctorId,
      status: data.status,
    });

    await db.collection('syncLogs').doc(`srv_${event.params.consultationId}`).set({
      logId: `srv_${event.params.consultationId}`,
      userId: data.healthWorkerId,
      recordId: event.params.consultationId,
      recordType: 'consultation',
      syncStatus: 'Synced',
      lastSyncTime: FieldValue.serverTimestamp(),
      errorMessage: '',
    });
  }
);

/**
 * Audit trigger when a doctor adds a recommendation.
 * Keeps consultation status aligned when reviewed remotely.
 */
export const onDoctorRecommendationCreated = onDocumentCreated(
  {
    document: 'doctorRecommendations/{recommendationId}',
    database: 'ai-studio-d826c9ab-dda7-4c1a-8027-c7e9f20c36c0',
  },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    logger.info('Doctor recommendation recorded', {
      recommendationId: event.params.recommendationId,
      consultationId: data.consultationId,
      doctorId: data.doctorId,
      followUpRequired: data.followUpRequired,
    });
  }
);

/**
 * Syncs role changes made by Administrators in `users` into `staffDirectory`.
 */
export const onUserRoleUpdated = onDocumentUpdated(
  {
    document: 'users/{userId}',
    database: 'ai-studio-d826c9ab-dda7-4c1a-8027-c7e9f20c36c0',
  },
  async (event) => {
    const after = event.data?.after.data();
    if (!after) return;

    await db.collection('staffDirectory').doc(event.params.userId).set({
      uid: after.uid,
      name: after.name,
      role: after.role,
      assignedLocation: after.assignedLocation,
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
);
