import React, { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { PageHeader } from '../ui/Primitives';
import { apiFetch, formatShortDate } from '../../lib/api';
import type { AuthUser, NotificationItem } from '../../types';

export function ProfileSettingsView({
  mode,
  user,
  profile,
  notifications,
  onUpdated,
  onMarkRead,
  onMarkAllRead,
  onNotify,
}: {
  mode: 'profile' | 'notifications' | 'settings';
  user: AuthUser;
  profile: any;
  notifications: NotificationItem[];
  onUpdated: (user: AuthUser, profile: any) => void;
  onMarkRead: (id: number) => void;
  onMarkAllRead: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [fullName, setFullName] = useState(user.fullName);
  const [collegeName, setCollegeName] = useState(profile?.collegeName || '');
  const [university, setUniversity] = useState(profile?.university || '');
  const [branch, setBranch] = useState(profile?.branch || '');
  const [academicYear, setAcademicYear] = useState(profile?.academicYear || '');
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [learningGoals, setLearningGoals] = useState(profile?.learningGoals || '');
  const [achievementsText, setAchievementsText] = useState((profile?.achievements || []).join('\n'));
  const [githubUrl, setGithubUrl] = useState(profile?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedinUrl || '');
  const [discoverable, setDiscoverable] = useState(Boolean(profile?.discoverable));
  const [portfolioPublic, setPortfolioPublic] = useState(Boolean(profile?.portfolioPublic));
  const [saving, setSaving] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          collegeName,
          university,
          branch,
          academicYear,
          graduationYear,
          headline,
          bio,
          learningGoals,
          achievements: achievementsText.split('\n').map((s: string) => s.trim()).filter(Boolean),
          githubUrl,
          linkedinUrl,
          discoverable,
          portfolioPublic,
        }),
      });
      onUpdated(res.user, res.profile);
      onNotify('success', 'Profile and visibility settings saved.');
    } catch (err: any) {
      onNotify('error', err.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  }

  if (mode === 'notifications') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Notifications"
          subtitle="Stay informed about assigned assessments, evaluation scores, AI reports, and employer activity."
          action={
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </button>
          }
        />
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              <Bell className="h-7 w-7 text-slate-300 mx-auto mb-2" />
              No notifications yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => onMarkRead(n.id)}
                className={`p-5 cursor-pointer hover:bg-slate-50 transition-colors ${!n.is_read ? 'bg-indigo-50/40' : ''}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{n.title}</p>
                    <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-500 tabular-nums">{formatShortDate(n.created_at)}</p>
                    <p className={`text-[11px] font-medium mt-0.5 ${!n.is_read ? 'text-[#4338CA]' : 'text-slate-400'}`}>
                      {!n.is_read ? 'Unread' : 'Read'}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'settings' ? 'Account & Privacy Settings' : 'My Profile'}
        subtitle={
          profile?.profileCompletion
            ? `Profile Completion: ${profile.profileCompletion.percentage}%${profile.profileCompletion.missing?.length ? ` · Missing: ${profile.profileCompletion.missing.join(', ')}` : ' · Complete'}`
            : 'Manage your academic details, public portfolio bio, and visibility controls.'
        }
      />

      <form onSubmit={saveProfile} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 max-w-4xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email (read-only)</label>
            <input type="email" readOnly value={user.email} className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">College Name</label>
            <input type="text" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">University</label>
            <input type="text" value={university} onChange={(e) => setUniversity(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Branch</label>
            <input type="text" value={branch} onChange={(e) => setBranch(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Academic Year</label>
              <input type="text" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Graduation Year</label>
              <input type="text" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Portfolio Headline</label>
            <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Bio / Career Objective</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Learning Goals</label>
            <textarea rows={2} value={learningGoals} onChange={(e) => setLearningGoals(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Selected Achievements (one per line)</label>
            <textarea rows={3} value={achievementsText} onChange={(e) => setAchievementsText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GitHub URL</label>
              <input type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">LinkedIn URL</label>
              <input type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#0F172A]">Public Portfolio Visibility</p>
              <p className="text-xs text-slate-500">Allow anyone with your unique QR verification link to view your public portfolio.</p>
            </div>
            <input type="checkbox" checked={portfolioPublic} onChange={(e) => setPortfolioPublic(e.target.checked)} className="h-4 w-4 accent-[#4338CA]" />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#0F172A]">Employer Discovery Opt-In</p>
              <p className="text-xs text-slate-500">Appear in recruiter search results filtered by verified skills.</p>
            </div>
            <input type="checkbox" checked={discoverable} onChange={(e) => setDiscoverable(e.target.checked)} className="h-4 w-4 accent-[#4338CA]" />
          </label>
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
