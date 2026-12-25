import React, { useState } from 'react';
import { Check, Search, ArrowRight } from 'lucide-react';
import { PageHeader } from '../ui/Primitives';
import { apiFetch } from '../../lib/api';
import type { CareerItem } from '../../types';

export function CareerExplorerView({
  careers,
  currentCareerId,
  onCareerChanged,
  onNotify,
  onNavigate,
}: {
  careers: CareerItem[];
  currentCareerId: number | null;
  onCareerChanged: (profile: any) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onNavigate: (view: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState<CareerItem | null>(
    careers.find((c) => c.id === currentCareerId) || careers[0] || null
  );
  const [saving, setSaving] = useState(false);

  const categories = ['All', ...Array.from(new Set(careers.map((c) => c.category)))];
  const filtered = careers.filter((c) => {
    if (category !== 'All' && c.category !== category) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.technicalSkills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  async function selectCareerGoal(career: CareerItem) {
    setSaving(true);
    try {
      const res = await apiFetch('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({ targetCareerId: career.id }),
      });
      onCareerChanged(res.profile);
      onNotify('success', `Target career updated to ${career.title}. Competency weights reloaded.`);
    } catch (err: any) {
      onNotify('error', err.message || 'Could not update career goal.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career Explorer"
        subtitle="Structured, configurable competency frameworks across 12 roles. Every career’s readiness weights sum to exactly 100%."
        action={
          <button
            type="button"
            onClick={() => onNavigate('readiness')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            Readiness Calculator
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        }
      />

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search careers or technical skills..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Career List */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
          {filtered.map((c) => {
            const isActive = selected?.id === c.id;
            const isGoal = currentCareerId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelected(c)}
                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                  isActive
                    ? 'bg-indigo-50/70 border-[#4338CA]'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-[#0F172A]">{c.title}</span>
                  {isGoal && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                      <Check className="h-3.5 w-3.5" />
                      Current Goal
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {c.category} · {c.demandOutlook} · {c.competencies.length} weighted skills
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Career Detail */}
        <div className="lg:col-span-7">
          {selected ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <p className="text-xs font-medium text-[#4338CA]">{selected.category} · {selected.demandOutlook}</p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#0F172A]">{selected.title}</h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{selected.description}</p>
                </div>
                <button
                  type="button"
                  disabled={saving || currentCareerId === selected.id}
                  onClick={() => selectCareerGoal(selected)}
                  className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    currentCareerId === selected.id
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                      : 'bg-[#4338CA] hover:bg-[#312E81] text-white'
                  }`}
                >
                  {currentCareerId === selected.id ? 'Active Career Goal' : saving ? 'Updating...' : 'Set as Target Career'}
                </button>
              </div>

              {/* Competency Weights Table */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-sm font-semibold text-[#0F172A]">Required Competencies &amp; Weights</h3>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    Total Weight: {selected.competencies.reduce((a, b) => a + b.weight, 0)}%
                  </span>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="text-left font-medium px-4 py-2.5">Skill</th>
                        <th className="text-left font-medium px-4 py-2.5">Importance</th>
                        <th className="text-right font-medium px-4 py-2.5">Target Level</th>
                        <th className="text-right font-medium px-4 py-2.5">Readiness Weight</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selected.competencies.map((comp) => (
                        <tr key={comp.skill_id}>
                          <td className="px-4 py-2.5 font-medium text-[#0F172A]">{comp.skill_name}</td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">{comp.importance}</td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">{comp.required_level}%</td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-[#4338CA]">{comp.weight}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-2">Suggested Projects</h3>
                  <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-4">
                    {selected.suggestedProjects.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-2">Structured Roadmap</h3>
                  <ol className="space-y-1.5 text-sm text-slate-600 list-decimal pl-4">
                    {selected.learningRoadmap.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 text-xs text-slate-500">
                Supporting Skills: {selected.supportingSkills.join(' · ')}
              </div>
            </div>
          ) : (
            <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
              Select a career role to inspect its required competencies.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
