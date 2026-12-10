import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowLeft, Calendar, Stethoscope } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ConsultationStatusBadge, SyncStatusBadge } from '../components/StatusText';
import { evaluateVitalAlerts } from '../types/models';

export const ConsultationDetailsPage: React.FC = () => {
  const { consultationId } = useParams<{ consultationId: string }>();
  const { currentUser, consultations, vitalSigns, recommendations, patients } = useApp();

  const consultation = consultations.find((c) => c.consultationId === consultationId);
  const vitals = vitalSigns.find((v) => v.consultationId === consultationId);
  const rec = recommendations.find((r) => r.consultationId === consultationId);
  const patient = patients.find((p) => p.patientId === consultation?.patientId);

  if (!consultation) {
    return (
      <AppLayout title="Consultation Details">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <p className="text-sm text-slate-700">Consultation record not found in local cache.</p>
          <Link to="/consultations" className="text-xs font-medium text-teal-700 hover:underline">
            Return to Consultation History
          </Link>
        </div>
      </AppLayout>
    );
  }

  const alerts = vitals ? evaluateVitalAlerts(vitals) : [];

  return (
    <AppLayout title={`Consultation · ${consultation.consultationId}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/consultations"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Consultations
        </Link>

        {(currentUser?.role === 'doctor' || currentUser?.role === 'admin') && (
          <Link
            to={`/doctor/review/${consultation.consultationId}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
          >
            <Stethoscope className="w-4 h-4" />
            Open Doctor Review Form
          </Link>
        )}
      </div>

      {/* Header Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="font-mono-tabular text-xs text-slate-500">
              {consultation.consultationId} · Recorded{' '}
              {new Date(consultation.clientCreatedAt).toLocaleString()}
            </p>
            <h2 className="text-xl font-bold text-slate-900 mt-1">{consultation.mainComplaint}</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Patient:{' '}
              <Link
                to={`/patients/${consultation.patientId}`}
                className="font-medium text-teal-700 hover:underline"
              >
                {consultation.patientName}
              </Link>{' '}
              ({consultation.patientAge} yrs · {consultation.patientVillage})
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <ConsultationStatusBadge status={consultation.status} />
            <SyncStatusBadge status={consultation.syncStatus} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Symptoms Description</p>
              <p className="text-slate-800 mt-1 leading-relaxed whitespace-pre-wrap">
                {consultation.symptoms}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Duration</p>
              <p className="text-slate-900 mt-0.5">{consultation.symptomDuration}</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Existing Medical Conditions</p>
              <p className="text-slate-800 mt-0.5">
                {consultation.existingConditions || patient?.medicalHistory || 'None reported'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Known Allergies</p>
              <p className="text-red-700 font-medium mt-0.5">
                {patient?.allergies || 'None reported'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Health Worker Notes</p>
              <p className="text-slate-800 mt-0.5">{consultation.additionalNotes || 'None'}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Vital Signs Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-teal-700" />
            Recorded Vital Signs
          </h3>
          {vitals && (
            <span className="font-mono-tabular text-xs text-slate-500">
              {new Date(vitals.clientRecordedAt).toLocaleString()}
            </span>
          )}
        </div>

        {vitals ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Temperature</p>
                <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">
                  {vitals.temperature} °C
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Blood Pressure</p>
                <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">
                  {vitals.bloodPressure}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Heart Rate</p>
                <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">
                  {vitals.heartRate} BPM
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">SpO2</p>
                <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">
                  {vitals.oxygenSaturation}%
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Weight</p>
                <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">
                  {vitals.weight} kg
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Resp. Rate</p>
                <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">
                  {vitals.respiratoryRate} /min
                </p>
              </div>
            </div>

            {alerts.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-1.5">
                <p className="text-xs font-semibold text-red-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-700" />
                  Highlighted Measurements
                </p>
                <ul className="list-disc list-inside text-xs text-red-800 space-y-1">
                  {alerts.map((a, i) => (
                    <li key={`${a.field}_${i}`}>{a.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-500">No vital signs linked to this consultation.</p>
        )}
      </section>

      {/* Doctor Recommendations Section (TEST 7) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-blue-700" />
            Doctor Recommendations & Follow-Up Instructions
          </h3>
          {rec && <SyncStatusBadge status={rec.syncStatus} />}
        </div>

        {rec ? (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Reviewed by: <strong className="text-slate-900">{rec.doctorName}</strong></span>
              <span className="font-mono-tabular">{new Date(rec.createdAt).toLocaleString()}</span>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">Clinical Notes</p>
              <p className="text-slate-800 mt-1 whitespace-pre-wrap leading-relaxed">
                {rec.clinicalNotes}
              </p>
            </div>

            <div className="p-4 rounded-lg bg-teal-50 border border-teal-200">
              <p className="text-xs font-semibold text-teal-900">Recommendations</p>
              <p className="text-slate-900 mt-1 whitespace-pre-wrap leading-relaxed">
                {rec.recommendations}
              </p>
            </div>

            {rec.requestedInfo && (
              <div>
                <p className="text-xs font-medium text-slate-500">Requested Additional Information</p>
                <p className="text-slate-800 mt-1">{rec.requestedInfo}</p>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs pt-1">
              <Calendar className="w-4 h-4 text-slate-500" />
              {rec.followUpRequired ? (
                <span className="font-medium text-red-700">
                  Follow-up Required {rec.followUpDate ? `on ${rec.followUpDate}` : ''}
                </span>
              ) : (
                <span className="text-slate-600">No follow-up visit scheduled</span>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Awaiting remote doctor review. Recommendations will appear here once submitted and
            synchronized.
          </p>
        )}
      </section>
    </AppLayout>
  );
};
