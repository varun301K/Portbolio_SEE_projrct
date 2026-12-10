import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Activity, AlertTriangle, CheckCircle2, CloudOff } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { evaluateVitalAlerts } from '../types/models';

export const CreateConsultationPage: React.FC = () => {
  const {
    currentUser,
    patients,
    staffDirectory,
    createConsultationWithVitals,
    isOnline,
    addToast,
  } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const scopedPatients =
    currentUser?.role === 'health_worker'
      ? patients.filter((p) => p.createdBy === currentUser.uid)
      : patients;

  const doctors = staffDirectory.filter((s) => s.role === 'doctor');

  const initialPatientId = searchParams.get('patientId') || scopedPatients[0]?.patientId || '';
  const [patientId, setPatientId] = useState(initialPatientId);
  const [doctorId, setDoctorId] = useState('unassigned');

  const [temperature, setTemperature] = useState('37.0');
  const [bloodPressure, setBloodPressure] = useState('120/80');
  const [heartRate, setHeartRate] = useState('78');
  const [oxygenSaturation, setOxygenSaturation] = useState('98');
  const [weight, setWeight] = useState('58');
  const [respiratoryRate, setRespiratoryRate] = useState('16');

  const [mainComplaint, setMainComplaint] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [symptomDuration, setSymptomDuration] = useState('');
  const [existingConditions, setExistingConditions] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const selectedPatient = useMemo(
    () => scopedPatients.find((p) => p.patientId === patientId),
    [scopedPatients, patientId]
  );

  useEffect(() => {
    if (selectedPatient && !existingConditions) {
      setExistingConditions(selectedPatient.medicalHistory || '');
    }
  }, [selectedPatient?.patientId]);

  const liveAlerts = useMemo(() => {
    const t = Number(temperature);
    const hr = Number(heartRate);
    const spo2 = Number(oxygenSaturation);
    const rr = Number(respiratoryRate);
    if (Number.isNaN(t) || Number.isNaN(hr) || Number.isNaN(spo2) || Number.isNaN(rr)) return [];
    return evaluateVitalAlerts({
      temperature: t,
      bloodPressure,
      heartRate: hr,
      oxygenSaturation: spo2,
      respiratoryRate: rr,
    });
  }, [temperature, bloodPressure, heartRate, oxygenSaturation, respiratoryRate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedPatient) {
      setError('Please select a registered patient first.');
      return;
    }

    const tempVal = Number(temperature);
    const hrVal = Number(heartRate);
    const spo2Val = Number(oxygenSaturation);
    const weightVal = Number(weight);
    const rrVal = Number(respiratoryRate);

    if (Number.isNaN(tempVal) || tempVal < 25 || tempVal > 45) {
      setError('Body temperature must be between 25°C and 45°C.');
      return;
    }
    if (!/^\d{2,3}\/\d{2,3}$/.test(bloodPressure.trim())) {
      setError('Blood pressure must be in systolic/diastolic format (e.g., 120/80).');
      return;
    }
    if (Number.isNaN(hrVal) || hrVal < 20 || hrVal > 260) {
      setError('Heart rate must be between 20 and 260 BPM.');
      return;
    }
    if (Number.isNaN(spo2Val) || spo2Val < 40 || spo2Val > 100) {
      setError('Oxygen saturation (SpO2) must be between 40% and 100%.');
      return;
    }
    if (Number.isNaN(weightVal) || weightVal < 0.5 || weightVal > 300) {
      setError('Weight must be between 0.5 kg and 300 kg.');
      return;
    }
    if (Number.isNaN(rrVal) || rrVal < 4 || rrVal > 80) {
      setError('Respiratory rate must be between 4 and 80 breaths/min.');
      return;
    }
    if (mainComplaint.trim().length < 2 || symptoms.trim().length < 2 || !symptomDuration.trim()) {
      setError('Main complaint, symptoms description, and duration are required.');
      return;
    }

    setSubmitting(true);
    try {
      const { consultation } = await createConsultationWithVitals({
        patientId: selectedPatient.patientId,
        doctorId,
        mainComplaint,
        symptoms,
        symptomDuration,
        existingConditions,
        additionalNotes,
        vitals: {
          temperature: tempVal,
          bloodPressure: bloodPressure.trim(),
          heartRate: hrVal,
          oxygenSaturation: spo2Val,
          weight: weightVal,
          respiratoryRate: rrVal,
        },
      });

      addToast({
        type: isOnline ? 'success' : 'warning',
        title: `Consultation created (${consultation.consultationId})`,
        description: isOnline
          ? 'Consultation and vital signs saved and queued for synchronization.'
          : 'Saved locally in IndexedDB while offline. Will sync automatically on reconnect.',
      });
      navigate(`/consultations/${consultation.consultationId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save consultation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title="Create Consultation & Vitals">
      <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        {/* Section 1: Patient & Routing */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <h2 className="text-base font-semibold text-slate-900">1. Patient Information</h2>
            <span className="font-mono-tabular text-xs text-slate-500">
              Recorded: {new Date().toLocaleString()}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Select Registered Patient <span className="text-red-600">*</span>
              </label>
              <select
                value={patientId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setPatientId(nextId);
                  const found = scopedPatients.find((p) => p.patientId === nextId);
                  if (found) setExistingConditions(found.medicalHistory || '');
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">-- Choose Patient --</option>
                {scopedPatients.map((p) => (
                  <option key={p.patientId} value={p.patientId}>
                    {p.name} ({p.patientId} · {p.village})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Assign Remote Doctor
              </label>
              <select
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="unassigned">Open Doctor Queue (Next Available)</option>
                {doctors.map((d) => (
                  <option key={d.uid} value={d.uid}>
                    {d.name} ({d.assignedLocation})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedPatient && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs">
              <div>
                <span className="text-slate-500 block">Patient ID</span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {selectedPatient.patientId}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Name</span>
                <span className="font-semibold text-slate-900">{selectedPatient.name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Age / Gender</span>
                <span className="font-mono-tabular text-slate-900">
                  {selectedPatient.age} yrs · {selectedPatient.gender}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Village</span>
                <span className="text-slate-900">{selectedPatient.village}</span>
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Vital Signs */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Activity className="w-4 h-4 text-teal-700" />
            <h2 className="text-base font-semibold text-slate-900">2. Vital Signs Measurements</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Body Temperature (°C) <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                required
                min={25}
                max={45}
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Blood Pressure (mmHg) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="120/80"
                value={bloodPressure}
                onChange={(e) => setBloodPressure(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Heart Rate (BPM) <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                required
                min={20}
                max={260}
                value={heartRate}
                onChange={(e) => setHeartRate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Oxygen Saturation (SpO2 %) <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                required
                min={40}
                max={100}
                value={oxygenSaturation}
                onChange={(e) => setOxygenSaturation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Weight (kg) <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                required
                min={0.5}
                max={300}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Respiratory Rate (/min) <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                required
                min={4}
                max={80}
                value={respiratoryRate}
                onChange={(e) => setRespiratoryRate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          {/* Non-Diagnostic Measurement Warnings */}
          {liveAlerts.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-2">
              <p className="text-xs font-semibold text-red-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                Out-of-Range Measurement Notice (For Doctor Review — Not a Diagnosis)
              </p>
              <ul className="space-y-1 text-xs text-red-800 list-disc list-inside">
                {liveAlerts.map((a, idx) => (
                  <li key={`${a.field}_${idx}`}>{a.message}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Section 3: Symptoms */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-200 pb-3">
            3. Symptoms & Clinical Context
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Main Complaint <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={mainComplaint}
                onChange={(e) => setMainComplaint(e.target.value)}
                placeholder="e.g., Persistent fever and cough"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Duration of Symptoms <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={symptomDuration}
                onChange={(e) => setSymptomDuration(e.target.value)}
                placeholder="e.g., 3 days"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Symptoms Description <span className="text-red-600">*</span>
            </label>
            <textarea
              rows={3}
              required
              maxLength={2000}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Describe observed symptoms, severity, triggers, and progression"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Existing Medical Conditions
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={existingConditions}
                onChange={(e) => setExistingConditions(e.target.value)}
                placeholder="Known chronic illnesses or ongoing medications"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Additional Notes
              </label>
              <textarea
                rows={2}
                maxLength={2000}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Observations for the reviewing doctor"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/consultations')}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50"
            >
              {isOnline ? <CheckCircle2 className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
              {submitting
                ? 'Saving...'
                : isOnline
                  ? 'Submit Consultation'
                  : 'Save Consultation Offline'}
            </button>
          </div>
        </section>
      </form>
    </AppLayout>
  );
};
