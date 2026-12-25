import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Printer,
  Copy,
  RefreshCw,
  Download,
  ExternalLink,
  ShieldOff,
  Check,
  Eye,
  Lock,
} from 'lucide-react';
import { PageHeader, LoadingBlock, UserAvatar, VerificationStatusText } from '../ui/Primitives';
import { apiFetch, formatShortDate, safeExternalUrl } from '../../lib/api';
import type { PublicPortfolio } from '../../types';

export function PortfolioAndQrView({
  mode,
  onOpenVerifyToken,
  onNotify,
  onProfileUpdated,
}: {
  mode: 'portfolio' | 'qr';
  onOpenVerifyToken: (token: string) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onProfileUpdated: (profile: any) => void;
}) {
  const [portfolio, setPortfolio] = useState<PublicPortfolio | null>(null);
  const [link, setLink] = useState<{ token: string; isActive: boolean; viewCount: number; createdAt: string } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [pRes, lRes] = await Promise.all([
        apiFetch('/api/student/portfolio'),
        apiFetch('/api/student/verification-link'),
      ]);
      setPortfolio(pRes.portfolio);
      setLink(lRes.link);
      if (lRes.link?.token) {
        const url = `${window.location.origin}/?verify=${encodeURIComponent(lRes.link.token)}`;
        const qr = await QRCode.toDataURL(url, {
          width: 320,
          margin: 2,
          color: { dark: '#0F172A', light: '#FFFFFF' },
        });
        setQrDataUrl(qr);
      } else {
        setQrDataUrl('');
      }
    } catch (err: any) {
      onNotify('error', err.message || 'Could not load portfolio data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [mode]);

  async function toggleVisibility(field: 'portfolioPublic' | 'discoverable', value: boolean) {
    try {
      const res = await apiFetch('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({ [field]: value }),
      });
      onProfileUpdated(res.profile);
      setPortfolio((prev) => (prev ? { ...prev, [field]: value } : prev));
      onNotify(
        'success',
        field === 'portfolioPublic'
          ? `Portfolio is now ${value ? 'Public' : 'Private'}.`
          : `Employer discoverability turned ${value ? 'On' : 'Off'}.`
      );
    } catch (err: any) {
      onNotify('error', err.message || 'Could not update visibility setting.');
    }
  }

  async function regenerateLink() {
    try {
      const res = await apiFetch('/api/student/verification-link/regenerate', { method: 'POST' });
      setLink(res.link);
      const url = `${window.location.origin}/?verify=${encodeURIComponent(res.link.token)}`;
      const qr = await QRCode.toDataURL(url, { width: 320, margin: 2, color: { dark: '#0F172A', light: '#FFFFFF' } });
      setQrDataUrl(qr);
      onNotify('success', 'Fresh QR verification link generated. Old links have been revoked.');
    } catch (err: any) {
      onNotify('error', err.message || 'Could not regenerate link.');
    }
  }

  async function revokeLink() {
    try {
      await apiFetch('/api/student/verification-link/revoke', { method: 'POST' });
      setLink(null);
      setQrDataUrl('');
      onNotify('success', 'Public QR verification link revoked.');
    } catch (err: any) {
      onNotify('error', err.message || 'Could not revoke link.');
    }
  }

  function copyShareUrl() {
    if (!link) return;
    const url = `${window.location.origin}/?verify=${encodeURIComponent(link.token)}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      onNotify('success', 'Verification link copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (loading || !portfolio) return <LoadingBlock rows={6} />;

  const verifyUrl = link ? `${window.location.origin}/?verify=${encodeURIComponent(link.token)}` : '';

  // =================== QR VERIFICATION VIEW ===================
  if (mode === 'qr') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="QR Skill Verification"
          subtitle="Generate, download, revoke, or regenerate your non-guessable public verification code. Private personal details are never exposed."
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* QR Card */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-8 flex flex-col items-center text-center">
            {qrDataUrl && link ? (
              <>
                <img
                  src={qrDataUrl}
                  alt="SkillProof AI verification QR code"
                  className="w-60 h-60 rounded-lg border border-slate-200 bg-white p-2"
                />
                <p className="mt-4 font-display text-base font-semibold text-[#0F172A]">{portfolio.fullName}</p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Active · Issued {formatShortDate(link.createdAt)} · {link.viewCount} views
                </p>

                <div className="mt-6 flex flex-wrap justify-center gap-2.5 w-full">
                  <a
                    href={qrDataUrl}
                    download={`skillproof-qr-${portfolio.fullName.toLowerCase().replace(/\s+/g, '-')}.png`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PNG
                  </a>
                  <button
                    type="button"
                    onClick={() => onOpenVerifyToken(link.token)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F172A] border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Preview Public Page
                  </button>
                </div>
              </>
            ) : (
              <div className="py-10">
                <ShieldOff className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-[#0F172A]">No active QR verification link</p>
                <p className="text-xs text-slate-500 mt-1 mb-5">Generate a fresh non-guessable token to share your verified competencies.</p>
                <button
                  type="button"
                  onClick={regenerateLink}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4338CA] rounded-lg"
                >
                  Generate New QR Link
                </button>
              </div>
            )}
          </div>

          {/* Link & Privacy Controls */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#0F172A]">Verification URL Management</h2>
              {link && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={verifyUrl}
                    className="flex-1 px-3 py-2 font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={copyShareUrl}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg shrink-0"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={regenerateLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate Token
                </button>
                {link && (
                  <button
                    type="button"
                    onClick={revokeLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg"
                  >
                    <ShieldOff className="h-3.5 w-3.5" />
                    Revoke Link
                  </button>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#0F172A]">Visibility &amp; Privacy Controls</h2>
              <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-[#0F172A] flex items-center gap-2">
                    {portfolio.portfolioPublic ? <Eye className="h-4 w-4 text-emerald-700" /> : <Lock className="h-4 w-4 text-slate-500" />}
                    Public Portfolio Visibility
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    When disabled, QR verification URLs show a private access notice.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={portfolio.portfolioPublic}
                  onChange={(e) => toggleVisibility('portfolioPublic', e.target.checked)}
                  className="h-4 w-4 accent-[#4338CA]"
                />
              </label>
              <label className="flex items-center justify-between gap-4 py-2 border-t border-slate-100 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">Employer Discovery Opt-In</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Allow registered recruiters to find your verified portfolio using skill filters.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={portfolio.discoverable}
                  onChange={(e) => toggleVisibility('discoverable', e.target.checked)}
                  className="h-4 w-4 accent-[#4338CA]"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =================== DIGITAL PORTFOLIO VIEW ===================
  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="Digital Skill Portfolio"
          subtitle={`Visibility: ${portfolio.portfolioPublic ? 'Public' : 'Private'} · Employer Discovery: ${portfolio.discoverable ? 'Enabled' : 'Disabled'}`}
          action={
            <div className="flex items-center gap-2">
              {link && (
                <button
                  type="button"
                  onClick={() => onOpenVerifyToken(link.token)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Public Preview
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                Export PDF / Print
              </button>
            </div>
          }
        />
      </div>

      {/* Printable Portfolio Sheet */}
      <article className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-8 print-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-slate-200">
          <div className="flex items-start gap-5">
            <UserAvatar src={portfolio.avatarUrl} name={portfolio.fullName} size="xl" />
            <div>
              <p className="text-xs font-semibold text-[#4338CA]">{portfolio.targetCareerTitle}</p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">{portfolio.fullName}</h2>
              <p className="mt-1 text-sm font-medium text-slate-700">{portfolio.headline}</p>
              <p className="mt-1 text-xs text-slate-500">
                {portfolio.collegeName} · {portfolio.branch} · Class of {portfolio.graduationYear}
              </p>
            </div>
          </div>

          {portfolio.readiness && (
            <div className="flex items-center gap-5 shrink-0">
              <div className="text-left md:text-right">
                <p className="text-xs text-slate-500">Readiness Indicator</p>
                <p className="font-mono text-3xl font-bold text-[#0F172A] tabular-nums">
                  {portfolio.readiness.readinessScore !== null ? `${portfolio.readiness.readinessScore}%` : '—'}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {portfolio.readiness.assessmentCoveragePct}% weights assessed
                </p>
              </div>
              {qrDataUrl && (
                <img src={qrDataUrl} alt="Portfolio QR Code" className="w-20 h-20 border border-slate-200 rounded p-1" />
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
            <section>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-2">Career Objective &amp; Bio</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{portfolio.bio || 'No biography added yet.'}</p>
            </section>

            <section>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-3">Assessed &amp; Verified Competencies</h3>
              <div className="divide-y divide-slate-100 border-y border-slate-200">
                {portfolio.competencies.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#0F172A]">{c.skillName}</p>
                      <p className="text-xs text-slate-500">{c.evidenceCount} evidence item(s) · {c.assessedLevel}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <VerificationStatusText status={c.verificationStatus} />
                      <span className="font-mono text-sm font-semibold tabular-nums w-12 text-right">
                        {c.score !== null ? `${c.score}%` : '—'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-3">Projects</h3>
              <div className="space-y-4">
                {portfolio.projects.map((p) => {
                  const gh = safeExternalUrl(p.githubUrl);
                  return (
                    <div key={p.id} className="pb-4 border-b border-slate-100 last:border-b-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#0F172A]">{p.title}</h4>
                        {gh && <a href={gh} target="_blank" rel="noreferrer" className="text-xs text-[#4338CA] hover:underline no-print">GitHub</a>}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{p.description}</p>
                      <p className="text-[11px] text-slate-500 mt-1.5">{p.technologies.join(' · ')}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <section>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-2">Achievements</h3>
              {portfolio.achievements.length === 0 ? (
                <p className="text-xs text-slate-500">Add achievements in My Profile.</p>
              ) : (
                <ul className="space-y-2 text-xs text-slate-700 list-disc pl-4">
                  {portfolio.achievements.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              )}
            </section>

            <section>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-2">Certificates (Supporting Evidence)</h3>
              {portfolio.certificates.length === 0 ? (
                <p className="text-xs text-slate-500">No certificates listed.</p>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {portfolio.certificates.map((cert) => (
                    <div key={cert.id} className="pb-2 border-b border-slate-100 last:border-b-0">
                      <p className="font-medium text-[#0F172A]">{cert.title}</p>
                      <p className="text-slate-500">{cert.issuer} · {cert.issue_date}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-2">Links</h3>
              <div className="space-y-1 text-xs">
                {safeExternalUrl(portfolio.githubUrl) && (
                  <a href={safeExternalUrl(portfolio.githubUrl)!} target="_blank" rel="noreferrer" className="block text-[#4338CA] hover:underline truncate">
                    {portfolio.githubUrl}
                  </a>
                )}
                {safeExternalUrl(portfolio.linkedinUrl) && (
                  <a href={safeExternalUrl(portfolio.linkedinUrl)!} target="_blank" rel="noreferrer" className="block text-[#4338CA] hover:underline truncate">
                    {portfolio.linkedinUrl}
                  </a>
                )}
              </div>
            </section>
          </aside>
        </div>
      </article>
    </div>
  );
}
