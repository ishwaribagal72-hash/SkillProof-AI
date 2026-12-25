import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { ArrowRight, Calendar, ClipboardCheck, Sparkles } from 'lucide-react';
import { PageHeader, LoadingBlock, VerificationStatusText } from '../ui/Primitives';
import { apiFetch, formatShortDate } from '../../lib/api';

export function StudentDashboardView({
  onNavigate,
  onStartAssessment,
}: {
  onNavigate: (view: string) => void;
  onStartAssessment: (assessmentId: number) => void;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch('/api/student/dashboard')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) {
    return (
      <div className="p-6 bg-white border border-slate-200 rounded-xl text-sm text-red-700">
        {error || 'Dashboard unavailable.'}
      </div>
    );
  }

  const { student, metrics, skillOverview, performanceTrend, assignedAssessments, upcomingChallenges, recentActivity, latestAiInsight, isDemo } = data;
  const chartSkills = (skillOverview || []).filter((s: any) => s.score !== null);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back`}
        subtitle={`${student?.branch || 'Engineering Student'} · Target Career: ${student?.targetCareerTitle || 'Not selected'}${isDemo ? ' · Demonstration records clearly marked' : ''}`}
        action={
          <button
            type="button"
            onClick={() => onNavigate('assessments')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg transition-colors whitespace-nowrap"
          >
            Take Assessment
            <ArrowRight className="h-4 w-4" />
          </button>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Career Readiness Indicator</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {metrics.readinessScore !== null ? `${metrics.readinessScore}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {metrics.assessmentCoveragePct}% of target weights assessed
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Verified / Assessed Skills</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {metrics.verifiedSkillsCount} <span className="text-base font-normal text-slate-400">/ {metrics.assessedSkillsCount}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Evidence-backed competencies</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Assessments Completed</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {metrics.completedAssessmentsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {metrics.pendingAssessmentsCount} remaining in catalog
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Profile &amp; Projects</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {metrics.profileCompletionPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {metrics.projectsCount} projects · {metrics.roadmapProgressPct}% roadmap done
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">Assessed Skill Overview</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Scores derived from evaluated rubrics{isDemo ? ' · Demo data included' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('competencies')}
              className="text-xs font-medium text-[#4338CA] hover:underline whitespace-nowrap"
            >
              View Breakdown
            </button>
          </div>
          {chartSkills.length === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-center text-sm text-slate-500">
              <ClipboardCheck className="h-7 w-7 text-slate-300 mb-2" />
              Complete your first skill assessment to populate this chart.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSkills} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="skillName" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val: any) => [`${val}%`, 'Score']}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  />
                  <Bar dataKey="score" fill="#4338CA" radius={[6, 6, 0, 0]} maxBarSize={52} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">Assessment Score History</h2>
              <p className="text-xs text-slate-500 mt-0.5">Chronological evaluation trend</p>
            </div>
          </div>
          {performanceTrend.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500 text-center">
              No assessment attempts recorded yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={performanceTrend} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val: any) => [`${val}%`, 'Result']}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  />
                  <Line type="monotone" dataKey="percentage" stroke="#0F172A" strokeWidth={2.2} dot={{ r: 4, fill: '#4338CA' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Competency List + AI Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">Competency Status Ledger</h2>
            <button
              type="button"
              onClick={() => onNavigate('verification')}
              className="text-xs font-medium text-[#4338CA] hover:underline"
            >
              Methodology
            </button>
          </div>
          {skillOverview.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No skills recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {skillOverview.map((s: any) => (
                <div key={s.skillId} className="px-6 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0F172A] truncate">
                      {s.skillName}
                      {s.isDemo && <span className="text-[11px] text-slate-400 ml-2">Demo</span>}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {s.category} · {s.evidenceCount} evidence item(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-5 shrink-0">
                    <VerificationStatusText status={s.verificationStatus} />
                    <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums w-12 text-right">
                      {s.score !== null ? `${s.score}%` : '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Latest AI Insight Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#4338CA]" />
                <h2 className="font-display text-base font-semibold text-[#0F172A]">AI Skill-Gap Insight</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ai-analysis')}
                className="text-xs font-medium text-[#4338CA] hover:underline"
              >
                {latestAiInsight ? 'Open Report' : 'Generate'}
              </button>
            </div>
            {latestAiInsight ? (
              <div>
                <p className="text-sm text-slate-700 leading-relaxed line-clamp-4">{latestAiInsight.overallAnalysis}</p>
                <p className="mt-3 text-xs text-slate-500 tabular-nums">
                  Generated {formatShortDate(latestAiInsight.generatedAt)}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Generate a grounded Gemini AI analysis using your actual assessment scores and target career weights to uncover priority gaps and weekly goals.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('ai-analysis')}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg"
                >
                  Generate AI Report
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Assigned / Upcoming */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-[#0F172A] mb-3">
              {assignedAssessments.length > 0 ? 'Assigned by College' : 'Recommended Next Challenges'}
            </h2>
            <div className="space-y-3">
              {(assignedAssessments.length > 0 ? assignedAssessments : upcomingChallenges).slice(0, 3).map((item: any) => {
                const aId = item.assessment_id ?? item.id;
                return (
                  <div key={`${aId}-${item.id}`} className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span>{item.skill_name}</span>
                        <span>·</span>
                        <span>{item.difficulty}</span>
                        {item.due_date && (
                          <>
                            <span>·</span>
                            <Calendar className="h-3 w-3 inline" />
                            <span>Due {item.due_date}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartAssessment(aId)}
                      className="text-xs font-semibold text-[#4338CA] hover:underline whitespace-nowrap shrink-0"
                    >
                      {item.completed ? 'Retake' : 'Start'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-display text-base font-semibold text-[#0F172A] mb-4">Recent Evidence &amp; Activity</h2>
        {recentActivity.length === 0 ? (
          <p className="text-sm text-slate-500">No recent activity yet. Take an assessment or submit a project to get started.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentActivity.map((ev: any) => (
              <div key={ev.id} className="py-3 border-b border-slate-100">
                <p className="text-sm font-medium text-[#0F172A] truncate">{ev.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {ev.skill_name} · {ev.verification_label} · {formatShortDate(ev.created_at)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
