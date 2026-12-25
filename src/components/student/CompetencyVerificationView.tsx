import React, { useEffect, useState } from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { ShieldCheck, FileCheck2, ArrowRight } from 'lucide-react';
import {
  PageHeader,
  LoadingBlock,
  VerificationStatusText,
  GapStatusText,
} from '../ui/Primitives';
import { apiFetch, formatShortDate } from '../../lib/api';

export function CompetencyVerificationView({
  mode,
  onNavigate,
}: {
  mode: 'verification' | 'competencies' | 'readiness';
  onNavigate: (view: string) => void;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch('/api/student/competencies')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load competency records.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode]);

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) {
    return (
      <div className="p-6 bg-white border border-slate-200 rounded-xl text-sm text-red-700">
        {error || 'Competency records unavailable.'}
      </div>
    );
  }

  const { competencies, evidence, readiness } = data;

  // =================== CAREER READINESS VIEW ===================
  if (mode === 'readiness') {
    const radarData = (readiness?.competencies || []).map((c: any) => ({
      skill: c.skillName,
      Required: c.requiredLevel,
      Current: c.studentScore ?? 0,
    }));

    return (
      <div className="space-y-6">
        <PageHeader
          title="Career Readiness Calculator"
          subtitle={
            readiness
              ? `Transparent weighted evaluation for ${readiness.careerTitle} (${readiness.assessedCount} of ${readiness.requiredCount} required competencies assessed).`
              : 'Select a target career goal to calculate weighted readiness.'
          }
          action={
            <button
              type="button"
              onClick={() => onNavigate('ai-analysis')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg whitespace-nowrap"
            >
              Run AI Skill-Gap Report
              <ArrowRight className="h-4 w-4" />
            </button>
          }
        />

        {!readiness ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-sm text-slate-600">No career goal is selected yet.</p>
            <button
              type="button"
              onClick={() => onNavigate('careers')}
              className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-[#4338CA] rounded-lg"
            >
              Choose a Career Goal
            </button>
          </div>
        ) : (
          <>
            {/* Formula Summary Banner */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-4">
                <p className="text-xs font-medium text-slate-500">Weighted Readiness Indicator</p>
                <p className="mt-1 font-mono text-4xl font-bold text-[#0F172A] tabular-nums">
                  {readiness.readinessScore !== null ? `${readiness.readinessScore}%` : 'Not Assessed'}
                </p>
                <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
                  Assessment Coverage: {readiness.assessmentCoveragePct}% ({readiness.assessedWeightSum}/{readiness.totalWeight} weight points)
                </p>
              </div>
              <div className="lg:col-span-8 pt-4 lg:pt-0 lg:pl-8 border-t lg:border-t-0 lg:border-l border-slate-200 space-y-2">
                <p className="font-mono text-xs text-[#312E81] font-medium">{readiness.formulaText}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{readiness.disclaimer}</p>
              </div>
            </div>

            {/* Radar Chart + Comparison Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="font-display text-base font-semibold text-[#0F172A] mb-1">
                  Competency Mapping Radar
                </h2>
                <p className="text-xs text-slate-500 mb-4">Target vs. currently assessed scores (unassessed plotted at 0 for visual reference)</p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#CBD5E1" />
                      <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: '#334155' }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748B' }} />
                      <Radar name="Required" dataKey="Required" stroke="#0F172A" fill="#0F172A" fillOpacity={0.12} />
                      <Radar name="Current" dataKey="Current" stroke="#4338CA" fill="#4338CA" fillOpacity={0.28} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="font-display text-base font-semibold text-[#0F172A]">
                    Weighted Breakdown Table
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="text-left font-medium px-5 py-3">Competency</th>
                        <th className="text-right font-medium px-3 py-3">Weight</th>
                        <th className="text-right font-medium px-3 py-3">Target</th>
                        <th className="text-right font-medium px-3 py-3">Score</th>
                        <th className="text-right font-medium px-3 py-3">Si×Wi/100</th>
                        <th className="text-left font-medium px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {readiness.competencies.map((c: any) => (
                        <tr key={c.skillId} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3 font-medium text-[#0F172A]">{c.skillName}</td>
                          <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600">{c.weight}%</td>
                          <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600">{c.requiredLevel}%</td>
                          <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                            {c.studentScore !== null ? `${c.studentScore}%` : 'Not Assessed'}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-[#4338CA]">
                            {c.weightedContribution !== null ? c.weightedContribution.toFixed(1) : '—'}
                          </td>
                          <td className="px-5 py-3"><GapStatusText status={c.gapStatus} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // =================== VERIFICATION & COMPETENCIES VIEWS ===================
  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'verification' ? 'Skill Verification Engine' : 'My Competencies'}
        subtitle="Self-declared skills are strictly separated from assessed and verified competencies. Every verified skill links directly to evaluation methodology and evidence."
        action={
          <button
            type="button"
            onClick={() => onNavigate('assessments')}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg whitespace-nowrap"
          >
            Add Assessment Evidence
          </button>
        }
      />

      {/* Verification Legend */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div>
          <VerificationStatusText status="self_declared" />
          <p className="text-slate-600 mt-1">Claimed on profile; awaiting evaluation.</p>
        </div>
        <div>
          <VerificationStatusText status="evidence_submitted" />
          <p className="text-slate-600 mt-1">Certificate or project uploaded; no quiz score yet.</p>
        </div>
        <div>
          <VerificationStatusText status="assessed" />
          <p className="text-slate-600 mt-1">Scored via deterministic assessment rubric.</p>
        </div>
        <div>
          <VerificationStatusText status="verified" />
          <p className="text-slate-600 mt-1">60%+ score plus corroborating project or multi-test proof.</p>
        </div>
      </div>

      {/* Competency Records Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {competencies.length === 0 ? (
          <div className="md:col-span-2 p-10 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-500">
            No competency records yet. Complete an assessment to create your first verified skill entry.
          </div>
        ) : (
          competencies.map((c: any) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                    {c.skillName}
                    {c.isDemo && <span className="text-[11px] font-normal text-slate-400 ml-2">Demo</span>}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {c.category} · {c.assessedLevel} · {c.evidenceCount} evidence item(s)
                    {c.lastDifficulty ? ` · ${c.lastDifficulty}` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                    {c.score !== null ? `${c.score}%` : '—'}
                  </p>
                  <VerificationStatusText status={c.verificationStatus} />
                </div>
              </div>

              {c.topicBreakdown && c.topicBreakdown.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] font-semibold text-slate-500">Topic Breakdown</p>
                  {c.topicBreakdown.map((tb: any) => (
                    <div key={tb.topic}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-700">{tb.topic}</span>
                        <span className="font-mono text-slate-600 tabular-nums">{tb.percentage}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#4338CA] rounded-full" style={{ width: `${tb.percentage}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p>{c.methodology}</p>
                  {c.lastAssessedAt && (
                    <p className="text-slate-400 mt-1 tabular-nums">Last assessed: {formatShortDate(c.lastAssessedAt)}</p>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Supporting Evidence Ledger */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">Complete Evidence Trail</h2>
          <p className="text-xs text-slate-500 mt-0.5">Every assessment, coding challenge, debugging run, project, and uploaded certificate.</p>
        </div>
        {evidence.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No evidence items recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {evidence.map((ev: any) => (
              <div key={ev.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <FileCheck2 className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0F172A] truncate">{ev.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ev.skill_name} · <span className="capitalize">{ev.evidence_type}</span> · {ev.verification_label} · {formatShortDate(ev.created_at)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums shrink-0">
                  {ev.score_display || 'Recorded'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
