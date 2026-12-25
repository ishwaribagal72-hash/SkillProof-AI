import React, { useState } from 'react';
import {
  LayoutDashboard,
  User,
  Compass,
  ClipboardCheck,
  Code2,
  ShieldCheck,
  Layers,
  Calculator,
  Sparkles,
  Map,
  FolderGit2,
  FileBadge2,
  QrCode,
  Bell,
  Settings,
  Users,
  BarChart3,
  AlertTriangle,
  TrendingUp,
  FileDown,
  Search,
  BookmarkCheck,
  Building2,
  Menu,
  X,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { BrandMark, UserAvatar } from './ui/Primitives';
import { formatShortDate } from '../lib/api';
import type { AuthUser, NotificationItem } from '../types';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const STUDENT_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'careers', label: 'Career Explorer', icon: Compass },
  { id: 'assessments', label: 'Skill Assessments', icon: ClipboardCheck },
  { id: 'coding', label: 'Coding Challenges', icon: Code2 },
  { id: 'verification', label: 'Skill Verification', icon: ShieldCheck },
  { id: 'competencies', label: 'My Competencies', icon: Layers },
  { id: 'readiness', label: 'Career Readiness', icon: Calculator },
  { id: 'ai-analysis', label: 'AI Skill Analysis', icon: Sparkles },
  { id: 'roadmap', label: 'Learning Roadmap', icon: Map },
  { id: 'projects', label: 'My Projects', icon: FolderGit2 },
  { id: 'portfolio', label: 'Digital Portfolio', icon: FileBadge2 },
  { id: 'qr', label: 'QR Verification', icon: QrCode },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const COLLEGE_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'assessments', label: 'Assessments', icon: ClipboardCheck },
  { id: 'analytics', label: 'Competency Analytics', icon: BarChart3 },
  { id: 'gaps', label: 'Skill Gap Analysis', icon: AlertTriangle },
  { id: 'trends', label: 'Career Trends', icon: TrendingUp },
  { id: 'reports', label: 'Reports', icon: FileDown },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const EMPLOYER_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'candidates', label: 'Find Candidates', icon: Search },
  { id: 'profiles', label: 'Candidate Profiles', icon: Users },
  { id: 'skills', label: 'Verified Skills', icon: ShieldCheck },
  { id: 'shortlisted', label: 'Shortlisted Candidates', icon: BookmarkCheck },
  { id: 'company', label: 'Company Profile', icon: Building2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  user,
  navItems,
  activeView,
  onNavigate,
  onLogout,
  notifications,
  onMarkRead,
  onMarkAllRead,
  isDemo,
  children,
}: {
  user: AuthUser;
  navItems: NavItem[];
  activeView: string;
  onNavigate: (viewId: string) => void;
  onLogout: () => void;
  notifications: NotificationItem[];
  onMarkRead: (id: number) => void;
  onMarkAllRead: () => void;
  isDemo?: boolean;
  children: React.ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const activeNav = navItems.find((n) => n.id === activeView) || navItems[0];
  const roleLabel =
    user.role === 'student'
      ? 'Student Portal'
      : user.role === 'college'
      ? 'College Admin'
      : 'Employer Portal';

  function handleNavClick(id: string) {
    onNavigate(id);
    setDrawerOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-[#0F172A] text-slate-300 border-r border-slate-800 sticky top-0 h-screen no-print">
        <div className="h-16 px-5 flex items-center border-b border-slate-800 shrink-0">
          <BrandMark light size="sm" />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#4338CA] text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0 opacity-90" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'notifications' && unreadCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-indigo-200 tabular-nums shrink-0">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-[#0F172A] text-slate-300 flex flex-col h-full shadow-2xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <BrandMark light size="sm" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#4338CA] text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-800">
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-[#0F172A] rounded-lg hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">{roleLabel}</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400 hidden sm:inline shrink-0" />
              <span className="font-display font-semibold text-[#0F172A] truncate">
                {activeNav?.label}
              </span>
              {isDemo && (
                <span className="hidden md:inline text-xs text-indigo-700 font-medium ml-2 whitespace-nowrap">
                  · Demo Data
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setNotifOpen((o) => !o); setProfileOpen(false); }}
                className="relative p-2 rounded-lg text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#4338CA] text-white font-mono text-[10px] font-semibold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <span className="font-display text-sm font-semibold text-[#0F172A]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="text-xs font-medium text-[#4338CA] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-slate-500">You&apos;re all caught up.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            onMarkRead(n.id);
                            if (n.action_view) onNavigate(n.action_view);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                            !n.is_read ? 'bg-indigo-50/40' : ''
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#0F172A]">{n.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">{formatShortDate(n.created_at)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setProfileOpen((o) => !o); setNotifOpen(false); }}
                className="flex items-center gap-2.5 p-1 pr-2 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <UserAvatar src={user.avatarUrl} name={user.fullName} size="sm" />
                <span className="hidden sm:block text-left min-w-0 max-w-[140px]">
                  <span className="block text-xs font-semibold text-[#0F172A] truncate">{user.fullName}</span>
                  <span className="block text-[11px] text-slate-500 truncate capitalize">{user.role}</span>
                </span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-xl z-40 py-1.5">
                  <button
                    type="button"
                    onClick={() => handleNavClick(user.role === 'student' ? 'profile' : user.role === 'employer' ? 'company' : 'settings')}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Account &amp; Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('settings')}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Settings
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
