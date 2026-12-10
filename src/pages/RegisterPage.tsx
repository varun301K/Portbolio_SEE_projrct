import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const RegisterPage: React.FC = () => {
  const {
    currentUser,
    firebaseUser,
    needsOnboarding,
    completeRegistration,
    registerDemoAccount,
    signInWithGoogle,
    addToast,
  } = useApp();

  const [name, setName] = useState(firebaseUser?.displayName || '');
  const [email, setEmail] = useState(firebaseUser?.email || '');
  const [role, setRole] = useState<'health_worker' | 'doctor'>('health_worker');
  const [assignedLocation, setAssignedLocation] = useState('');
  const [mode, setMode] = useState<'cloud' | 'demo'>(firebaseUser ? 'cloud' : 'demo');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  if (currentUser && !needsOnboarding) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (assignedLocation.trim().length < 2) {
      setError('Assigned clinic, village, or hospital location is required.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'cloud') {
        if (!firebaseUser) {
          await signInWithGoogle();
          setSubmitting(false);
          return;
        }
        await completeRegistration({
          name: name.trim(),
          role,
          assignedLocation: assignedLocation.trim(),
        });
      } else {
        if (!email.trim() || !email.includes('@')) {
          setError('Please enter a valid demonstration email address.');
          setSubmitting(false);
          return;
        }
        await registerDemoAccount({
          name: name.trim(),
          email: email.trim(),
          role,
          assignedLocation: assignedLocation.trim(),
        });
      }
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete registration.';
      setError(msg);
      addToast({ type: 'error', title: 'Registration failed', description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
          <span className="text-xs font-medium text-slate-500">Controlled Account Creation</span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-slate-900">Register Clinical Staff Account</h1>
          <p className="text-sm text-slate-600">
            Create a Health Worker or Doctor profile. Administrator privileges cannot be
            self-assigned during registration.
          </p>
        </div>

        {!firebaseUser && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('demo')}
              className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-colors ${
                mode === 'demo'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Demo Sandbox Account
            </button>
            <button
              type="button"
              onClick={() => setMode('cloud')}
              className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-colors ${
                mode === 'cloud'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live Firebase (Google Auth)
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Full Name <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Meera Joshi"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {mode === 'demo' && !firebaseUser && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Email Address (Demo Label) <span className="text-red-600">*</span>
              </label>
              <input
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g., meera.anm@ruraltelemed.example"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Clinical Role <span className="text-red-600">*</span>
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'health_worker' | 'doctor')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="health_worker">Health Worker (ANM / CHO / ASHA Coordinator)</option>
              <option value="doctor">Remote Doctor (PHC / District Hub)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Assigned Health Center / Location <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={assignedLocation}
              onChange={(e) => setAssignedLocation(e.target.value)}
              placeholder="e.g., Wardha Sub-Center, Maharashtra"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-start gap-2.5 text-xs text-slate-600">
            <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <span>
              Security Policy: Administrator accounts are provisioned strictly by existing system
              administrators and enforced by Firestore Security Rules.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50 transition-colors"
          >
            <UserCheck className="w-4 h-4" />
            {submitting
              ? 'Creating Profile...'
              : mode === 'cloud' && !firebaseUser
                ? 'Continue with Google Sign-In'
                : 'Complete Registration'}
          </button>
        </form>
      </div>
    </div>
  );
};
