# Rural Teleconsultation Lite

Offline-first Progressive Web App (PWA) enabling rural health workers in India to register patients, record symptoms and vital signs without internet access, and synchronize securely with remote doctors via Firebase.

## Architecture Overview
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons
- **Offline Storage & PWA**: IndexedDB (`idb`), `vite-plugin-pwa` Service Worker precaching & runtime caching, Web App Manifest, and in-app install prompt
- **Cloud Backend**: Firebase Authentication (Google Sign-In), Cloud Firestore (with persistent multi-tab local cache), Firestore Security Rules, and Firebase Cloud Functions (`functions/src/index.ts`)

## User Roles
- **Health Worker**: Register patients (with explicit consent), capture vital signs & symptoms online or offline, monitor sync queue, and view doctor recommendations.
- **Doctor**: Review assigned and open-queue consultation requests, inspect vital sign alerts, add clinical notes/recommendations, request follow-up, and update consultation status.
- **Administrator**: Manage staff roles, inspect registered patients, monitor consultations, and audit synchronization logs.

> **Security & Clinical Safety**: Self-registration is restricted to `health_worker` and `doctor` roles—administrator privileges are governed by Firestore Security Rules. This application is a clinical record and teleconsultation coordination tool only and does not generate automated diagnoses or prescribe medications.

## Demonstration Mode
Select any of the **5 fictional demonstration accounts** (2 Health Workers, 2 Doctors, 1 Administrator) on the Login page to explore **10 fictional sample patients**, consultations, vital signs, and recommendations stored locally in IndexedDB. Use the header connectivity toggle or **Sync Center** to test offline queuing and automatic reconnection synchronization.

## Firebase Configuration & Deployment
1. Firebase client configuration is stored in `firebase-applet-config.json` (provisioned for Cloud Firestore database `ai-studio-d826c9ab-dda7-4c1a-8027-c7e9f20c36c0`).
2. Review and audit `firestore.rules` before broad production rollout:
   ```bash
   npx eslint firestore.rules
   ```
3. Build the production PWA bundle:
   ```bash
   npm run build
   ```
4. Deploy Firestore rules, indexes, Cloud Functions, and Hosting with Firebase CLI:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,functions,hosting
   ```
rural-teleconsultation-lite.vercel.app
