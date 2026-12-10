import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ConsultationStatusBadge, SyncStatusBadge } from '../components/StatusText';
import type { ConsultationStatus } from '../types/models';

export const ConsultationHistoryPage: React.FC = () => {
  const { currentUser, consultations, recommendations } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ConsultationStatus>('ALL');

  const scoped =
    currentUser?.role === 'health_worker'
      ? consultations.filter((c) => c.healthWorkerId === currentUser.uid)
      : currentUser?.role === 'doctor'
        ? consultations.filter(
            (c) => c.doctorId === currentUser.uid || c.doctorId === 'unassigned'
          )
        : consultations;

  const filtered = scoped.filter((c) => {
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.patientName.toLowerCase().includes(q) ||
      c.consultationId.toLowerCase().includes(q) ||
      c.mainComplaint.toLowerCase().includes(q) ||
      c.patientVillage.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <AppLayout title="Consultation History">
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['ALL', 'Pending', 'Under Review', 'Reviewed', 'Follow-up Required', 'Completed'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All' : st}
              </button>
            )
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, ID, complaint..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
          {currentUser?.role !== 'doctor' && (
            <Link
              to="/consultations/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" />
              New
            </Link>
          )}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Consultation ID</th>
                <th className="py-2.5 px-4">Patient</th>
                <th className="py-2.5 px-4">Complaint</th>
                <th className="py-2.5 px-4">Recorded</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Sync</th>
                <th className="py-2.5 px-4">Doctor Note</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((c) => {
                const hasRec = recommendations.some((r) => r.consultationId === c.consultationId);
                return (
                  <tr key={c.consultationId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                      {c.consultationId}
                    </td>
                    <td className="py-2.5 px-4">
                      <p className="font-medium text-slate-900">{c.patientName}</p>
                      <p className="text-xs text-slate-500">
                        {c.patientAge}y · {c.patientVillage}
                      </p>
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 max-w-xs truncate">
                      {c.mainComplaint}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-500">
                      {new Date(c.clientCreatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-4">
                      <ConsultationStatusBadge status={c.status} />
                    </td>
                    <td className="py-2.5 px-4">
                      <SyncStatusBadge status={c.syncStatus} />
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">
                      {hasRec ? 'Available' : 'Awaiting review'}
                    </td>
                    <td className="py-2.5 px-4 text-right space-x-3 whitespace-nowrap">
                      <Link
                        to={`/consultations/${c.consultationId}`}
                        className="text-xs font-medium text-teal-700 hover:underline"
                      >
                        Details
                      </Link>
                      {(currentUser?.role === 'doctor' || currentUser?.role === 'admin') && (
                        <Link
                          to={`/doctor/review/${c.consultationId}`}
                          className="text-xs font-medium text-blue-700 hover:underline"
                        >
                          Review
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                    No consultations match your criteria.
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
