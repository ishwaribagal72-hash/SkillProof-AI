import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Search, BookmarkCheck, Bookmark, ArrowLeft, ExternalLink } from 'lucide-react';
import { PageHeader, LoadingBlock, UserAvatar, VerificationStatusText } from '../ui/Primitives';
import { apiFetch, safeExternalUrl } from '../../lib/api';
import type { CareerItem, PublicPortfolio, SkillItem } from '../../types';

export function EmployerDashboardViews({
  view,
  skills,
  careers,
  onNotify,
  onProfileUpdated,
}: {
  view: string;
  skills: SkillItem[];
  careers: CareerItem[];
  onNotify: (type: 'success' | 'error', message: string) => void;
  onProfileUpdated: (profile: any) => void;
}) {
  const [overview, setOverview] = useState<any>(null);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [shortlist, setShortlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('all');
  const [careerFilter, setCareerFilter] = useState('all');

  const [selectedPortfolio, setSelectedPortfolio] = useState<{ portfolio: PublicPortfolio; shortlist: any } | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [noteInput, setNoteInput] = useState('');

  // Company profile form
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [companySize, setCompanySize] = useState('');
  const [website, setWebsite] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const [ov, candRes, slRes] = await Promise.all([
        apiFetch('/api/employer/overview'),
        apiFetch(`/api/employer/candidates?q=${encodeURIComponent(search)}&skill=${encodeURIComponent(skillFilter)}&career=${encodeURIComponent(careerFilter)}`),
        apiFetch('/api/employer/shortlist'),
      ]);
      setOverview(ov);
      setCandidates(candRes.candidates || []);
      setShortlist(slRes.shortlist || []);
      if (ov.employer) {
        setCompanyName(ov.employer.companyName || '');
        setIndustry(ov.employer.industry || '');
        setCompanySize(ov.employer.companySize || '');
        setWebsite(ov.employer.website || '');
        setLocation(ov.employer.location || '');
        setDescription(ov.employer.description || '');
      }
    } catch (err: any) {
      onNotify('error', err.message || 'Could not load employer dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setSelectedPortfolio(null);
    loadAll();
  }, [view, skillFilter, careerFilter]);

  async function runFilterSearch(e?: React.FormEvent) {
    e?.preventDefault();
    try {
      const candRes = await apiFetch(
        `/api/employer/candidates?q=${encodeURIComponent(search)}&skill=${encodeURIComponent(skillFilter)}&career=${encodeURIComponent(careerFilter)}`
      );
      setCandidates(candRes.candidates || []);
    } catch (err: any) {
      onNotify('error', err.message);
    }
  }

  async function openCandidate(studentId: number) {
    try {
      const res = await apiFetch(`/api/employer/candidates/${studentId}`);
      setSelectedPortfolio(res);
      setNoteInput(res.shortlist?.notes || '');
    } catch (err: any) {
      onNotify('error', err.message || 'Could not open candidate portfolio.');
    }
  }

  async function toggleShortlist(studentId: number, currentStatus: string | null, notes?: string) {
    try {
      if (currentStatus && !notes) {
        await apiFetch(`/api/employer/shortlist/${studentId}`, { method: 'DELETE' });
        onNotify('success', 'Candidate removed from shortlist.');
      } else {
        await apiFetch('/api/employer/shortlist', {
          method: 'POST',
          body: JSON.stringify({ studentId, status: 'shortlisted', notes: notes || '' }),
        });
        onNotify('success', 'Candidate shortlisted based on verified portfolio evidence.');
      }
      await loadAll();
      if (selectedPortfolio && selectedPortfolio.portfolio.id === studentId) {
        const refreshed = await apiFetch(`/api/employer/candidates/${studentId}`);
        setSelectedPortfolio(refreshed);
      }
    } catch (err: any) {
      onNotify('error', err.message);
    }
  }

  async function saveCompany(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/employer/profile', {
        method: 'PUT',
        body: JSON.stringify({ companyName, industry, companySize, website, location, description }),
      });
      onProfileUpdated(res.profile);
      onNotify('success', 'Company profile saved.');
    } catch (err: any) {
      onNotify('error', err.message);
    }
  }

  if (loading || !overview) return <LoadingBlock rows={6} />;

  // Candidate Detail Portfolio Viewer
  if (selectedPortfolio) {
    const p = selectedPortfolio.portfolio;
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSelectedPortfolio(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Candidate List
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200">
            <div className="flex items-start gap-4">
              <UserAvatar src={p.avatarUrl} name={p.fullName} size="xl" />
              <div>
                <p className="text-xs font-semibold text-[#4338CA]">{p.targetCareerTitle}</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-[#0F172A]">{p.fullName}</h1>
                <p className="text-xs text-slate-500 mt-1">
                  {p.collegeName} · {p.branch} · Class of {p.graduationYear}
                </p>
                <p className="text-sm text-slate-700 mt-2 max-w-2xl">{p.bio}</p>
              </div>
            </div>

            <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
              <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {p.readiness?.readinessScore !== null && p.readiness?.readinessScore !== undefined ? `${p.readiness.readinessScore}%` : '—'}
              </p>
              <p className="text-xs text-slate-500">Readiness Indicator</p>
              <button
                type="button"
                onClick={() => toggleShortlist(p.id, selectedPortfolio.shortlist?.status ?? null, noteInput)}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg"
              >
                <BookmarkCheck className="h-3.5 w-3.5" />
                {selectedPortfolio.shortlist ? 'Update Shortlist Note' : 'Shortlist Candidate'}
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Private recruiter note (saved only for your company)..."
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A] mb-3">Verified Competency Evidence</h2>
            <div className="divide-y divide-slate-100 border-y border-slate-200">
              {p.competencies.map((c) => (
                <div key={c.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">{c.skillName}</p>
                    <p className="text-xs text-slate-500">{c.methodology}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <VerificationStatusText status={c.verificationStatus} />
                    <span className="font-mono text-sm font-semibold tabular-nums">
                      {c.score !== null ? `${c.score}%` : '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A] mb-3">Project Submissions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {p.projects.map((proj) => {
                const gh = safeExternalUrl(proj.githubUrl);
                return (
                  <div key={proj.id} className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#0F172A]">{proj.title}</h3>
                      {gh && (
                        <a href={gh} target="_blank" rel="noreferrer" className="text-xs text-[#4338CA] hover:underline inline-flex items-center gap-1 shrink-0">
                          Repo <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{proj.description}</p>
                    <p className="text-[11px] text-slate-500 mt-2">{proj.skills.join(' · ')}</p>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Student private contact email and draft notes are withheld until mutual contact permission.
          </p>
        </div>
      </div>
    );
  }

  if (view === 'company' || view === 'settings') {
    return (
      <div className="space-y-6">
        <PageHeader title="Company Profile" subtitle="Manage how your organization appears when shortlisting candidates." />
        <form onSubmit={saveCompany} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-2xl space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
            <input type="text" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Industry</label>
              <input type="text" value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company Size</label>
              <input type="text" value={companySize} onChange={(e) => setCompanySize(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Website</label>
              <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">About Company</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="pt-2 flex justify-end">
            <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4338CA] rounded-lg">Save Company Profile</button>
          </div>
        </form>
      </div>
    );
  }

  if (view === 'shortlisted') {
    return (
      <div className="space-y-6">
        <PageHeader title="Shortlisted Candidates" subtitle="Saved profiles selected from verified practical portfolios." />
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {shortlist.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-500">No candidates shortlisted yet.</p>
          ) : (
            shortlist.map((sc) => (
              <div key={sc.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <UserAvatar src={sc.avatar_url} name={sc.full_name} size="md" />
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{sc.full_name}</p>
                    <p className="text-xs text-slate-500">{sc.target_career_title} · {sc.branch} · {sc.verifiedCount} verified skills</p>
                    {sc.notes && <p className="text-xs text-slate-600 mt-1 italic">Note: {sc.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                    {sc.readinessScore !== null ? `${sc.readinessScore}%` : '—'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openCandidate(sc.student_id)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F172A] rounded-lg"
                  >
                    Open Portfolio
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleShortlist(sc.student_id, sc.status)}
                    className="text-xs text-red-700 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Overview / Find Candidates / Profiles / Verified Skills
  const compared = candidates.filter((c) => compareIds.includes(c.studentId));

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          view === 'overview'
            ? overview.employer?.companyName || 'Employer Dashboard'
            : view === 'skills'
            ? 'Verified Skill Supply'
            : 'Discover Verified Candidates'
        }
        subtitle="Showing strictly students who opted into public portfolio visibility and employer discovery. Private student records are excluded."
      />

      {view === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-medium">Discoverable Public Talent</p>
            <p className="mt-2 font-mono text-3xl font-bold text-[#0F172A] tabular-nums">
              {overview.metrics.discoverableCandidates}
            </p>
            <p className="mt-1 text-xs text-slate-500">Opted-in student portfolios</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-medium">Verified Skill Records</p>
            <p className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
              {overview.metrics.verifiedSkillRecords}
            </p>
            <p className="mt-1 text-xs text-slate-500">Evidence-backed competencies</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-medium">Shortlisted Candidates</p>
            <p className="mt-2 font-mono text-3xl font-bold text-[#4338CA] tabular-nums">
              {overview.metrics.shortlistedCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Saved for hiring review</p>
          </div>
        </div>
      )}

      {(view === 'overview' || view === 'skills') && overview.skillSupply?.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#0F172A] mb-4">Available Assessed Skill Supply</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.skillSupply} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="skill" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="avg_score" name="Avg Score %" fill="#4338CA" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <form onSubmit={runFilterSearch} className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by candidate name, college, branch, or skill..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          />
        </div>
        <div className="md:col-span-3">
          <select value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)} className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg">
            <option value="all">All Skills</option>
            {skills.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
        <div className="md:col-span-3">
          <select value={careerFilter} onChange={(e) => setCareerFilter(e.target.value)} className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg">
            <option value="all">All Target Careers</option>
            {careers.map((c) => <option key={c.id} value={c.title}>{c.title}</option>)}
          </select>
        </div>
      </form>

      {/* Side-by-Side Comparison Panel */}
      {compared.length >= 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-semibold text-[#0F172A]">Side-by-Side Candidate Comparison</h3>
            <button type="button" onClick={() => setCompareIds([])} className="text-xs text-slate-500 hover:text-[#0F172A]">Clear</button>
          </div>
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="text-left py-2 pr-4">Candidate</th>
                <th className="text-left py-2 px-3">Career Goal</th>
                <th className="text-right py-2 px-3">Readiness</th>
                <th className="text-right py-2 px-3">Verified Skills</th>
                <th className="text-left py-2 pl-3">Top Assessed Scores</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {compared.map((c) => (
                <tr key={c.studentId}>
                  <td className="py-2.5 pr-4 font-semibold text-[#0F172A]">{c.fullName}</td>
                  <td className="py-2.5 px-3 text-slate-600">{c.targetCareerTitle}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">{c.readinessScore !== null ? `${c.readinessScore}%` : '—'}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">{c.verifiedCount}</td>
                  <td className="py-2.5 pl-3 text-slate-700">
                    {c.competencies.slice(0, 4).map((sk: any) => `${sk.skill_name}: ${sk.score}%`).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Candidate Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {candidates.length === 0 ? (
          <div className="md:col-span-2 p-10 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-500">
            No discoverable candidates match your filters.
          </div>
        ) : (
          candidates.map((c) => {
            const isCompared = compareIds.includes(c.studentId);
            return (
              <div key={c.studentId} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <UserAvatar src={c.avatarUrl} name={c.fullName} size="lg" />
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-[#0F172A] truncate">
                        {c.fullName}
                        {c.isDemo && <span className="text-[11px] font-normal text-slate-400 ml-2">Demo</span>}
                      </h3>
                      <p className="text-xs font-medium text-[#4338CA]">{c.targetCareerTitle}</p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{c.branch} · Class of {c.graduationYear}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                      {c.readinessScore !== null ? `${c.readinessScore}%` : '—'}
                    </p>
                    <p className="text-[11px] text-slate-500">{c.verifiedCount} verified</p>
                  </div>
                </div>

                <div className="text-xs text-slate-600">
                  {c.competencies.slice(0, 4).map((sk: any) => `${sk.skill_name} (${sk.score}%)`).join(' · ')}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isCompared}
                      onChange={() =>
                        setCompareIds((prev) =>
                          prev.includes(c.studentId) ? prev.filter((id) => id !== c.studentId) : [...prev.slice(-2), c.studentId]
                        )
                      }
                      className="accent-[#4338CA]"
                    />
                    Compare
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleShortlist(c.studentId, c.shortlistStatus)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                        c.shortlistStatus
                          ? 'bg-indigo-50 border-[#4338CA] text-[#312E81]'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {c.shortlistStatus ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                      {c.shortlistStatus ? 'Shortlisted' : 'Shortlist'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openCandidate(c.studentId)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg"
                    >
                      View Portfolio
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
