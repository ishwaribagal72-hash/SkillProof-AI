import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Plus, FileDown, Search, UserPlus, Calendar } from 'lucide-react';
import { PageHeader, LoadingBlock, Modal, UserAvatar } from '../ui/Primitives';
import { apiFetch, getAuthToken } from '../../lib/api';

const PIE_COLORS = ['#0F172A', '#4338CA', '#6D28D9', '#2563EB', '#0D9488', '#D97706'];

export function CollegeDashboardViews({
  view,
  onNotify,
  onProfileUpdated,
}: {
  view: string;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onProfileUpdated: (profile: any) => void;
}) {
  const [overview, setOverview] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [assessData, setAssessData] = useState<{ catalog: any[]; assignments: any[] }>({ catalog: [], assignments: [] });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('All');

  // Modals
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [sName, setSName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sBranch, setSBranch] = useState('Computer Engineering');
  const [sYear, setSYear] = useState('Third Year (TE)');
  const [sGrad, setSGrad] = useState('2027');
  const [sPass, setSPass] = useState('');

  const [assignOpen, setAssignOpen] = useState(false);
  const [aAssessmentId, setAAssessmentId] = useState<number>(1);
  const [aBranch, setABranch] = useState('All');
  const [aDue, setADue] = useState('2027-02-01');
  const [aNotes, setANotes] = useState('');

  // College Settings
  const [collegeName, setCollegeName] = useState('');
  const [university, setUniversity] = useState('');
  const [city, setCity] = useState('');
  const [website, setWebsite] = useState('');
  const [accreditation, setAccreditation] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const [ov, st, as] = await Promise.all([
        apiFetch('/api/college/overview'),
        apiFetch(`/api/college/students?branch=${encodeURIComponent(branchFilter)}&q=${encodeURIComponent(search)}`),
        apiFetch('/api/college/assessments'),
      ]);
      setOverview(ov);
      setStudents(st.students || []);
      setAssessData(as);
      if (as.catalog?.length && !aAssessmentId) setAAssessmentId(as.catalog[0].id);
      if (ov.college) {
        setCollegeName(ov.college.collegeName || '');
        setUniversity(ov.college.university || '');
        setCity(ov.college.city || '');
        setWebsite(ov.college.website || '');
        setAccreditation(ov.college.accreditation || '');
      }
    } catch (err: any) {
      onNotify('error', err.message || 'Could not load college dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [view, branchFilter]);

  async function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const st = await apiFetch(`/api/college/students?branch=${encodeURIComponent(branchFilter)}&q=${encodeURIComponent(search)}`);
      setStudents(st.students || []);
    } catch (err: any) {
      onNotify('error', err.message);
    }
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/college/students', {
        method: 'POST',
        body: JSON.stringify({
          fullName: sName,
          email: sEmail,
          branch: sBranch,
          academicYear: sYear,
          graduationYear: sGrad,
          tempPassword: sPass,
        }),
      });
      setAddStudentOpen(false);
      setSName(''); setSEmail(''); setSPass('');
      onNotify('success', 'Student account added to your institution cohort.');
      await loadAll();
    } catch (err: any) {
      onNotify('error', err.message || 'Could not add student.');
    }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/college/assessments/assign', {
        method: 'POST',
        body: JSON.stringify({
          assessmentId: aAssessmentId,
          branchFilter: aBranch,
          dueDate: aDue,
          notes: aNotes,
        }),
      });
      setAssignOpen(false);
      setANotes('');
      onNotify('success', `Assessment assigned. Notified ${res.notifiedStudents} student(s).`);
      await loadAll();
    } catch (err: any) {
      onNotify('error', err.message || 'Could not assign assessment.');
    }
  }

  async function handleExportCsv() {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/college/reports/csv', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Export failed.');
      const text = await res.text();
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'skillproof-institutional-report.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify('success', 'Institutional CSV report downloaded.');
    } catch (err: any) {
      onNotify('error', err.message || 'Could not export CSV.');
    }
  }

  async function saveCollegeSettings(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/college/profile', {
        method: 'PUT',
        body: JSON.stringify({ collegeName, university, city, website, accreditation }),
      });
      onProfileUpdated(res.profile);
      onNotify('success', 'Institution profile updated.');
    } catch (err: any) {
      onNotify('error', err.message || 'Could not save college profile.');
    }
  }

  if (loading || !overview) return <LoadingBlock rows={6} />;

  const { college, metrics, averageSkillScores, commonSkillGaps, branchDistribution, careerTrends } = overview;

  if (view === 'settings') {
    return (
      <div className="space-y-6">
        <PageHeader title="Institution Settings" subtitle="Update authorized college details displayed across student cohorts and reports." />
        <form onSubmit={saveCollegeSettings} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-2xl space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">College Name</label>
            <input type="text" required value={collegeName} onChange={(e) => setCollegeName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">University</label>
            <input type="text" value={university} onChange={(e) => setUniversity(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Accreditation</label>
              <input type="text" value={accreditation} onChange={(e) => setAccreditation(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Website</label>
            <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="pt-3 flex justify-end">
            <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4338CA] rounded-lg">Save Settings</button>
          </div>
        </form>
      </div>
    );
  }

  if (view === 'students') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Student Management"
          subtitle={`Authorized student roster for ${college?.collegeName}.`}
          action={
            <button
              type="button"
              onClick={() => setAddStudentOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg whitespace-nowrap"
            >
              <UserPlus className="h-4 w-4" />
              Add Student
            </button>
          }
        />

        <div className="flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, email, or career..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </form>
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          >
            <option value="All">All Branches</option>
            {(college?.departments || ['Computer Engineering', 'Information Technology', 'AI & Data Science', 'Electronics & Telecom']).map((b: string) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="text-left font-medium px-6 py-3">Student</th>
                  <th className="text-left font-medium px-4 py-3">Branch</th>
                  <th className="text-left font-medium px-4 py-3">Target Career</th>
                  <th className="text-right font-medium px-4 py-3">Readiness</th>
                  <th className="text-right font-medium px-4 py-3">Verified Skills</th>
                  <th className="text-right font-medium px-6 py-3">Assessments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.studentId} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar src={s.avatarUrl} name={s.fullName} size="sm" />
                        <div>
                          <p className="font-medium text-[#0F172A]">{s.fullName}</p>
                          <p className="text-xs text-slate-500">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 text-xs">{s.branch} · {s.academicYear}</td>
                    <td className="px-4 py-3.5 text-slate-700 text-xs">{s.targetCareer}</td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums">
                      {s.readinessScore !== null ? `${s.readinessScore}%` : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-emerald-700">{s.verifiedSkills}</td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums text-slate-600">{s.completedAssessments}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Modal open={addStudentOpen} onClose={() => setAddStudentOpen(false)} title="Add Student to Cohort">
          <form onSubmit={handleAddStudent} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input type="text" required value={sName} onChange={(e) => setSName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input type="email" required value={sEmail} onChange={(e) => setSEmail(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Temporary Password</label>
                <input type="password" required minLength={8} value={sPass} onChange={(e) => setSPass(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Branch</label>
                <select value={sBranch} onChange={(e) => setSBranch(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option>Computer Engineering</option>
                  <option>Information Technology</option>
                  <option>AI &amp; Data Science</option>
                  <option>Electronics &amp; Telecom</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
                  <input type="text" required value={sYear} onChange={(e) => setSYear(e.target.value)} className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Grad</label>
                  <input type="text" required value={sGrad} onChange={(e) => setSGrad(e.target.value)} className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddStudentOpen(false)} className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-[#4338CA] rounded-lg">Create Student</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (view === 'assessments') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Assessment Programs"
          subtitle="Assign practical benchmarks across departments and monitor completion rates."
          action={
            <button
              type="button"
              onClick={() => setAssignOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Assign Assessment
            </button>
          }
        />

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">Active Assignments</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {assessData.assignments.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No assessments assigned yet.</p>
            ) : (
              assessData.assignments.map((a) => (
                <div key={a.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{a.assessment_title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                      <span>{a.skill_name} · {a.difficulty}</span>
                      <span>·</span>
                      <span>Target: {a.branch_filter}</span>
                      <span>·</span>
                      <Calendar className="h-3 w-3 inline" />
                      <span>Due {a.due_date}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                      {a.completed_students} completed
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign Assessment to Students">
          <form onSubmit={handleAssign} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Select Assessment</label>
              <select
                value={aAssessmentId}
                onChange={(e) => setAAssessmentId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {assessData.catalog.map((c) => (
                  <option key={c.id} value={c.id}>{c.title} ({c.skill_name} · {c.difficulty})</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Department / Branch</label>
                <select value={aBranch} onChange={(e) => setABranch(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="All">All Branches</option>
                  <option>Computer Engineering</option>
                  <option>Information Technology</option>
                  <option>AI &amp; Data Science</option>
                  <option>Electronics &amp; Telecom</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                <input type="date" required value={aDue} onChange={(e) => setADue(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Instructions / Notes</label>
              <textarea rows={2} value={aNotes} onChange={(e) => setANotes(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAssignOpen(false)} className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-[#4338CA] rounded-lg">Assign &amp; Notify</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // Overview, Analytics, Gaps, Trends, Reports
  return (
    <div className="space-y-6">
      <PageHeader
        title={
          view === 'analytics'
            ? 'Competency Analytics'
            : view === 'gaps'
            ? 'Common Skill Gap Analysis'
            : view === 'trends'
            ? 'Career Readiness Trends'
            : view === 'reports'
            ? 'Institutional Reports'
            : `${college?.collegeName || 'College Dashboard'}`
        }
        subtitle={`${college?.university || ''} · Scoped strictly to authorized institutional data`}
        action={
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg whitespace-nowrap"
          >
            <FileDown className="h-4 w-4" />
            Export CSV Report
          </button>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Registered Students</p>
          <p className="mt-2 font-mono text-3xl font-bold text-[#0F172A] tabular-nums">{metrics.totalStudents}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">{metrics.activeStudents} active ({metrics.participationPct}%)</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Evaluated Submissions</p>
          <p className="mt-2 font-mono text-3xl font-bold text-[#0F172A] tabular-nums">{metrics.completedAssessments}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">{metrics.assignedPrograms} assigned programs</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Avg Readiness Indicator</p>
          <p className="mt-2 font-mono text-3xl font-bold text-[#4338CA] tabular-nums">{metrics.avgReadiness}%</p>
          <p className="mt-1 text-xs text-slate-500">Across assessed cohorts</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Verified Competencies</p>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">{metrics.verifiedCompetencies}</p>
          <p className="mt-1 text-xs text-slate-500">Backed by multi-source proof</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#0F172A] mb-1">Average Skill Performance</h2>
          <p className="text-xs text-slate-500 mb-4">Computed directly from stored assessment records</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={averageSkillScores} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="skill" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val: any) => [`${val}%`, 'Average']} />
                <Bar dataKey="avgScore" fill="#4338CA" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#0F172A] mb-1">Career Interest Distribution</h2>
          <p className="text-xs text-slate-500 mb-4">Target goals selected by enrolled students</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={careerTrends} dataKey="count" nameKey="career" cx="50%" cy="50%" innerRadius={50} outerRadius={86} paddingAngle={2}>
                  {careerTrends.map((_: any, i: number) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Branch Breakdown + Common Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">Branch-wise Performance</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="text-left font-medium px-6 py-3">Department</th>
                <th className="text-right font-medium px-4 py-3">Students</th>
                <th className="text-right font-medium px-6 py-3">Avg Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {branchDistribution.map((b: any) => (
                <tr key={b.branch}>
                  <td className="px-6 py-3 font-medium text-[#0F172A]">{b.branch}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">{b.studentCount}</td>
                  <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums text-[#0F172A]">{b.avgScore}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">Identified Common Skill Gaps</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {commonSkillGaps.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">All assessed skills average above target thresholds.</p>
            ) : (
              commonSkillGaps.map((g: any) => (
                <div key={g.skill} className="px-6 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">{g.skill}</p>
                    <p className="text-xs text-slate-500">{g.gapCount} student(s) below 65% benchmark</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-amber-700 tabular-nums">{g.avgScore}% avg</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
