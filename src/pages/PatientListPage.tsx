import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search, UserPlus } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { SyncStatusBadge } from '../components/StatusText';

export const PatientListPage: React.FC = () => {
  const { currentUser, patients } = useApp();
  const [search, setSearch] = useState('');
  const [syncFilter, setSyncFilter] = useState<'ALL' | 'Pending' | 'Synced'>('ALL');

  const scopedPatients =
    currentUser?.role === 'health_worker'
      ? patients.filter((p) => p.createdBy === currentUser.uid)
      : patients;

  const filtered = scopedPatients.filter((p) => {
    const matchesSync =
      syncFilter === 'ALL' ||
      (syncFilter === 'Pending' ? p.syncStatus !== 'Synced' : p.syncStatus === 'Synced');
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.patientId.toLowerCase().includes(q) ||
      p.village.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q);
    return matchesSync && matchesQuery;
  });

  return (
    <AppLayout title="Patient Directory">
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, village..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['ALL', 'Synced', 'Pending'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSyncFilter(f)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  syncFilter === f
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f === 'ALL' ? 'All' : f}
              </button>
            ))}
          </div>
        </div>

        {currentUser?.role !== 'doctor' && (
          <Link
            to="/patients/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            Register New Patient
          </Link>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Cached & Synced Patients ({filtered.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Patient ID</th>
                <th className="py-2.5 px-4">Full Name</th>
                <th className="py-2.5 px-4">Age / Gender</th>
                <th className="py-2.5 px-4">Village & District</th>
                <th className="py-2.5 px-4">Allergies</th>
                <th className="py-2.5 px-4">Sync</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((p) => (
                <tr key={p.patientId} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                    {p.patientId}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{p.name}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 font-mono-tabular">
                    {p.age} yrs · {p.gender}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">
                    {p.village}, {p.district}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 truncate max-w-[160px]">
                    {p.allergies || 'None'}
                  </td>
                  <td className="py-2.5 px-4">
                    <SyncStatusBadge status={p.syncStatus} />
                  </td>
                  <td className="py-2.5 px-4 text-right space-x-3 whitespace-nowrap">
                    <Link
                      to={`/patients/${p.patientId}`}
                      className="text-xs font-medium text-teal-700 hover:underline"
                    >
                      Details
                    </Link>
                    {currentUser?.role !== 'doctor' && (
                      <Link
                        to={`/consultations/new?patientId=${p.patientId}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        Consult
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    No matching patient records found.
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
