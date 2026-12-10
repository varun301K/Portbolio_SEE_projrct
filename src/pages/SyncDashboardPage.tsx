import React from 'react';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';
import { SyncStatusBadge } from '../components/StatusText';

export const SyncDashboardPage: React.FC = () => {
  const {
    currentUser,
    isOnline,
    navigatorOnline,
    settings,
    syncQueue,
    syncLogs,
    isSyncing,
    triggerSync,
    updateAppSettings,
  } = useApp();

  const pendingItems = syncQueue.filter((q) => q.status === 'Pending' || q.status === 'Failed');

  return (
    <AppLayout title="Synchronization Dashboard">
      {/* Sync Controls & Connection Summary */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500">Effective Connectivity</p>
          <p
            className={`text-lg font-bold flex items-center gap-2 ${
              isOnline ? 'text-emerald-700' : 'text-amber-800'
            }`}
          >
            {isOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
            {isOnline ? 'Online' : settings.simulatedOffline ? 'Offline (Simulated)' : 'Offline'}
          </p>
          <p className="text-xs text-slate-500">
            Browser network: {navigatorOnline ? 'Connected' : 'Disconnected'} · Mode:{' '}
            {currentUser?.isDemo ? 'Local Demo Sandbox' : 'Cloud Firestore'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500">Pending Upload Queue</p>
          <p
            className={`text-2xl font-bold font-mono-tabular ${
              pendingItems.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {pendingItems.length}
          </p>
          <p className="text-xs text-slate-500">
            Last successful sync:{' '}
            {settings.lastSuccessfulSync
              ? new Date(settings.lastSuccessfulSync).toLocaleString()
              : 'Not synced yet'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Simulate Offline Mode</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.simulatedOffline}
              onClick={() =>
                void updateAppSettings({ simulatedOffline: !settings.simulatedOffline })
              }
              className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
                settings.simulatedOffline
                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                  : 'bg-slate-100 border-slate-300 text-slate-700'
              }`}
            >
              {settings.simulatedOffline ? 'Disconnect Active' : 'Connect (Normal)'}
            </button>
          </div>

          <button
            type="button"
            disabled={isSyncing || !isOnline}
            onClick={() => void triggerSync(false)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Synchronizing...' : 'SYNC NOW'}
          </button>
        </div>
      </section>

      {/* Pending Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Queued Local Records ({syncQueue.length})
          </h2>
          <span className="text-xs text-slate-500">Stored safely in IndexedDB</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Record Type</th>
                <th className="py-2.5 px-4">Record ID</th>
                <th className="py-2.5 px-4">Operation</th>
                <th className="py-2.5 px-4">Attempts</th>
                <th className="py-2.5 px-4">Queued At</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {syncQueue.map((item) => (
                <tr key={item.queueId} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-800">
                    {item.recordType}
                  </td>
                  <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                    {item.recordId}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">{item.operation}</td>
                  <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                    {item.attempts}
                  </td>
                  <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-500">
                    {new Date(item.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4">
                    <SyncStatusBadge status={item.status} />
                  </td>
                  <td className="py-2.5 px-4 text-xs text-red-700 max-w-xs truncate">
                    {item.errorMessage || '—'}
                  </td>
                </tr>
              ))}
              {syncQueue.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    All local records are synchronized. Queue is empty.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Logs */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Recent Synchronization Logs ({syncLogs.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Time</th>
                <th className="py-2.5 px-4">Type</th>
                <th className="py-2.5 px-4">Record ID</th>
                <th className="py-2.5 px-4">Result</th>
                <th className="py-2.5 px-4">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {syncLogs.slice(0, 20).map((log) => (
                <tr key={log.logId} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-500">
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
                    {log.errorMessage || 'Synchronized'}
                  </td>
                </tr>
              ))}
              {syncLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                    No sync logs recorded yet.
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
