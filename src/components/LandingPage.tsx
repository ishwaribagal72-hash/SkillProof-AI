import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  Code2,
  ClipboardCheck,
  LineChart,
  QrCode,
  Sparkles,
  Check,
  Building2,
  Briefcase,
  GraduationCap,
} from 'lucide-react';
import { BrandMark, UserAvatar } from './ui/Primitives';
import type { PublicStats } from '../types';

const HERO_IMAGE = '/src/assets/images/hero_skillproof_1798188901056.jpg';

const FAQS = [
  {
    q: 'How is SkillProof AI different from an online certificate platform?',
    a: 'Certificates record attendance, whereas SkillProof AI separates self-declared skills from assessed and verified competencies. Official marks come from deterministic assessments, coding/debugging challenges, and mapped project evidence—never self-declaration alone.',
  },
  {
    q: 'Does generative AI calculate my official assessment score?',
    a: 'No. Official marks and career readiness percentages are computed strictly by the deterministic evaluation engine using transparent weighted formulas. Generative AI is used exclusively for grounded skill-gap analysis, learning recommendations, and advisory project feedback.',
  },
  {
    q: 'How does the QR skill verification link protect student privacy?',
    a: 'Students control public/private portfolio visibility and employer discoverability separately. QR codes encode unique, non-guessable tokens that expose only verified public evidence—never emails, passwords, or private notes—and can be revoked or regenerated at any time.',
  },
  {
    q: 'How is student code evaluated inside coding challenges?',
    a: 'For safety, arbitrary student code is never executed directly on the application server. This prototype evaluates submissions inside a clearly labeled simulated verification sandbox checking required control flow, edge-case guards, and structural test conditions.',
  },
  {
    q: 'Can our college evaluate an entire department cohort?',
    a: 'Yes. College administrators can manage student rosters, assign assessments by branch with due dates, track completion and average skill scores, spot common skill gaps, and export sanitized CSV reports.',
  },
];

