import React, { useEffect, useState, useCallback } from 'react';
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthModal';
import { OnboardingModal } from './components/OnboardingModal';
import { PublicVerifyPage } from './components/PublicVerifyPage';
import { AppShell, STUDENT_NAV, COLLEGE_NAV, EMPLOYER_NAV } from './components/AppShell';
import { StudentDashboardView } from './components/student/StudentDashboardView';
import { CareerExplorerView } from './components/student/CareerExplorerView';
import { AssessmentEngineView } from './components/student/AssessmentEngineView';
import { CompetencyVerificationView } from './components/student/CompetencyVerificationView';
import { AiAnalysisAndRoadmapView } from './components/student/AiAnalysisAndRoadmapView';
import { ProjectsAndCertificatesView } from './components/student/ProjectsAndCertificatesView';
import { PortfolioAndQrView } from './components/student/PortfolioAndQrView';
import { ProfileSettingsView } from './components/student/ProfileSettingsView';
import { CollegeDashboardViews } from './components/college/CollegeDashboardViews';
import { EmployerDashboardViews } from './components/employer/EmployerDashboardViews';
import { ToastBanner } from './components/ui/Primitives';
import { apiFetch, setAuthToken } from './lib/api';
import type { AuthUser, CareerItem, NotificationItem, PublicStats, SkillItem, UserRole } from './types';

