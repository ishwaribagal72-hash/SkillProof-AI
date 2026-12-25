import React, { useEffect, useState } from 'react';
import { Plus, ExternalLink, Sparkles, Trash2, FileCheck2, RefreshCw } from 'lucide-react';
import { PageHeader, LoadingBlock, Modal } from '../ui/Primitives';
import { apiFetch, formatShortDate, safeExternalUrl } from '../../lib/api';
import type { SkillItem } from '../../types';

export function ProjectsAndCertificatesView({
  skills,
  onNotify,
}: {
  skills: SkillItem[];
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [tab, setTab] = useState<'projects' | 'certificates'>('projects');
  const [projects, setProjects] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState<number | null>(null);

  // Project modal
  const [projOpen, setProjOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [techText, setTechText] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['Python']);

  // Certificate modal
  const [certOpen, setCertOpen] = useState(false);
  const [certSkillId, setCertSkillId] = useState<number>(skills[0]?.id || 1);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certDate, setCertDate] = useState('2026-10-01');
  const [certUrl, setCertUrl] = useState('');
  const [certFile, setCertFile] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        apiFetch('/api/student/projects'),
        apiFetch('/api/student/certificates'),
      ]);
      setProjects(pRes.projects || []);
      setCertificates(cRes.certificates || []);
    } catch (err: any) {
      onNotify('error', err.message || 'Could not load submissions.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function submitProject(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/student/projects', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          technologies: techText.split(',').map((s) => s.trim()).filter(Boolean),
          skills: selectedSkills,
          githubUrl,
          liveUrl,
          fileName: fileName || undefined,
          documentationNotes: docNotes,
        }),
      });
      setProjOpen(false);
      setTitle(''); setDescription(''); setTechText(''); setGithubUrl(''); setLiveUrl(''); setFileName(''); setDocNotes('');
      onNotify('success', 'Project submitted and mapped to your skill evidence trail.');
      await loadData();
    } catch (err: any) {
      onNotify('error', err.message || 'Could not submit project.');
    }
  }

  async function requestAiReview(projectId: number) {
    setReviewingId(projectId);
    try {
      await apiFetch(`/api/student/projects/${projectId}/review`, { method: 'POST' });
      onNotify('success', 'Advisory rubric review generated.');
      await loadData();
    } catch (err: any) {
      onNotify('error', err.message || 'Could not run AI project review.');
    } finally {
      setReviewingId(null);
    }
  }

  async function deleteProject(id: number) {
    try {
      await apiFetch(`/api/student/projects/${id}`, { method: 'DELETE' });
      onNotify('success', 'Project removed.');
      await loadData();
    } catch (err: any) {
      onNotify('error', err.message || 'Could not delete project.');
    }
  }

  async function submitCertificate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/student/certificates', {
        method: 'POST',
        body: JSON.stringify({
          skillId: certSkillId,
          title: certTitle,
          issuer: certIssuer,
          issueDate: certDate,
          credentialUrl: certUrl,
          fileName: certFile || undefined,
        }),
      });
      setCertOpen(false);
      setCertTitle(''); setCertIssuer(''); setCertUrl(''); setCertFile('');
      onNotify('success', 'Certificate added as supporting evidence (self-contained upload).');
      await loadData();
    } catch (err: any) {
      onNotify('error', err.message || 'Could not add certificate.');
    }
  }

  async function deleteCertificate(id: number) {
    try {
      await apiFetch(`/api/student/certificates/${id}`, { method: 'DELETE' });
      onNotify('success', 'Certificate removed.');
      await loadData();
    } catch (err: any) {
      onNotify('error', err.message || 'Could not delete certificate.');
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects & Supporting Evidence"
        subtitle="Submit practical projects for advisory rubric feedback and log external certificates as corroborating evidence."
        action={
          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('projects')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${tab === 'projects' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'}`}
              >
                Projects ({projects.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('certificates')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${tab === 'certificates' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'}`}
              >
                Certificates ({certificates.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => (tab === 'projects' ? setProjOpen(true) : setCertOpen(true))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              {tab === 'projects' ? 'Submit Project' : 'Add Certificate'}
            </button>
          </div>
        }
      />

      {loading ? (
        <LoadingBlock rows={4} />
      ) : tab === 'projects' ? (
        <div className="space-y-5">
          {projects.length === 0 ? (
            <div className="p-10 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-500">
              No projects submitted yet. Link a project to strengthen your skill verification tier.
            </div>
          ) : (
            projects.map((p) => {
              const gh = safeExternalUrl(p.githubUrl);
              const live = safeExternalUrl(p.liveUrl);
              return (
                <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500">
                        Submitted {formatShortDate(p.createdAt)} · Skills: {p.skills.join(', ')}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#0F172A]">{p.title}</h3>
                      <p className="mt-2 text-sm text-slate-700 leading-relaxed max-w-3xl">{p.description}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                        <span>Tech: {p.technologies.join(' · ')}</span>
                        {gh && (
                          <a href={gh} target="_blank" rel="noreferrer" className="text-[#4338CA] hover:underline inline-flex items-center gap-1 font-medium">
                            GitHub Repo <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {live && (
                          <a href={live} target="_blank" rel="noreferrer" className="text-[#4338CA] hover:underline inline-flex items-center gap-1 font-medium">
                            Live Demo <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {p.fileName && <span className="font-mono text-[11px] text-slate-500">File: {p.fileName}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={reviewingId === p.id}
                        onClick={() => requestAiReview(p.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg disabled:opacity-60 whitespace-nowrap"
                      >
                        {reviewingId === p.id ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        {reviewingId === p.id ? 'Reviewing...' : p.review ? 'Re-run AI Review' : 'AI Rubric Review'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProject(p.id)}
                        className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                        aria-label="Delete project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {p.review && (
                    <div className="pt-5 border-t border-slate-200 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#4338CA]">
                          Advisory AI Rubric Evaluation (Not an Official Grade)
                        </p>
                        <p className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                          Overall Advisory Score: {p.review.overallScore}/100
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                        {Object.entries(p.review.rubricScores || {}).map(([k, v]) => (
                          <div key={k} className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                            <p className="text-slate-500 capitalize truncate">{k.replace(/([A-Z])/g, ' $1')}</p>
                            <p className="font-mono text-base font-semibold text-[#0F172A] tabular-nums mt-0.5">{String(v)}</p>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-emerald-800 mb-1">Strengths</p>
                          <ul className="list-disc pl-4 space-y-1 text-slate-700">
                            {(p.review.strengths || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold text-amber-800 mb-1">Suggestions &amp; Missing Docs</p>
                          <ul className="list-disc pl-4 space-y-1 text-slate-700">
                            {(p.review.improvements || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
                            {(p.review.missingDocumentation || []).map((s: string, i: number) => <li key={`m-${i}`}>Missing doc: {s}</li>)}
                          </ul>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 italic">{p.review.reviewNote}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 text-xs text-slate-600">
            External certificates are tagged strictly as <strong>Evidence Submitted</strong>—they do not replace scored practical assessments.
          </div>
          {certificates.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No certificates logged yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {certificates.map((cert) => {
                const url = safeExternalUrl(cert.credential_url);
                return (
                  <div key={cert.id} className="px-6 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <FileCheck2 className="h-4 w-4 text-sky-700 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] truncate">{cert.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {cert.issuer} · {cert.skill_name} · Issued {cert.issue_date}
                          {cert.file_name ? ` · File: ${cert.file_name}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {url && (
                        <a href={url} target="_blank" rel="noreferrer" className="text-xs font-medium text-[#4338CA] hover:underline">
                          View
                        </a>
                      )}
                      <button type="button" onClick={() => deleteCertificate(cert.id)} className="text-slate-400 hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Submit Project Modal */}
      <Modal open={projOpen} onClose={() => setProjOpen(false)} title="Submit Practical Project" maxWidth="max-w-2xl">
        <form onSubmit={submitProject} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Project Title</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description &amp; Impact</label>
            <textarea rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Technologies (comma separated)</label>
              <input type="text" value={techText} onChange={(e) => setTechText(e.target.value)} placeholder="Python, FastAPI, SQLite" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Supporting Document Name</label>
              <input
                type="file"
                onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:bg-slate-50 file:text-xs file:font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GitHub Repository URL</label>
              <input type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Live Demo URL (optional)</label>
              <input type="url" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Documentation Notes (README summary, schema, tests)</label>
            <textarea rows={2} value={docNotes} onChange={(e) => setDocNotes(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Map to Relevant Skills</label>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((sk) => {
                const active = selectedSkills.includes(sk.name);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() =>
                      setSelectedSkills((prev) =>
                        prev.includes(sk.name) ? prev.filter((x) => x !== sk.name) : [...prev, sk.name]
                      )
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border ${
                      active ? 'bg-indigo-50 border-[#4338CA] text-[#312E81] font-medium' : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {sk.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setProjOpen(false)} className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">Cancel</button>
            <button type="submit" disabled={selectedSkills.length === 0} className="px-5 py-2 text-sm font-semibold text-white bg-[#4338CA] rounded-lg disabled:opacity-50">Submit Project</button>
          </div>
        </form>
      </Modal>

      {/* Add Certificate Modal */}
      <Modal open={certOpen} onClose={() => setCertOpen(false)} title="Add Supporting Certificate">
        <form onSubmit={submitCertificate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Certificate Title</label>
            <input type="text" required value={certTitle} onChange={(e) => setCertTitle(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Issuing Organization</label>
              <input type="text" required value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Issue Date</label>
              <input type="date" required value={certDate} onChange={(e) => setCertDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Mapped Skill</label>
            <select value={certSkillId} onChange={(e) => setCertSkillId(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Credential Verification URL (optional)</label>
            <input type="url" value={certUrl} onChange={(e) => setCertUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Certificate File Reference (optional)</label>
            <input type="file" onChange={(e) => setCertFile(e.target.files?.[0]?.name || '')} className="w-full text-xs text-slate-600" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCertOpen(false)} className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-[#4338CA] rounded-lg">Save Certificate</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
