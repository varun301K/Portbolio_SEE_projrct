import React from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  FilePlus2,
  RefreshCw,
  Stethoscope,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ConsultationStatusBadge, SyncStatusBadge } from '../components/StatusText';

export const HealthWorkerDashboardPage: React.FC = () => {
  const {
    currentUser,
    patients,
    consultations,
    recommendations,
    syncQueue,
    isOnline,
    isSyncing,
    triggerSync,
  } = useApp();

  const myPatients =
    currentUser?.role === 'admin'
      ? patients
      : patients.filter((p) => p.createdBy === currentUser?.uid);
  const myConsults =
    currentUser?.role === 'admin'
      ? consultations
      : consultations.filter((c) => c.healthWorkerId === currentUser?.uid);

  const pendingConsults = myConsults.filter(
    (c) => c.status === 'Pending' || c.status === 'Under Review' || c.status === 'Follow-up Required'
  ).length;
  const completedConsults = myConsults.filter(
    (c) => c.status === 'Completed' || c.status === 'Reviewed'
  ).length;
  const offlinePendingCount = syncQueue.filter(
    (q) => q.status === 'Pending' || q.status === 'Failed'
  ).length;

  const myRecommendations = recommendations.filter(
    (r) => currentUser?.role === 'admin' || r.healthWorkerId === currentUser?.uid
  );

  return (
    <AppLayout title="Health Worker Dashboard">
      {/* KPI Overview */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Registered Patients</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular">{myPatients.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Total Consultations</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular">{myConsults.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Pending Consultations</p>
          <p className="text-2xl font-bold text-amber-700 font-mono-tabular">{pendingConsults}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Reviewed / Completed</p>
          <p className="text-2xl font-bold text-emerald-700 font-mono-tabular">
            {completedConsults}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Waiting for Sync</p>
          <p
            className={`text-2xl font-bold font-mono-tabular ${
              offlinePendingCount > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {offlinePendingCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Connection Status</p>
          <p
            className={`text-sm font-semibold flex items-center gap-1.5 pt-1 ${
              isOnline ? 'text-emerald-700' : 'text-amber-800'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {isOnline ? 'Online' : 'Offline Mode'}
          </p>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/patients/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            Register New Patient
          </Link>
          <Link
            to="/consultations/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" />
            Create Consultation
          </Link>
          <Link
            to="/patients"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            View Patients
          </Link>
          <Link
            to="/consultations"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <ClipboardList className="w-4 h-4" />
            View Consultation History
          </Link>
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => void triggerSync(false)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-sm font-medium hover:bg-emerald-100 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            Synchronize Data
          </button>
        </div>
      </section>

      {/* Two-Column Split: Doctor Recommendations & Recent Visits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">My Recent Consultations</h2>
            <Link to="/consultations" className="text-xs font-medium text-teal-700 hover:underline">
              Full History
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Patient</th>
                  <th className="py-2.5 px-4">Complaint</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Sync</th>
                  <th className="py-2.5 px-4 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {myConsults.slice(0, 6).map((c) => (
                  <tr key={c.consultationId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{c.patientName}</td>
                    <td className="py-2.5 px-4 text-slate-600 truncate max-w-[180px]">
                      {c.mainComplaint}
                    </td>
                    <td className="py-2.5 px-4">
                      <ConsultationStatusBadge status={c.status} />
                    </td>
                    <td className="py-2.5 px-4">
                      <SyncStatusBadge status={c.syncStatus} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <Link
                        to={`/consultations/${c.consultationId}`}
                        className="text-xs font-medium text-teal-700 hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
                {myConsults.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                      No consultations recorded yet. Create your first consultation above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-blue-700" />
            <h2 className="text-sm font-semibold text-slate-900">Doctor Recommendations</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {myRecommendations.slice(0, 5).map((rec) => {
              const consult = consultations.find((c) => c.consultationId === rec.consultationId);
              return (
                <div key={rec.recommendationId} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {consult?.patientName || rec.patientId}
                    </span>
                    {consult && <ConsultationStatusBadge status={consult.status} />}
                  </div>
                  <p className="text-xs text-slate-500">{rec.doctorName}</p>
                  {rec.clinicalNotes && (
                    <p className="text-xs text-slate-600 line-clamp-1">
                      <span className="font-medium text-slate-700">Notes:</span> {rec.clinicalNotes}
                    </p>
                  )}
                  <p className="text-xs text-slate-800 leading-relaxed line-clamp-2">
                    <span className="font-medium text-teal-800">Recommendation:</span>{' '}
                    {rec.recommendations}
                  </p>
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className={rec.followUpRequired ? 'text-red-700 font-medium' : 'text-slate-500'}>
                      {rec.followUpRequired
                        ? `Follow-up: ${rec.followUpDate || 'Scheduled'}`
                        : 'No follow-up required'}
                    </span>
                    <Link
                      to={`/consultations/${rec.consultationId}`}
                      className="font-medium text-teal-700 hover:underline"
                    >
                      Read Full Note
                    </Link>
                  </div>
                </div>
              );
            })}
            {myRecommendations.length === 0 && (
              <p className="p-6 text-center text-sm text-slate-500">
                Doctor recommendations will appear here once consultations are reviewed.
              </p>
            )}
          </div>
        </section>
      </div>
    </AppLayout>
  );
};
