import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FilePlus2, ShieldCheck } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ConsultationStatusBadge, SyncStatusBadge } from '../components/StatusText';

export const PatientDetailsPage: React.FC = () => {
  const { patientId } = useParams<{ patientId: string }>();
  const { currentUser, patients, consultations } = useApp();

  const patient = patients.find((p) => p.patientId === patientId);

  if (!patient) {
    return (
      <AppLayout title="Patient Details">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <p className="text-sm text-slate-700">Patient record not found in local cache.</p>
          <Link to="/patients" className="text-xs font-medium text-teal-700 hover:underline">
            Return to Patient Directory
          </Link>
        </div>
      </AppLayout>
    );
  }

  const patientConsultations = consultations.filter((c) => c.patientId === patient.patientId);

  return (
    <AppLayout title={`Patient · ${patient.name}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/patients"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Patients
        </Link>

        {currentUser?.role !== 'doctor' && (
          <Link
            to={`/consultations/new?patientId=${patient.patientId}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
          >
            <FilePlus2 className="w-4 h-4" />
            Create Consultation
          </Link>
        )}
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="font-mono-tabular text-xs text-slate-500">{patient.patientId}</p>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">{patient.name}</h2>
            <p className="text-sm text-slate-600">
              {patient.age} years · {patient.gender} · {patient.village}, {patient.district},{' '}
              {patient.state}
            </p>
          </div>
          <SyncStatusBadge status={patient.syncStatus} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Contact Number</p>
              <p className="text-slate-900 font-mono-tabular mt-0.5">
                {patient.contact || 'Not provided'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Emergency Contact</p>
              <p className="text-slate-900 font-mono-tabular mt-0.5">
                {patient.emergencyContact || 'Not provided'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Registration & Consent</p>
              <p className="text-slate-700 text-xs mt-0.5 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                Registered {patient.registrationDate} · Consent recorded (
                {new Date(patient.consentDate).toLocaleDateString()})
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Medical History</p>
              <p className="text-slate-800 mt-0.5 whitespace-pre-wrap">
                {patient.medicalHistory || 'None reported'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Known Allergies</p>
              <p className="text-red-700 font-medium mt-0.5">
                {patient.allergies || 'None reported'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Consultation History ({patientConsultations.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Main Complaint</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Sync</th>
                <th className="py-2.5 px-4 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {patientConsultations.map((c) => (
                <tr key={c.consultationId} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                    {new Date(c.clientCreatedAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-slate-900 font-medium">{c.mainComplaint}</td>
                  <td className="py-2.5 px-4">
                    <ConsultationStatusBadge status={c.status} />
                  </td>
                  <td className="py-2.5 px-4">
                    <SyncStatusBadge status={c.syncStatus} />
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <Link
                      to={
                        currentUser?.role === 'doctor'
                          ? `/doctor/review/${c.consultationId}`
                          : `/consultations/${c.consultationId}`
                      }
                      className="text-xs font-medium text-teal-700 hover:underline"
                    >
                      View Record
                    </Link>
                  </td>
                </tr>
              ))}
              {patientConsultations.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                    No consultations recorded for this patient yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AppLayout>
  );
};
