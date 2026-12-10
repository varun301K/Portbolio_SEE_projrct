import React, { useState } from 'react';
import { RefreshCw, RotateCcw, Save } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const SettingsPage: React.FC = () => {
  const {
    currentUser,
    settings,
    updateAppSettings,
    resetDemoSandbox,
    addToast,
  } = useApp();

  const [clinicName, setClinicName] = useState(settings.clinicName);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleSaveClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateAppSettings({ clinicName: clinicName.trim() || 'Sub-Center Primary Health Unit' });
    addToast({ type: 'success', title: 'Settings saved locally' });
  };

  return (
    <AppLayout title="Settings">
      <div className="max-w-3xl space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-200 pb-3">
            Offline & Synchronization Preferences
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900">Automatic Sync on Reconnect</p>
              <p className="text-xs text-slate-500">
                Automatically upload pending IndexedDB records when internet connectivity returns.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoSyncOnReconnect}
              onClick={() =>
                void updateAppSettings({ autoSyncOnReconnect: !settings.autoSyncOnReconnect })
              }
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                settings.autoSyncOnReconnect
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              {settings.autoSyncOnReconnect ? 'Enabled' : 'Manual Only'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div>
              <p className="text-sm font-medium text-slate-900">Simulate Offline Environment</p>
              <p className="text-xs text-slate-500">
                Force offline queuing even when the device has network access for field testing.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.simulatedOffline}
              onClick={() =>
                void updateAppSettings({ simulatedOffline: !settings.simulatedOffline })
              }
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                settings.simulatedOffline
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              {settings.simulatedOffline ? 'Simulated Offline' : 'Normal Connectivity'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div>
              <p className="text-sm font-medium text-slate-900">Low-Bandwidth Optimization</p>
              <p className="text-xs text-slate-500">
                Prioritize text-only compact payloads and minimize background Firestore queries.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.lowBandwidthMode}
              onClick={() =>
                void updateAppSettings({ lowBandwidthMode: !settings.lowBandwidthMode })
              }
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                settings.lowBandwidthMode
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              {settings.lowBandwidthMode ? 'Enabled' : 'Standard'}
            </button>
          </div>
        </section>

        <form
          onSubmit={handleSaveClinic}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-200 pb-3">
            Facility & PWA Installation
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Local Clinic / Sub-Center Label
            </label>
            <input
              type="text"
              maxLength={120}
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <PWAInstallButton variant="full" />
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800"
            >
              <Save className="w-4 h-4" />
              Save Facility Label
            </button>
          </div>
        </form>

        {currentUser?.isDemo && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-slate-700" />
                Reset Demonstration Dataset
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Restore the 10 fictional patients, 5 demo accounts, and sample consultations in
                IndexedDB.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          </section>
        )}
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Demo Sandbox?"
        description="This will clear any locally added demo patients and consultations in IndexedDB and restore the initial 10 fictional demonstration records."
        confirmLabel="Reset Demo Data"
        danger
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={async () => {
          setConfirmResetOpen(false);
          await resetDemoSandbox();
        }}
      />
    </AppLayout>
  );
};
