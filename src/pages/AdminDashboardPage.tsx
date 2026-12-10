import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, ShieldCheck, Users, ClipboardList, Activity } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ConsultationStatusBadge, SyncStatusBadge } from '../components/StatusText';
import type { UserRole } from '../types/models';

export const AdminDashboardPage: React.FC = () => {
  const {
    currentUser,
    users,
    patients,
    consultations,
    syncQueue,
    syncLogs,
    adminUpdateUserRole,
    addToast,
  } = useApp();

  const [tab, setTab] = useState<'users' | 'patients' | 'consultations' | 'sync'>('users');
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  if (currentUser?.role !== 'admin') {
    return (
      <AppLayout title="Administrator Console">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-700">
          Administrator privileges are required to view system management controls.
        </div>
      </AppLayout>
    );
  }

  const pendingSyncs = syncQueue.filter((q) => q.status === 'Pending' || q.status === 'Failed').length;

  const handleRoleChange = async (uid: string, role: UserRole, isActive: boolean) => {
    setUpdatingUid(uid);
    try {
      await adminUpdateUserRole(uid, role, isActive);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Role update failed',
        description: err instanceof Error ? err.message : 'Unable to update user.',
      });
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <AppLayout title="Administrator Dashboard">
      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">System Users</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular">{users.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Registered Patients</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular">{patients.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Total Consultations</p>
          <p className="text-2xl font-bold text-slate-900 font-mono-tabular">
            {consultations.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Pending / Failed Syncs</p>
          <p
            className={`text-2xl font-bold font-mono-tabular ${
              pendingSyncs > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {pendingSyncs}
          </p>
        </div>
      </section>

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            tab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Users ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('patients')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            tab === 'patients'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Patients ({patients.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('consultations')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            tab === 'consultations'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          Consultations ({consultations.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('sync')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            tab === 'sync' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Sync & Activity ({syncLogs.length})
        </button>
      </div>

      {/* Tab Content */}
      {tab === 'users' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">User Role Management</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Location</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{u.name}</td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">{u.email}</td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">{u.assignedLocation}</td>
                    <td className="py-2.5 px-4">
                      <select
                        disabled={updatingUid === u.uid || u.uid === currentUser.uid}
                        value={u.role}
                        onChange={(e) =>
                          void handleRoleChange(u.uid, e.target.value as UserRole, u.isActive)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 disabled:opacity-60"
                      >
                        <option value="health_worker">Health Worker</option>
                        <option value="doctor">Doctor</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        disabled={updatingUid === u.uid || u.uid === currentUser.uid}
                        onClick={() => void handleRoleChange(u.uid, u.role, !u.isActive)}
                        className={`text-xs font-medium px-2.5 py-1 rounded-md border ${
                          u.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        } disabled:opacity-60`}
                      >
                        {u.isActive ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'patients' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Registered Patients</h2>
            <Link to="/patients" className="text-xs font-medium text-teal-700 hover:underline">
              Open Directory
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Patient ID</th>
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Village / District</th>
                  <th className="py-2.5 px-4">Registered</th>
                  <th className="py-2.5 px-4">Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {patients.map((p) => (
                  <tr key={p.patientId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                      <Link to={`/patients/${p.patientId}`} className="text-teal-700 hover:underline">
                        {p.patientId}
                      </Link>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      {p.name} ({p.age}y, {p.gender})
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">
                      {p.village}, {p.district}, {p.state}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-500">
                      {p.registrationDate}
                    </td>
                    <td className="py-2.5 px-4">
                      <SyncStatusBadge status={p.syncStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'consultations' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">All Consultations Monitor</h2>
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
                  <th className="py-2.5 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {consultations.map((c) => (
                  <tr key={c.consultationId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                      {c.consultationId}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{c.patientName}</td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 max-w-xs truncate">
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
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'sync' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-700" />
              System Activity & Synchronization Logs
            </h2>
            <Link to="/sync" className="text-xs font-medium text-teal-700 hover:underline">
              Open Sync Center
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Record Type</th>
                  <th className="py-2.5 px-4">Record ID</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {syncLogs.map((log) => (
                  <tr key={log.logId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                      {new Date(log.lastSyncTime).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700">{log.recordType}</td>
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                      {log.recordId}
                    </td>
                    <td className="py-2.5 px-4">
                      <SyncStatusBadge status={log.syncStatus} />
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">
                      {log.errorMessage || 'Completed cleanly'}
                    </td>
                  </tr>
                ))}
                {syncLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                      No synchronization activity logged yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AppLayout>
  );
};