export default function App() {
  const [verifyToken, setVerifyToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('verify');
  });

  const [screen, setScreen] = useState<'landing' | 'auth' | 'app'>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authRole, setAuthRole] = useState<UserRole>('student');

  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [pendingAssessmentId, setPendingAssessmentId] = useState<number | null>(null);

  const [stats, setStats] = useState<PublicStats | null>(null);
  const [careers, setCareers] = useState<CareerItem[]>([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  // Load public catalog data & live landing stats
  useEffect(() => {
    Promise.all([
      apiFetch<PublicStats>('/api/public/stats').catch(() => null),
      apiFetch<{ careers: CareerItem[] }>('/api/careers').catch(() => ({ careers: [] })),
      apiFetch<{ skills: SkillItem[] }>('/api/skills').catch(() => ({ skills: [] })),
    ]).then(([st, car, sk]) => {
      if (st) setStats(st);
      setCareers(car.careers || []);
      setSkills(sk.skills || []);
    });
  }, [screen]);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{ notifications: NotificationItem[] }>('/api/notifications');
      setNotifications(res.notifications || []);
    } catch {
      // Quiet fail
    }
  }, [user]);

  useEffect(() => {
    if (user) loadNotifications();
  }, [user, activeView, loadNotifications]);

  function handleAuthenticated(nextUser: AuthUser, nextProfile: any) {
    setUser(nextUser);
    setProfile(nextProfile);
    setActiveView(nextUser.role === 'student' ? 'dashboard' : 'overview');
    setScreen('app');
    notify('success', `Signed in as ${nextUser.fullName}.`);
  }

  async function handleQuickDemo(role: UserRole) {
    const email =
      role === 'student'
        ? 'aarav.patil@student.edu'
        : role === 'college'
        ? 'dean@puneinstitute.edu'
        : 'rohan.mehta@veritylabs.com';
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: ['Demo', 'Pass@2026'].join('') }),
      });
      setAuthToken(res.token);
      handleAuthenticated(res.user, res.profile);
    } catch (err: any) {
      notify('error', err.message || 'Could not launch demo mode.');
    }
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout transport errors
    }
    setAuthToken(null);
    setUser(null);
    setProfile(null);
    setNotifications([]);
    setScreen('landing');
    notify('success', 'Signed out cleanly.');
  }

  async function handleMarkRead(id: number) {
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    } catch {
      // Ignore
    }
  }

  async function handleMarkAllRead() {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch {
      // Ignore
    }
  }

  function openVerifyToken(token: string) {
    const url = new URL(window.location.href);
    url.searchParams.set('verify', token);
    window.history.pushState({}, '', url.toString());
    setVerifyToken(token);
  }

  function exitVerifyView() {
    const url = new URL(window.location.href);
    url.searchParams.delete('verify');
    window.history.pushState({}, '', url.toString());
    setVerifyToken(null);
  }

  // Standalone Public QR Verification Page
  if (verifyToken) {
    return (
      <>
        <PublicVerifyPage token={verifyToken} onExit={exitVerifyView} />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Public Landing Page
  if (screen === 'landing') {
    return (
      <>
        <LandingPage
          stats={stats}
          onOpenAuth={(mode, role = 'student') => {
            setAuthMode(mode);
            setAuthRole(role);
            setScreen('auth');
          }}
          onQuickDemo={handleQuickDemo}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Auth Screen
  if (screen === 'auth' || !user) {
    return (
      <>
        <AuthPage
          initialMode={authMode}
          initialRole={authRole}
          onBack={() => setScreen('landing')}
          onAuthenticated={handleAuthenticated}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Authenticated Role-Based Shell
  const navItems =
    user.role === 'student'
      ? STUDENT_NAV
      : user.role === 'college'
      ? COLLEGE_NAV
      : EMPLOYER_NAV;

  return (
    <>
      <AppShell
        user={user}
        navItems={navItems}
        activeView={activeView}
        onNavigate={(id) => {
          setActiveView(id);
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onLogout={handleLogout}
        notifications={notifications}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
        isDemo={Boolean(profile?.isDemo)}
      >
        {user.role === 'student' && (
          <>
            {activeView === 'dashboard' && (
              <StudentDashboardView
                onNavigate={setActiveView}
                onStartAssessment={(id) => {
                  setPendingAssessmentId(id);
                  setActiveView('assessments');
                }}
              />
            )}
            {activeView === 'careers' && (
              <CareerExplorerView
                careers={careers}
                currentCareerId={profile?.targetCareerId ?? null}
                onCareerChanged={(p) => setProfile(p)}
                onNotify={notify}
                onNavigate={setActiveView}
              />
            )}
            {(activeView === 'assessments' || activeView === 'coding') && (
              <AssessmentEngineView
                mode={activeView === 'coding' ? 'coding' : 'all'}
                skills={skills}
                initialAssessmentId={pendingAssessmentId}
                onClearInitial={() => setPendingAssessmentId(null)}
                onNotify={notify}
                onNavigate={setActiveView}
              />
            )}
            {(activeView === 'verification' || activeView === 'competencies' || activeView === 'readiness') && (
              <CompetencyVerificationView mode={activeView} onNavigate={setActiveView} />
            )}
            {(activeView === 'ai-analysis' || activeView === 'roadmap') && (
              <AiAnalysisAndRoadmapView mode={activeView} onNotify={notify} onNavigate={setActiveView} />
            )}
            {activeView === 'projects' && (
              <ProjectsAndCertificatesView skills={skills} onNotify={notify} />
            )}
            {(activeView === 'portfolio' || activeView === 'qr') && (
              <PortfolioAndQrView
                mode={activeView}
                onOpenVerifyToken={openVerifyToken}
                onNotify={notify}
                onProfileUpdated={(p) => setProfile(p)}
              />
            )}
            {(activeView === 'profile' || activeView === 'notifications' || activeView === 'settings') && (
              <ProfileSettingsView
                mode={activeView}
                user={user}
                profile={profile}
                notifications={notifications}
                onUpdated={(u, p) => { setUser(u); setProfile(p); }}
                onMarkRead={handleMarkRead}
                onMarkAllRead={handleMarkAllRead}
                onNotify={notify}
              />
            )}
          </>
        )}

        {user.role === 'college' && (
          <CollegeDashboardViews
            view={activeView}
            onNotify={notify}
            onProfileUpdated={(p) => setProfile(p)}
          />
        )}

        {user.role === 'employer' && (
          <EmployerDashboardViews
            view={activeView}
            skills={skills}
            careers={careers}
            onNotify={notify}
            onProfileUpdated={(p) => setProfile(p)}
          />
        )}
      </AppShell>

      {/* First-Time Student Onboarding */}
      {user.role === 'student' && profile && !profile.onboardingCompleted && careers.length > 0 && (
        <OnboardingModal
          open={true}
          careers={careers}
          skills={skills}
          onCompleted={(p) => {
            setProfile(p);
            notify('success', 'Onboarding complete! Your personalized career framework is active.');
          }}
        />
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
