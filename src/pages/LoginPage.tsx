import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Cloud,
  Database,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_USERS } from '../data/demoSeed';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const LoginPage: React.FC = () => {
  const {
    currentUser,
    needsOnboarding,
    isOnline,
    signInWithGoogle,
    signInDemoAccount,
    addToast,
  } = useApp();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (currentUser) {
    return <Navigate to="/dashboard" replace />;
  }

  if (needsOnboarding) {
    return <Navigate to="/register" replace />;
  }

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Sign-in could not be completed',
        description:
          err instanceof Error
            ? err.message
            : 'Check popup permissions or use a Demo Sandbox account below.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (uid: string) => {
    setLoading(true);
    try {
      await signInDemoAccount(uid);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center font-bold text-sm">
            +
          </span>
          <span className="text-base font-semibold text-slate-900 whitespace-nowrap">
            Rural Teleconsultation Lite
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              isOnline ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isOnline ? 'Online' : 'Offline Ready'}
          </span>
          <PWAInstallButton variant="compact" />
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Cloud Firebase Login */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Rural Clinic Sign In
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sign in to record patient visits offline, synchronize records to Cloud Firestore, and
              coordinate care with remote physicians.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={loading || !isOnline}
              onClick={handleGoogleLogin}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50 transition-colors"
            >
              <Cloud className="w-4 h-4 shrink-0" />
              {loading ? 'Connecting...' : 'Sign in with Google (Live Cloud)'}
            </button>

            {!isOnline && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                Device is currently offline. Live Google sign-in requires internet, or you can work
                in Local Demo Mode below.
              </p>
            )}

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">New health worker or doctor?</span>
              <Link
                to="/register"
                className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-800"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Controlled Registration
              </Link>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-xs text-slate-600">
            <p className="font-semibold text-slate-800 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
              Medical Safety & Privacy Notice
            </p>
            <p className="leading-relaxed">
              This platform facilitates record transfer between rural health workers and doctors. It
              does not perform automated diagnosis or prescribe medication. Patient consent is
              required prior to storing records.
            </p>
          </div>
        </section>

        {/* Right Column: Fictional Demo Sandbox Accounts */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-700" />
                Demonstration Sandbox Accounts
              </h2>
              <p className="text-xs text-slate-600">
                All accounts, 10 patients, vitals, and consultations below are{' '}
                <strong>fictional demonstration records</strong> stored locally in IndexedDB.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DEMO_USERS.map((user) => {
              const roleIcon =
                user.role === 'admin' ? (
                  <ShieldCheck className="w-4 h-4 text-slate-700 shrink-0" />
                ) : user.role === 'doctor' ? (
                  <Stethoscope className="w-4 h-4 text-blue-700 shrink-0" />
                ) : (
                  <Activity className="w-4 h-4 text-teal-700 shrink-0" />
                );

              const roleLabel =
                user.role === 'admin'
                  ? 'Administrator'
                  : user.role === 'doctor'
                    ? 'Doctor'
                    : 'Health Worker';

              return (
                <button
                  key={user.uid}
                  type="button"
                  disabled={loading}
                  onClick={() => void handleDemoLogin(user.uid)}
                  className="text-left p-4 rounded-lg border border-slate-200 hover:border-teal-600 hover:bg-teal-50/40 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      {roleIcon}
                      {roleLabel}
                    </span>
                    <span className="text-xs font-medium text-teal-700">Enter →</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                  <p className="text-xs text-slate-500 truncate">{user.assignedLocation}</p>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
