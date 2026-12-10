import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ClipboardList,
  CloudOff,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PWAInstallButton } from './PWAInstallButton';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

export const AppLayout: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => {
  const {
    currentUser,
    isOnline,
    settings,
    syncQueue,
    isSyncing,
    triggerSync,
    updateAppSettings,
    logout,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const pendingCount = syncQueue.filter((q) => q.status === 'Pending' || q.status === 'Failed').length;

  const roleDashboardLink: NavItem =
    currentUser?.role === 'doctor'
      ? { to: '/doctor', label: 'Doctor Queue', icon: <Stethoscope className="w-4 h-4 shrink-0" /> }
      : currentUser?.role === 'admin'
        ? { to: '/admin', label: 'Admin Console', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> }
        : {
            to: '/health-worker',
            label: 'Clinic Desk',
            icon: <Activity className="w-4 h-4 shrink-0" />,
          };

  const navItems: NavItem[] = [
    { to: '/dashboard', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    roleDashboardLink,
    ...(currentUser?.role !== 'doctor'
      ? [
          {
            to: '/patients/new',
            label: 'Register Patient',
            icon: <UserPlus className="w-4 h-4 shrink-0" />,
          },
          {
            to: '/consultations/new',
            label: 'New Consultation',
            icon: <FilePlus2 className="w-4 h-4 shrink-0" />,
          },
        ]
      : []),
    { to: '/patients', label: 'Patients', icon: <Users className="w-4 h-4 shrink-0" /> },
    {
      to: '/consultations',
      label: 'Consultations',
      icon: <ClipboardList className="w-4 h-4 shrink-0" />,
    },
    {
      to: '/sync',
      label: pendingCount > 0 ? `Sync (${pendingCount})` : 'Sync Center',
      icon: <RefreshCw className="w-4 h-4 shrink-0" />,
    },
    { to: '/profile', label: 'Profile', icon: <UserCheck className="w-4 h-4 shrink-0" /> },
    { to: '/settings', label: 'Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const roleLabel =
    currentUser?.role === 'admin'
      ? 'Administrator'
      : currentUser?.role === 'doctor'
        ? 'Doctor'
        : 'Health Worker';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <Link
          to="/dashboard"
          className="flex items-center gap-2.5 text-slate-900 font-semibold text-base tracking-tight whitespace-nowrap"
          onClick={() => setMobileMenuOpen(false)}
        >
          <span className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center font-bold text-sm shrink-0">
            +
          </span>
          <span>RuralTelemed</span>
        </Link>
        <button
          type="button"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {navItems.map((item) => {
          const active = location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3">
        <div className="text-xs space-y-0.5">
          <p className="font-semibold text-slate-900 truncate">{currentUser?.name}</p>
          <p className="text-slate-500 truncate">
            {roleLabel} · {currentUser?.assignedLocation}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (3-zone clean header) */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Offline Simulation / Connectivity Indicator */}
            <button
              type="button"
              onClick={() => void updateAppSettings({ simulatedOffline: !settings.simulatedOffline })}
              title={
                settings.simulatedOffline
                  ? 'Offline simulation enabled — click to restore connectivity'
                  : 'Click to simulate offline mode for field testing'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isOnline
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 shrink-0" />
                  <span>Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 shrink-0" />
                  <span>{settings.simulatedOffline ? 'Offline (Simulated)' : 'Offline'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void triggerSync(false)}
              disabled={isSyncing || !isOnline}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing' : pendingCount > 0 ? `Sync (${pendingCount})` : 'Sync Now'}</span>
            </button>

            <PWAInstallButton variant="compact" />
          </div>
        </header>

        {/* Clear Honest Mode & Offline Banners */}
        {currentUser?.isDemo && (
          <div className="bg-blue-50 border-b border-blue-200 px-4 sm:px-6 py-2 text-xs text-blue-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Demo Sandbox Mode:</strong> Displaying fictional sample patients and accounts.
              Records and sync are stored locally in IndexedDB (not sent to live Cloud Firestore).
            </span>
            <Link to="/login" className="font-medium underline hover:text-blue-700 whitespace-nowrap">
              Switch Account
            </Link>
          </div>
        )}

        {!isOnline && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <CloudOff className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Offline Mode Active:</strong> New patients and consultations are saved safely to
                IndexedDB ({pendingCount} record{pendingCount === 1 ? '' : 's'} queued for sync).
              </span>
            </span>
            <Link to="/sync" className="font-medium underline hover:text-amber-800 whitespace-nowrap">
              View Sync Queue
            </Link>
          </div>
        )}

        {/* Main Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">{children}</main>

        {/* Medical Safety Footer */}
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
            <span>
              Clinical Safety Notice: Record-keeping & teleconsultation coordination only. Not a
              diagnostic tool. In emergencies, seek immediate local hospital care.
            </span>
          </span>
          <span className="font-mono-tabular text-slate-500">
            Last Sync:{' '}
            {settings.lastSuccessfulSync
              ? new Date(settings.lastSuccessfulSync).toLocaleString()
              : 'Not synced yet'}
          </span>
        </footer>
      </div>
    </div>
  );
};
