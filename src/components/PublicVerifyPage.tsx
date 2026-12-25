import React, { useEffect, useState } from 'react';
import { ShieldCheck, ExternalLink, Lock, ArrowLeft, FileCheck2 } from 'lucide-react';
import { BrandMark, UserAvatar, VerificationStatusText, LoadingBlock } from './ui/Primitives';
import { apiFetch, formatShortDate, safeExternalUrl } from '../lib/api';
import type { PublicPortfolio } from '../types';

export function PublicVerifyPage({
  token,
  onExit,
}: {
  token: string;
  onExit: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    verifiedAt: string;
    viewCount: number;
    visibilityStatus: string;
    portfolio: PublicPortfolio;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiFetch(`/api/verify/${encodeURIComponent(token)}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Verification record could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <BrandMark />
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to SkillProof AI
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 sm:px-8 py-10">
        {loading && <LoadingBlock rows={6} />}

        {!loading && error && (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-lg mx-auto">
            <Lock className="h-10 w-10 text-slate-400 mx-auto" />
            <h1 className="mt-4 font-display text-xl font-bold text-[#0F172A]">Verification Unavailable</h1>
            <p className="mt-2 text-sm text-slate-600">{error}</p>
            <button
              type="button"
              onClick={onExit}
              className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F172A] rounded-lg"
            >
              Go Home
            </button>
          </div>
        )}

        {!loading && data && data.portfolio && (
          <div className="space-y-8">
            {/* Verification Header Banner */}
            <div className="bg-[#0F172A] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <ShieldCheck className="h-9 w-9 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-emerald-300">
                    Official SkillProof AI Public Verification Record
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold">{data.portfolio.fullName}</h1>
                  <p className="mt-1 text-sm text-slate-300">
                    {data.portfolio.collegeName} · {data.portfolio.branch} · Class of {data.portfolio.graduationYear}
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right text-xs text-slate-300 space-y-1 shrink-0">
                <p>Status: <span className="text-emerald-300 font-medium">{data.visibilityStatus}</span></p>
                <p className="tabular-nums">Link Issued: {formatShortDate(data.verifiedAt)}</p>
                <p className="tabular-nums">Verification Views: {data.viewCount}</p>
                {data.portfolio.isDemo && <p className="text-indigo-300 font-medium">Sample Demonstration Profile</p>}
              </div>
            </div>

            {/* Profile Summary */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col md:flex-row gap-6 md:items-center justify-between">
              <div className="flex items-start gap-4">
                <UserAvatar src={data.portfolio.avatarUrl} name={data.portfolio.fullName} size="xl" />
                <div>
                  <p className="text-sm font-semibold text-[#4338CA]">{data.portfolio.targetCareerTitle}</p>
                  <p className="mt-1 text-base font-medium text-[#0F172A]">{data.portfolio.headline}</p>
                  <p className="mt-2 text-sm text-slate-600 max-w-2xl leading-relaxed">{data.portfolio.bio}</p>
                </div>
              </div>

              {data.portfolio.readiness && (
                <div className="md:text-right shrink-0 pt-4 md:pt-0 border-t md:border-t-0 border-slate-200">
                  <p className="text-xs text-slate-500">Competency Readiness Indicator</p>
                  <p className="font-mono text-3xl font-bold text-[#0F172A] tabular-nums mt-0.5">
                    {data.portfolio.readiness.readinessScore !== null ? `${data.portfolio.readiness.readinessScore}%` : 'N/A'}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {data.portfolio.readiness.assessmentCoveragePct}% of target weights assessed
                  </p>
                </div>
              )}
            </div>

            {/* Verified Competency Table */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">Competency Verification Records</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Methodology and evidence counts accompany every skill. Self-declared entries are never marked verified.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-left font-medium px-6 py-3">Skill</th>
                      <th className="text-left font-medium px-4 py-3">Verification Tier</th>
                      <th className="text-right font-medium px-4 py-3">Score</th>
                      <th className="text-right font-medium px-4 py-3">Evidence</th>
                      <th className="text-left font-medium px-4 py-3">Last Assessed</th>
                      <th className="text-left font-medium px-6 py-3">Methodology</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.portfolio.competencies.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-3.5 font-medium text-[#0F172A]">{c.skillName}</td>
                        <td className="px-4 py-3.5"><VerificationStatusText status={c.verificationStatus} /></td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#0F172A]">
                          {c.score !== null ? `${c.score}%` : '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600">
                          {c.evidenceCount}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {formatShortDate(c.lastAssessedAt)}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600 max-w-xs">{c.methodology}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Projects & Evidence */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="font-display text-base font-semibold text-[#0F172A] mb-4">Project Evidence</h2>
                {data.portfolio.projects.length === 0 ? (
                  <p className="text-sm text-slate-500">No projects published.</p>
                ) : (
                  <div className="space-y-4">
                    {data.portfolio.projects.map((p) => {
                      const gh = safeExternalUrl(p.githubUrl);
                      return (
                        <div key={p.id} className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#0F172A]">{p.title}</h3>
                            {gh && (
                              <a
                                href={gh}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline shrink-0"
                              >
                                Repo <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{p.description}</p>
                          <p className="text-xs text-slate-500 mt-2">
                            Skills: {p.skills.join(' · ')}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="font-display text-base font-semibold text-[#0F172A] mb-4">Assessment &amp; Certificate Trail</h2>
                <div className="space-y-3">
                  {data.portfolio.evidence.map((ev) => (
                    <div key={ev.id} className="flex items-start gap-3 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                      <FileCheck2 className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#0F172A] truncate">{ev.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ev.skill_name} · {ev.verification_label} · {formatShortDate(ev.created_at)}
                        </p>
                      </div>
                      {ev.score_display && (
                        <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums shrink-0">
                          {ev.score_display}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
            <p className="text-xs text-slate-500 text-center">
              Private personal details (email address, credentials, and draft learning notes) are strictly excluded from public verification records.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
