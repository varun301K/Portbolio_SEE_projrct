# Security Specification — Rural Teleconsultation Lite

## 1. Data Invariants
1. **No Self-Assigned Admin**: Users cannot register or update their own `users/{uid}` document to `role == 'admin'`. Only a verified administrator can promote or modify user roles.
2. **PII Isolation**: User email addresses are stored exclusively in `users/{uid}`, which is readable only by the profile owner or an administrator. Non-PII clinician selection uses `staffDirectory/{uid}`.
3. **Referential Integrity**: A consultation cannot be created unless its referenced `patientId` exists in `patients/{patientId}`. Vital signs and doctor recommendations cannot be created unless their referenced `consultationId` exists in `consultations/{consultationId}`.
4. **Patient Consent Gate**: Patient records require `consentGiven == true` upon creation.
5. **Terminal Consultation Lock**: Once a consultation reaches `status == 'Completed'`, non-admin users cannot mutate its fields.
6. **Temporal Integrity**: All `createdAt`, `updatedAt`, `recordedAt`, and `lastSyncTime` server fields must match `request.time`.
7. **Strict Schema Enforcement**: Shadow/ghost fields are blocked on all writes via `keys().hasAll(...)` + `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` + `isValid[Entity]()` on update.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Escalation**: `users/attacker` create with `{ role: "admin" }`.
2. **Role Tampering on Update**: `users/hw1` update adding `{ role: "doctor" }` to own profile.
3. **Unverified Email Spoof**: Request with admin email claim where `email_verified: false`.
4. **Cross-User PII Scrape**: Health worker attempting `get` or `list` on `users` collection.
5. **Orphaned Consultation**: `consultations/c999` create referencing non-existent `patientId: "missing_p"`.
6. **Orphaned Vital Signs**: `vitalSigns/v999` create referencing non-existent `consultationId: "missing_c"`.
7. **Shadow Field Injection**: `patients/p999` create with extra field `{ isVip: true }`.
8. **ID Poisoning**: Document ID > 128 chars or containing `$` / `/` characters.
9. **Health Worker Forging Doctor Recommendation**: Health worker attempting `create` on `doctorRecommendations`.
10. **Doctor Modifying Patient Demographics**: Doctor attempting `update` on `patients/p1`.
11. **Mutating Completed Consultation**: Doctor or Health Worker attempting `update` on `consultations/c1` when `status == "Completed"`.
12. **Client Timestamp Forgery**: Creating a consultation with a backdated `createdAt` instead of `request.time`.
