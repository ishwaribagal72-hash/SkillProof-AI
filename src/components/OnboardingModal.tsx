import React, { useState } from 'react';
import { Check, ArrowRight, ArrowLeft } from 'lucide-react';
import { Modal } from './ui/Primitives';
import { apiFetch } from '../lib/api';
import type { CareerItem, SkillItem } from '../types';

export function OnboardingModal({
  open,
  careers,
  skills,
  onCompleted,
}: {
  open: boolean;
  careers: CareerItem[];
  skills: SkillItem[];
  onCompleted: (profile: any) => void;
}) {
  const [step, setStep] = useState(1);
  const [targetCareerId, setTargetCareerId] = useState<number | null>(careers[0]?.id ?? null);
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['Python']);
  const [experienceLevel, setExperienceLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [learningGoals, setLearningGoals] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleSkill(name: string) {
    setSelectedSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  }

  async function finishOnboarding() {
    setError(null);
    setSaving(true);
    try {
      const res = await apiFetch('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({
          targetCareerId,
          selfDeclaredSkills: selectedSkills,
          experienceLevel,
          learningGoals: learningGoals.trim() || 'Build verified practical competency evidence for my target role.',
          onboardingCompleted: true,
        }),
      });
      onCompleted(res.profile);
    } catch (err: any) {
      setError(err.message || 'Could not save onboarding preferences.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {}}
      title={`Student Onboarding · Step ${step} of 4`}
      subtitle="Configure your career framework so assessments and readiness calculations align to your goal."
      maxWidth="max-w-2xl"
    >
      <div className="mb-6 flex items-center gap-2">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full ${s <= step ? 'bg-[#4338CA]' : 'bg-slate-200'}`}
          />
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}

      {step === 1 && (
        <div>
          <h3 className="font-display text-base font-semibold text-[#0F172A]">1. Select your target career</h3>
          <p className="text-xs text-slate-600 mt-1 mb-4">
            Each role loads a structured competency framework whose weights sum to 100%.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {careers.map((c) => {
              const selected = targetCareerId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setTargetCareerId(c.id)}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    selected
                      ? 'border-[#4338CA] bg-indigo-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F172A]">{c.title}</span>
                    {selected && <Check className="h-4 w-4 text-[#4338CA] shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{c.category} · {c.competencies.length} competencies</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <h3 className="font-display text-base font-semibold text-[#0F172A]">2. Select your current skills</h3>
          <p className="text-xs text-slate-600 mt-1 mb-4">
            These start clearly labeled as <strong>Self-Declared</strong> until verified through scored assessments.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {skills.map((s) => {
              const active = selectedSkills.includes(s.name);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSkill(s.name)}
                  className={`px-3 py-2.5 text-xs font-medium rounded-lg border text-left transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-indigo-50 border-[#4338CA] text-[#312E81]'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{s.name}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <h3 className="font-display text-base font-semibold text-[#0F172A]">3. Current experience level</h3>
          <p className="text-xs text-slate-600 mt-1 mb-4">
            Helps recommend appropriate starting challenges and pacing.
          </p>
          <div className="space-y-3">
            {([
              { level: 'Beginner', desc: 'Learning core syntax, data structures, and foundational projects.' },
              { level: 'Intermediate', desc: 'Comfortable building coursework projects and ready for timed practical evaluations.' },
              { level: 'Advanced', desc: 'Experienced with end-to-end systems, optimization, and technical documentation.' },
            ] as const).map((opt) => (
              <button
                key={opt.level}
                type="button"
                onClick={() => setExperienceLevel(opt.level)}
                className={`w-full text-left p-4 rounded-lg border transition-colors ${
                  experienceLevel === opt.level
                    ? 'border-[#4338CA] bg-indigo-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="text-sm font-semibold text-[#0F172A]">{opt.level}</p>
                <p className="text-xs text-slate-600 mt-1">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 4 && (
        <div>
          <h3 className="font-display text-base font-semibold text-[#0F172A]">4. Preferred learning goals</h3>
          <p className="text-xs text-slate-600 mt-1 mb-4">
            Briefly note what you want to demonstrate over the next 8–12 weeks.
          </p>
          <textarea
            rows={4}
            value={learningGoals}
            onChange={(e) => setLearningGoals(e.target.value)}
            placeholder="Example: Strengthen SQL window functions, pass ML Foundations, and publish a QR-verified portfolio before internship drives."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
          />
        </div>
      )}

      <div className="mt-7 pt-5 border-t border-slate-200 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          disabled={step === 1}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {step < 4 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            disabled={step === 1 && !targetCareerId}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg disabled:opacity-50"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={finishOnboarding}
            disabled={saving}
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Complete Setup'}
          </button>
        )}
      </div>
    </Modal>
  );
}
