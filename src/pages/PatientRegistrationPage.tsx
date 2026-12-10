import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, UserPlus } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';

export const PatientRegistrationPage: React.FC = () => {
  const { registerPatient, isOnline, addToast } = useApp();
  const navigate = useNavigate();

  const today = new Date().toISOString().slice(0, 10);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [contact, setContact] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [allergies, setAllergies] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedAge = Number(age);
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 130) {
      setError('Age must be between 0 and 130.');
      return;
    }
    if (!village.trim() || !district.trim() || !stateName.trim()) {
      setError('Village, District, and State are required.');
      return;
    }
    if (!consentGiven) {
      setError('Patient informed consent must be confirmed before storing medical records.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await registerPatient({
        name: name.trim(),
        age: parsedAge,
        gender,
        village: village.trim(),
        district: district.trim(),
        state: stateName.trim(),
        contact: contact.trim(),
        emergencyContact: emergencyContact.trim(),
        medicalHistory: medicalHistory.trim() || 'None reported',
        allergies: allergies.trim() || 'None reported',
        consentGiven: true,
      });

      addToast({
        type: isOnline ? 'success' : 'warning',
        title: `Patient registered (${created.patientId})`,
        description: isOnline
          ? 'Saved locally and queued for immediate synchronization.'
          : 'Saved offline in IndexedDB. Will sync automatically when internet returns.',
      });
      navigate(`/patients/${created.patientId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save patient record.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title="Patient Registration">
      <div className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Register New Patient</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Unique Patient ID is generated automatically. Works offline via IndexedDB.
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-slate-500">
            Registration Date: {today}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Patient full name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Age (yrs) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={130}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Gender <span className="text-red-600">*</span>
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Village <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="e.g., Rampur"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                District <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g., Kheda"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                State <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g., Gujarat"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Contact Number (Optional)
              </label>
              <input
                type="tel"
                maxLength={20}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Emergency Contact (Optional)
              </label>
              <input
                type="tel"
                maxLength={20}
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="Family / ASHA emergency number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Medical History
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={medicalHistory}
                onChange={(e) => setMedicalHistory(e.target.value)}
                placeholder="Chronic conditions, past surgeries, ongoing treatments"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Known Allergies
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="Drug, food, or environmental allergies (or 'None reported')"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 p-4 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              <strong className="text-slate-900 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                Patient Consent Confirmation:
              </strong>{' '}
              The patient (or guardian) has been informed and consents to storing their demographic
              and health information locally and sharing it securely with an authorized remote doctor
              for teleconsultation.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/patients')}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50"
            >
              {isOnline ? <CheckCircle2 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {submitting ? 'Saving...' : isOnline ? 'Register & Sync Patient' : 'Save Patient Offline'}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
};