export function LandingPage({
  stats,
  onOpenAuth,
  onQuickDemo,
}: {
  stats: PublicStats | null;
  onOpenAuth: (mode: 'login' | 'register', role?: 'student' | 'college' | 'employer') => void;
  onQuickDemo: (role: 'student' | 'college' | 'employer') => void;
}) {
  const [heroError, setHeroError] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeTab, setActiveTab] = useState<'student' | 'college' | 'employer'>('student');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="shrink-0">
            <BrandMark />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#problem" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">Problem</a>
            <a href="#how-it-works" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">How It Works</a>
            <a href="#ecosystem" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">Ecosystem</a>
            <a href="#verification" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">Verification</a>
            <a href="#faq" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">FAQ</a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-16 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-[#4338CA] tracking-wide mb-4">
                  Practical Skill Verification · Career Readiness · Evidence-Backed Portfolios
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-bold tracking-tight text-[#0F172A]">
                  Your Skills Deserve More Than a Certificate.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Demonstrate your real-world abilities through practical assessments, verified evidence and AI-powered career insights.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register', 'student')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg transition-colors whitespace-nowrap"
                  >
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href="#how-it-works"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#0F172A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Explore How It Works
                  </a>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
                  <span className="font-medium text-[#0F172A]">Try Demo Mode:</span>
                  <button
                    type="button"
                    onClick={() => onQuickDemo('student')}
                    className="text-[#4338CA] hover:underline font-medium whitespace-nowrap"
                  >
                    Student Dashboard
                  </button>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => onQuickDemo('college')}
                    className="text-[#4338CA] hover:underline font-medium whitespace-nowrap"
                  >
                    College Admin
                  </button>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => onQuickDemo('employer')}
                    className="text-[#4338CA] hover:underline font-medium whitespace-nowrap"
                  >
                    Employer View
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 flex">
                <div className="relative w-full min-h-[320px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                  {!heroError ? (
                    <img
                      src={HERO_IMAGE}
                      alt="Engineering students collaborating in a modern computer lab"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#312E81] flex items-center justify-center p-10 text-center">
                      <div>
                        <ShieldCheck className="h-12 w-12 text-indigo-300 mx-auto mb-3" />
                        <p className="font-display text-lg font-semibold text-white">SkillProof AI</p>
                        <p className="text-sm text-slate-300 mt-1">Don&apos;t just claim a skill. Prove it with evidence.</p>
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-6">
                    <p className="text-xs font-medium text-indigo-200">
                      Prove Your Skills. Showcase Your Potential. Build Your Future.
                    </p>
                    <p className="mt-1 text-sm font-medium text-white">
                      “Don&apos;t just claim a skill. Prove it with evidence.”
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Database Stats Strip — Full Width Below Hero Split */}
            <div className="mt-12 pt-8 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                <p className="text-xs font-medium text-slate-500">
                  Live platform database summary {stats?.includesDemoData ? '· Includes labeled DIPEX demonstration records' : ''}
                </p>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
                    {stats ? stats.assessments : '—'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">Published Practical Assessments</p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
                    {stats ? stats.careers : '—'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">Weighted Career Frameworks</p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
                    {stats ? stats.verifiedSkills : '—'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">Verified Competency Records</p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F172A] tabular-nums">
                    {stats ? stats.completedAssessments : '—'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">Evaluated Student Submissions</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Problem & Solution */}
        <section id="problem" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#4338CA] mb-2">The Verification Gap</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                Marksheets list grades. Employers need demonstrated ability.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                Students routinely graduate with resumes packed with self-declared languages and attendance certificates—leaving recruiters guessing who can actually debug code, design relational queries, or reason through edge cases.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-mono text-xs text-slate-500 mb-3">01</p>
                <h3 className="font-display text-base font-semibold text-[#0F172A]">Skills</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Structured competencies mapped to 12 real engineering and data career pathways with transparent weights totaling 100%.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-mono text-xs text-slate-500 mb-3">02</p>
                <h3 className="font-display text-base font-semibold text-[#0F172A]">Evidence</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Timed MCQs, coding tasks, debugging exercises, projects, and uploaded certificates tracked separately by verification tier.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-mono text-xs text-slate-500 mb-3">03</p>
                <h3 className="font-display text-base font-semibold text-[#0F172A]">Career</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Weighted readiness scoring, AI-grounded skill-gap reports, weekly roadmaps, and QR-verifiable public portfolios.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-white border-y border-slate-200 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-[#4338CA] mb-2">End-to-End Pipeline</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                How SkillProof AI turns practice into proof
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  num: '01',
                  icon: ClipboardCheck,
                  title: 'Choose Target Career',
                  desc: 'Select from 12 structured roles such as AI/ML Engineer, Full Stack Developer, or Data Analyst to load exact competency weights.',
                },
                {
                  num: '02',
                  icon: Code2,
                  title: 'Complete Assessments',
                  desc: 'Take timed MCQs, coding problems, debugging challenges, and submit mapped projects with documentation notes.',
                },
                {
                  num: '03',
                  icon: Sparkles,
                  title: 'Analyze Skill Gaps',
                  desc: 'Deterministic rubrics compute official scores first. Gemini AI then builds a grounded gap report and weekly improvement plan.',
                },
                {
                  num: '04',
                  icon: QrCode,
                  title: 'Share QR Portfolio',
                  desc: 'Publish a recruiter-ready portfolio backed by a unique, revocable QR verification code showing methodology and evidence.',
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="pt-5 border-t border-slate-200">
                    <div className="flex items-center justify-between mb-4">
                      <Icon className="h-5 w-5 text-[#4338CA]" />
                      <span className="font-mono text-xs text-slate-500">{step.num}</span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">{step.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Three Ecosystems Tabs */}
        <section id="ecosystem" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-[#4338CA] mb-2">Role-Based Platform</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                Built for students, colleges, and hiring teams
              </h2>
            </div>

            <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start">
              {[
                { key: 'student' as const, label: 'Students', icon: GraduationCap },
                { key: 'college' as const, label: 'Colleges', icon: Building2 },
                { key: 'employer' as const, label: 'Employers', icon: Briefcase },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      active ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-8 lg:p-10">
            {activeTab === 'student' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7">
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">
                    Student Competency &amp; Career Workspace
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                    Move beyond generic course lists. Build a living, evidence-backed profile showing verified skills, topic-level breakdowns, readiness formulas, and concrete next milestones.
                  </p>
                  <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                    {[
                      'Timed MCQ, coding, debugging & practical tasks',
                      'Weighted career readiness calculator',
                      'Gemini AI skill-gap report grounded in DB scores',
                      'Weekly To Do / In Progress / Completed roadmap',
                      'Project submissions with advisory rubric review',
                      'Printable PDF portfolio & revocable QR links',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-[#4338CA] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register', 'student')}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg transition-colors"
                    >
                      Register as Student
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickDemo('student')}
                      className="px-5 py-2.5 text-sm font-medium text-[#0F172A] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      Explore Student Demo
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6">
                  <p className="text-xs font-medium text-slate-500 mb-4">Example Competency Snapshot (Demo Data)</p>
                  <div className="space-y-4">
                    {[
                      { skill: 'Python', score: 85, status: 'Verified' },
                      { skill: 'C++', score: 72, status: 'Assessed' },
                      { skill: 'SQL', score: 55, status: 'Assessed' },
                      { skill: 'Problem Solving', score: 48, status: 'Assessed' },
                    ].map((row) => (
                      <div key={row.skill}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-[#0F172A]">{row.skill}</span>
                          <span className="font-mono text-slate-600 tabular-nums">
                            {row.score}% · {row.status}
                          </span>
                        </div>
                        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${row.status === 'Verified' ? 'bg-emerald-600' : 'bg-[#4338CA]'}`}
                            style={{ width: `${row.score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'college' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7">
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">
                    Institutional Analytics &amp; Cohort Readiness Console
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                    Empower department chairs and placement coordinators to measure practical outcomes across branches, assign structured benchmarks, and export audit-ready cohort summaries.
                  </p>
                  <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                    {[
                      'Add & manage student accounts securely',
                      'Assign assessments by branch with due dates',
                      'Track participation & completion percentages',
                      'Branch-wise average competency charts',
                      'Identify common cohort skill gaps early',
                      'One-click sanitized CSV institutional reports',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-[#4338CA] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register', 'college')}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg transition-colors"
                    >
                      Register College
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickDemo('college')}
                      className="px-5 py-2.5 text-sm font-medium text-[#0F172A] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      Explore Admin Demo
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6">
                  <LineChart className="h-7 w-7 text-[#4338CA] mb-3" />
                  <h4 className="font-display text-base font-semibold text-[#0F172A]">Cohort-Scoped Access Control</h4>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Administrators only view students and assessment participation belonging to their authorized institution—never external colleges or private employer notes.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'employer' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7">
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">
                    Evidence-First Candidate Discovery &amp; Verification
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                    Screen early-career candidates by assessed competency evidence rather than resume keywords. Inspect project documentation, compare profiles side by side, and shortlist top talent.
                  </p>
                  <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                    {[
                      'Search & filter exclusively discoverable students',
                      'Filter by verified skill and target career role',
                      'Review assessment rubrics & project links',
                      'Side-by-side candidate competency comparison',
                      'Save notes & shortlist promising profiles',
                      'Instant QR portfolio verification support',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-[#4338CA] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register', 'employer')}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg transition-colors"
                    >
                      Register Employer
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickDemo('employer')}
                      className="px-5 py-2.5 text-sm font-medium text-[#0F172A] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      Explore Employer Demo
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6">
                  <ShieldCheck className="h-7 w-7 text-emerald-700 mb-3" />
                  <h4 className="font-display text-base font-semibold text-[#0F172A]">Strict Privacy-by-Default</h4>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Recruiters never see private student accounts or emails. Only profiles where the student explicitly opted into employer discovery and public visibility appear in search results.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Verification Tiers Section */}
        <section id="verification" className="bg-[#0F172A] text-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-indigo-300 mb-2">Transparent Methodology</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Four distinct verification tiers—never inflated claims
              </h2>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                Every competency card clearly displays how its level was determined, its evidence count, and the last assessment date.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  tier: 'Tier 01',
                  name: 'Self-Declared',
                  desc: 'Listed by the student during onboarding. Never counted as verified or included in readiness math.',
                },
                {
                  tier: 'Tier 02',
                  name: 'Evidence Submitted',
                  desc: 'Backed by an uploaded certificate or project link awaiting formal timed assessment scoring.',
                },
                {
                  tier: 'Tier 03',
                  name: 'Assessed',
                  desc: 'Scored by SkillProof’s deterministic rubric through a timed MCQ, debugging, or coding evaluation.',
                },
                {
                  tier: 'Tier 04',
                  name: 'Verified',
                  desc: 'Achieved 60%+ across structured assessment(s) combined with corroborating project or multi-evaluation evidence.',
                },
              ].map((t) => (
                <div key={t.tier} className="bg-slate-900/70 border border-slate-800 rounded-xl p-6">
                  <p className="font-mono text-xs text-indigo-300 mb-2">{t.tier}</p>
                  <h3 className="font-display text-base font-semibold text-white">{t.name}</h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{t.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials (Clearly Labeled Sample Content) */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-10">
            <div>
              <p className="text-xs font-medium text-[#4338CA] mb-2">Sample Voices · Demonstration Content</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                Perspectives across the hiring ecosystem
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                quote: 'Seeing my SQL window-function gap right next to my 85% Python verification gave me a concrete 4-week study plan before placement interviews.',
                name: 'Aarav Patil',
                role: 'TE Computer Engineering · Sample Student',
                avatar: '/src/assets/images/avatar_student_aarav_1798188905574.jpg',
              },
              {
                quote: 'Department-level skill gap analytics highlight exactly where lab cohorts need extra debugging and relational modeling practice.',
                name: 'Dr. Arvind Deshmukh',
                role: 'Dean of Academics · Sample Administrator',
                avatar: '/src/assets/images/avatar_admin_dean_1798188904233.jpg',
              },
              {
                quote: 'Scanning a candidate’s QR portfolio and reviewing actual rubric breakdowns saves hours compared to filtering unverified PDF resumes.',
                name: 'Rohan Mehta',
                role: 'Engineering Manager · Sample Recruiter',
                avatar: '/src/assets/images/avatar_recruiter_rohan_1798188902963.jpg',
              },
            ].map((item) => (
              <div key={item.name} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <p className="text-sm text-slate-700 leading-relaxed">“{item.quote}”</p>
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                  <UserAvatar src={item.avatar} name={item.name} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{item.name}</p>
                    <p className="text-xs text-slate-500 truncate">{item.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="bg-white border-t border-slate-200 py-16 lg:py-20">
          <div className="max-w-3xl mx-auto px-5 sm:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-center mb-10">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left"
                    >
                      <span className="font-display text-sm sm:text-base font-semibold text-[#0F172A]">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm text-slate-600 leading-relaxed max-w-2xl">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
          <div className="bg-[#312E81] text-white rounded-2xl p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Ready to verify your practical skills?
              </h2>
              <p className="mt-3 text-sm sm:text-base text-indigo-100 leading-relaxed">
                Create an account or launch the interactive DIPEX demo to experience assessments, weighted readiness, AI skill-gap insights, and QR portfolio verification.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAuth('register', 'student')}
                className="px-6 py-3 text-sm font-semibold text-[#0F172A] bg-white hover:bg-indigo-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={() => onQuickDemo('student')}
                className="px-6 py-3 text-sm font-semibold text-white border border-indigo-300/50 hover:bg-indigo-800/50 rounded-lg transition-colors whitespace-nowrap"
              >
                Launch Demo
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandMark size="sm" />
          <p className="text-xs text-slate-500 text-center">
            SkillProof AI · Practical Skill Verification &amp; Career Readiness Platform · DIPEX Innovation Project
          </p>
          <div className="flex items-center gap-5 text-xs text-slate-600">
            <a href="#problem" className="hover:text-[#0F172A]">Overview</a>
            <a href="#verification" className="hover:text-[#0F172A]">Methodology</a>
            <a href="#faq" className="hover:text-[#0F172A]">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
