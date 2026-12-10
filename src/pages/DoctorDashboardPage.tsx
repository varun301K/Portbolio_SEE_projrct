import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Search, Stethoscope } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ConsultationStatusBadge } from '../components/StatusText';
import { evaluateVitalAlerts, type ConsultationStatus } from '../types/models';

export const DoctorDashboardPage: React.FC = () => {
  const { currentUser, consultations, vitalSigns } = useApp();
  const [statusFilter, setStatusFilter] = useState<'ALL' | ConsultationStatus>('ALL');
  const [search, setSearch] = useState('');

  const scopedConsultations =
    currentUser?.role === 'admin'
      ? consultations
      : consultations.filter(
          (c) => c.doctorId === currentUser?.uid || c.doctorId === 'unassigned'
        );

  const newRequests = scopedConsultations.filter((c) => c.status === 'Pending').length;
  const pendingReviews = scopedConsultations.filter(
    (c) => c.status === 'Pending' || c.status === 'Under Review'
  ).length;
  const completedCount = scopedConsultations.filter(
    (c) => c.status === 'Completed' || c.status === 'Reviewed'
  ).length;
  const followUpCount = scopedConsultations.filter(
    (c) => c.status === 'Follow-up Required'
  ).length;

  const filtered = scopedConsultations.filter((c) => {
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.patientName.toLowerCase().includes(q) ||
      c.patientVillage.toLowerCase().includes(q) ||
      c.mainComplaint.toLowerCase().includes(q) ||
      c.consultationId.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <AppLayout title="Doctor Dashboard">
      {/* KPI Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">New Consultation Requests</p>
          <p className="text-2xl font-bold text-amber-700 font-mono-tabular">{newRequests}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Pending Reviews</p>
          <p className="text-2xl font-bold text-blue-700 font-mono-tabular">{pendingReviews}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Reviewed / Completed</p>
          <p className="text-2xl font-bold text-emerald-700 font-mono-tabular">{completedCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Follow-up Required</p>
          <p className="text-2xl font-bold text-red-700 font-mono-tabular">{followUpCount}</p>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['ALL', 'Pending', 'Under Review', 'Follow-up Required', 'Reviewed', 'Completed'] as const).map(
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
                {st === 'ALL' ? 'All Cases' : st}
              </button>
            )
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, village, complaint..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>
      </section>

      {/* Consultation Queue Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <Stethoscope className="w-4 h-4 text-teal-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            Assigned Consultation Requests ({filtered.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Patient & Village</th>
                <th className="py-2.5 px-4">Main Complaint</th>
                <th className="py-2.5 px-4">Key Vitals</th>
                <th className="py-2.5 px-4">Recorded</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((c) => {
                const vitals = vitalSigns.find((v) => v.consultationId === c.consultationId);
                const alerts = vitals ? evaluateVitalAlerts(vitals) : [];
                const hasCritical = alerts.some((a) => a.severity === 'critical');

                return (
                  <tr key={c.consultationId} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{c.patientName}</p>
                      <p className="text-xs text-slate-500">
                        {c.patientAge} yrs · {c.patientVillage}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-slate-800 font-medium max-w-xs truncate">
                        {c.mainComplaint}
                      </p>
                      <p className="text-xs text-slate-500">Duration: {c.symptomDuration}</p>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-700">
                      {vitals ? (
                        <div className="space-y-0.5">
                          <p>
                            {vitals.temperature}°C · BP {vitals.bloodPressure} · SpO2{' '}
                            {vitals.oxygenSaturation}%
                          </p>
                          {alerts.length > 0 && (
                            <p
                              className={`inline-flex items-center gap-1 font-sans font-medium ${
                                hasCritical ? 'text-red-700' : 'text-amber-700'
                              }`}
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              {alerts.length} vital warning{alerts.length > 1 ? 's' : ''}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">No vitals attached</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-500">
                      {new Date(c.clientCreatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <ConsultationStatusBadge status={c.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/doctor/review/${c.consultationId}`}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 transition-colors whitespace-nowrap"
                      >
                        Open & Review
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    No consultations match the current filter.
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
