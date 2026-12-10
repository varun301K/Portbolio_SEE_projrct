import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Save, UserCheck } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useApp } from '../context/AppContext';

export const ProfilePage: React.FC = () => {
  const { currentUser, updateUserProfile, logout, addToast } = useApp();
  const [name, setName] = useState(currentUser?.name || '');
  const [assignedLocation, setAssignedLocation] = useState(
    currentUser?.assignedLocation || ''
  );
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  if (!currentUser) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || assignedLocation.trim().length < 2) {
      addToast({ type: 'error', title: 'Name and location are required.' });
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile({ name, assignedLocation });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Profile update failed',
        description: err instanceof Error ? err.message : 'Unable to save changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="User Profile">
      <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-teal-700 text-white flex items-center justify-center font-semibold">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">{currentUser.name}</h2>
              <p className="text-xs text-slate-500">
                {currentUser.role.replace('_', ' ')} ·{' '}
                {currentUser.isDemo ? 'Demo Sandbox Account' : 'Verified Firebase Account'}
              </p>
            </div>
          </div>
          <span className="font-mono-tabular text-xs text-slate-400">{currentUser.uid}</span>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Email</label>
            <input
              type="text"
              disabled
              value={currentUser.email}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Assigned Health Center / Location
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={assignedLocation}
              onChange={(e) => setAssignedLocation(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-red-700 text-sm font-medium hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
};
