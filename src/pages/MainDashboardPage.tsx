import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ClipboardList,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ConsultationStatusBadge, SyncStatusBadge } from '../components/StatusText';

export const MainDashboardPage: React.FC = () => {
  const { currentUser, patients, consultations, syncQueue, recommendations, isOnline, settings } =
    useApp();

  const pendingSyncCount = syncQueue.filter(
    (q) => q.status === 'Pending' || q.status === 'Failed'
  ).length;
  const pendingConsults = consultations.filter(
    (c) => c.status === 'Pending' || c.status === 'Under Review'
  ).length;
  const followUpCount = consultations.filter((c) => c.status === 'Follow-up Required').length;

  const roleWorkspacePath =
    currentUser?.role === 'doctor'
      ? '/doctor'
      : currentUser?.role === 'admin'
        ? '/admin'
        : '/health-worker';

  const roleWorkspaceLabel =
    currentUser?.role === 'doctor'
      ? 'Open Doctor Review Dashboard'
      : currentUser?.role === 'admin'
        ? 'Open Administrator Dashboard'
        : 'Open Health Worker Dashboard';

  return (
    <AppLayout title="Main Dashboard">
      {/* Welcome & Role Workspace Anchor */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-teal-700">
            {currentUser?.assignedLocation} · {isOnline ? 'Connected' : 'Offline Mode'}
          </p>
          <h2 className="text-xl font-bold text-slate-900">Welcome, {currentUser?.name}</h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Manage rural clinic registrations, vitals capture, remote physician reviews, and
            offline-first IndexedDB synchronization.
          </p>
        </div>
        <Link
          to={roleWorkspacePath}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
        >
          {roleWorkspaceLabel}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Core KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Registered Patients</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular">{patients.length}</p>
          <p className="text-xs text-slate-500">Cached locally in IndexedDB</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Active Consultations</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular">{pendingConsults}</p>
          <p className="text-xs text-slate-500">{followUpCount} marked follow-up required</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Doctor Recommendations</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular">
            {recommendations.length}
          </p>
          <p className="text-xs text-slate-500">Clinical notes available offline</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Offline Sync Queue</p>
          <p
            className={`text-2xl font-bold font-mono-tabular ${
              pendingSyncCount > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {pendingSyncCount}
          </p>
          <p className="text-xs text-slate-500">
            {settings.lastSuccessfulSync
              ? `Synced ${new Date(settings.lastSuccessfulSync).toLocaleTimeString()}`
              : 'Ready to synchronize'}
          </p>
        </div>
      </section>

      {/* Role Shortcuts */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {currentUser?.role !== 'doctor' && (
          <Link
            to="/patients/new"
            className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 flex items-start gap-3.5 transition-colors"
          >
            <UserPlus className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Register Patient</h3>
              <p className="text-xs text-slate-600 mt-1">
                Capture demographics, allergies, and consent online or offline.
              </p>
            </div>
          </Link>
        )}

        {currentUser?.role !== 'doctor' && (
          <Link
            to="/consultations/new"
            className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 flex items-start gap-3.5 transition-colors"
          >
            <Activity className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Record Vitals & Symptoms</h3>
              <p className="text-xs text-slate-600 mt-1">
                Create a consultation request with temperature, BP, SpO2, and notes.
              </p>
            </div>
          </Link>
        )}

        <Link
          to="/patients"
          className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 flex items-start gap-3.5 transition-colors"
        >
          <Users className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Patient Directory</h3>
            <p className="text-xs text-slate-600 mt-1">
              Search cached patient records across villages and districts.
            </p>
          </div>
        </Link>

        <Link
          to="/consultations"
          className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 flex items-start gap-3.5 transition-colors"
        >
          <ClipboardList className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Consultation History</h3>
            <p className="text-xs text-slate-600 mt-1">
              Inspect past consultations, vital readings, and physician guidance.
            </p>
          </div>
        </Link>

        {currentUser?.role === 'doctor' && (
          <Link
            to="/doctor"
            className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 flex items-start gap-3.5 transition-colors"
          >
            <Stethoscope className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Doctor Review Queue</h3>
              <p className="text-xs text-slate-600 mt-1">
                Review incoming rural patient cases and issue follow-up instructions.
              </p>
            </div>
          </Link>
        )}

        {currentUser?.role === 'admin' && (
          <Link
            to="/admin"
            className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 flex items-start gap-3.5 transition-colors"
          >
            <ShieldCheck className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">System Administration</h3>
              <p className="text-xs text-slate-600 mt-1">
                Audit staff roles, patient counts, and synchronization logs.
              </p>
            </div>
          </Link>
        )}

        <Link
          to="/sync"
          className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 flex items-start gap-3.5 transition-colors"
        >
          <RefreshCw className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Synchronization Center</h3>
            <p className="text-xs text-slate-600 mt-1">
              Monitor pending offline queue items and test offline simulation.
            </p>
          </div>
        </Link>
      </section>

      {/* Recent Consultations Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Recent Consultations</h3>
          <Link to="/consultations" className="text-xs font-medium text-teal-700 hover:underline">
            View All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">ID</th>
                <th className="py-2.5 px-4">Patient</th>
                <th className="py-2.5 px-4">Complaint</th>
                <th className="py-2.5 px-4">Clinical Status</th>
                <th className="py-2.5 px-4">Sync</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {consultations.slice(0, 5).map((c) => (
                <tr key={c.consultationId} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                    {c.consultationId}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">
                    {c.patientName} · <span className="text-slate-500 font-normal">{c.patientVillage}</span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 truncate max-w-xs">{c.mainComplaint}</td>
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
                      className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap"
                    >
                      {currentUser?.role === 'doctor' ? 'Review' : 'Details'}
                    </Link>
                  </td>
                </tr>
              ))}
              {consultations.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    No consultations recorded yet.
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
