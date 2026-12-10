import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowLeft, CheckCircle2, Stethoscope } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ConsultationStatusBadge, SyncStatusBadge } from '../components/StatusText';
import { evaluateVitalAlerts, type ConsultationStatus } from '../types/models';

export const DoctorReviewPage: React.FC = () => {
  const { consultationId } = useParams<{ consultationId: string }>();
  const {
    currentUser,
    isOnline,
    consultations,
    vitalSigns,
    recommendations,
    patients,
    submitDoctorReview,
    addToast,
  } = useApp();
  const navigate = useNavigate();

  const consultation = consultations.find((c) => c.consultationId === consultationId);
  const vitals = vitalSigns.find((v) => v.consultationId === consultationId);
  const existingRec = recommendations.find((r) => r.consultationId === consultationId);
  const patient = patients.find((p) => p.patientId === consultation?.patientId);

  const [status, setStatus] = useState<ConsultationStatus>(
    consultation?.status === 'Pending' ? 'Reviewed' : consultation?.status || 'Reviewed'
  );
  const [clinicalNotes, setClinicalNotes] = useState(existingRec?.clinicalNotes || '');
  const [recommendationText, setRecommendationText] = useState(
    existingRec?.recommendations || ''
  );
  const [requestedInfo, setRequestedInfo] = useState(existingRec?.requestedInfo || '');
  const [followUpRequired, setFollowUpRequired] = useState(
    existingRec?.followUpRequired ?? false
  );
  const [followUpDate, setFollowUpDate] = useState(existingRec?.followUpDate || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (consultation) {
      setStatus(consultation.status === 'Pending' ? 'Reviewed' : consultation.status);
    }
  }, [consultation?.consultationId]);

  useEffect(() => {
    if (existingRec) {
      setClinicalNotes(existingRec.clinicalNotes);
      setRecommendationText(existingRec.recommendations);
      setRequestedInfo(existingRec.requestedInfo);
      setFollowUpRequired(existingRec.followUpRequired);
      setFollowUpDate(existingRec.followUpDate);
    }
  }, [existingRec?.recommendationId]);

  if (!consultation) {
    return (
      <AppLayout title="Doctor Review">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <p className="text-sm text-slate-700">Consultation not found.</p>
          <Link to="/doctor" className="text-xs font-medium text-teal-700 hover:underline">
            Return to Doctor Dashboard
          </Link>
        </div>
      </AppLayout>
    );
  }

  if (currentUser?.role !== 'doctor' && currentUser?.role !== 'admin') {
    return (
      <AppLayout title="Doctor Review">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-700">
          Only authorized Doctors can submit clinical recommendations.
        </div>
      </AppLayout>
    );
  }

  const alerts = vitals ? evaluateVitalAlerts(vitals) : [];
  const isLockedCompleted =
    consultation.status === 'Completed' && currentUser.role !== 'admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (clinicalNotes.trim().length < 2 || recommendationText.trim().length < 2) {
      setError('Clinical notes and recommendations are required.');
      return;
    }

    setSubmitting(true);
    try {
      await submitDoctorReview({
        consultationId: consultation.consultationId,
        status,
        clinicalNotes,
        recommendations: recommendationText,
        requestedInfo,
        followUpRequired,
        followUpDate,
      });

      addToast({
        type: 'success',
        title: `Consultation marked ${status}`,
        description:
          isOnline && !currentUser.isDemo
            ? 'Clinical notes and recommendations saved to Cloud Firestore.'
            : 'Clinical notes and recommendations saved locally.',
      });
      navigate('/doctor');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title={`Doctor Review · ${consultation.patientName}`}>
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/doctor"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Doctor Queue
        </Link>
        <div className="flex items-center gap-4">
          <ConsultationStatusBadge status={consultation.status} />
          <SyncStatusBadge status={consultation.syncStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Clinical Summary & Vitals */}
        <div className="lg:col-span-5 space-y-4">
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="border-b border-slate-200 pb-3">
              <p className="font-mono-tabular text-xs text-slate-500">
                {consultation.consultationId} · {consultation.patientId}
              </p>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                {consultation.patientName}
              </h2>
              <p className="text-xs text-slate-600">
                {consultation.patientAge} yrs · {patient?.gender || ''} · {consultation.patientVillage}
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-500">Main Complaint</p>
                <p className="font-medium text-slate-900">{consultation.mainComplaint}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Reported Symptoms ({consultation.symptomDuration})</p>
                <p className="text-slate-700 whitespace-pre-wrap">{consultation.symptoms}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Allergies & History</p>
                <p className="text-xs text-red-700 font-medium">
                  Allergies: {patient?.allergies || 'None reported'}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  History: {consultation.existingConditions || patient?.medicalHistory || 'None'}
                </p>
              </div>
              {consultation.additionalNotes && (
                <div>
                  <p className="text-xs font-medium text-slate-500">Health Worker Notes</p>
                  <p className="text-xs text-slate-700">{consultation.additionalNotes}</p>
                </div>
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-700" />
              Vital Signs
            </h3>
            {vitals ? (
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Temperature</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 text-sm">
                    {vitals.temperature} °C
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Blood Pressure</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 text-sm">
                    {vitals.bloodPressure} mmHg
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Heart Rate</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 text-sm">
                    {vitals.heartRate} BPM
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">SpO2</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 text-sm">
                    {vitals.oxygenSaturation}%
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Weight</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 text-sm">
                    {vitals.weight} kg
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Respiratory Rate</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 text-sm">
                    {vitals.respiratoryRate} /min
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No vitals recorded.</p>
            )}

            {alerts.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 space-y-1 text-xs text-red-800">
                <p className="font-semibold flex items-center gap-1.5 text-red-900">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Vital Alerts
                </p>
                {alerts.map((a, i) => (
                  <p key={`${a.field}_${i}`}>• {a.message}</p>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Doctor Clinical Notes & Recommendations Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Stethoscope className="w-4 h-4 text-blue-700" />
            <h2 className="text-base font-semibold text-slate-900">
              Clinical Assessment & Recommendations
            </h2>
          </div>

          {isLockedCompleted && (
            <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
              This consultation is marked Completed and locked from further non-admin edits.
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Consultation Status <span className="text-red-600">*</span>
            </label>
            <select
              disabled={isLockedCompleted}
              value={status}
              onChange={(e) => {
                const nextStatus = e.target.value as ConsultationStatus;
                setStatus(nextStatus);
                if (nextStatus === 'Follow-up Required') {
                  setFollowUpRequired(true);
                }
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
            >
              <option value="Pending">Pending</option>
              <option value="Under Review">Under Review</option>
              <option value="Reviewed">Reviewed</option>
              <option value="Follow-up Required">Follow-up Required</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Clinical Notes <span className="text-red-600">*</span>
            </label>
            <textarea
              rows={3}
              required
              disabled={isLockedCompleted}
              maxLength={3000}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Summarize clinical observations based on reported symptoms and vitals"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Recommendations & Guidance for Health Worker <span className="text-red-600">*</span>
            </label>
            <textarea
              rows={4}
              required
              disabled={isLockedCompleted}
              maxLength={3000}
              value={recommendationText}
              onChange={(e) => setRecommendationText(e.target.value)}
              placeholder="Care instructions, referral guidance, red-flag signs to monitor"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Request Additional Information (Optional)
            </label>
            <input
              type="text"
              disabled={isLockedCompleted}
              maxLength={1000}
              value={requestedInfo}
              onChange={(e) => setRequestedInfo(e.target.value)}
              placeholder="e.g., Repeat temperature and BP after 4 hours"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center p-4 rounded-lg border border-slate-200 bg-slate-50">
            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                disabled={isLockedCompleted}
                checked={followUpRequired}
                onChange={(e) => setFollowUpRequired(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              Follow-up Visit Required
            </label>

            {followUpRequired && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Target Follow-up Date
                </label>
                <input
                  type="date"
                  disabled={isLockedCompleted}
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white font-mono-tabular text-slate-900"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/doctor')}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            {!isLockedCompleted && (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Saving...' : 'Save Review & Recommendations'}
              </button>
            )}
          </div>
        </form>
      </div>
    </AppLayout>
  );
};
