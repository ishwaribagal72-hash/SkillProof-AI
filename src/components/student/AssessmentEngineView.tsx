import React, { useEffect, useState } from 'react';
import {
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  Play,
  Send,
  ArrowLeft,
  AlertCircle,
  History,
} from 'lucide-react';
import { PageHeader, LoadingBlock, Modal } from '../ui/Primitives';
import { apiFetch, formatShortDate } from '../../lib/api';
import type { AssessmentSummary, SkillItem } from '../../types';

export function AssessmentEngineView({
  mode = 'all',
  skills,
  initialAssessmentId,
  onClearInitial,
  onNotify,
  onNavigate,
}: {
  mode: 'all' | 'coding';
  skills: SkillItem[];
  initialAssessmentId?: number | null;
  onClearInitial?: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onNavigate: (view: string) => void;
}) {
  const [subTab, setSubTab] = useState<'catalog' | 'history'>('catalog');
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(mode === 'coding' ? 'coding' : 'all');
  const [diffFilter, setDiffFilter] = useState('all');
  const [skillFilter, setSkillFilter] = useState('');

  // Active Runner State
  const [activeAssessment, setActiveAssessment] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [testCases, setTestCases] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [code, setCode] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('Python');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [runOutput, setRunOutput] = useState<any>(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resultView, setResultView] = useState<any>(null);

  useEffect(() => {
    setTypeFilter(mode === 'coding' ? 'coding' : 'all');
  }, [mode]);

  async function loadCatalog() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (diffFilter !== 'all') params.set('difficulty', diffFilter);
      if (skillFilter) params.set('skillId', skillFilter);

      const [catRes, histRes] = await Promise.all([
        apiFetch(`/api/student/assessments?${params.toString()}`),
        apiFetch('/api/student/results'),
      ]);
      setAssessments(catRes.assessments || []);
      setHistory(histRes.results || []);
    } catch (err: any) {
      onNotify('error', err.message || 'Could not load assessments.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!activeAssessment) loadCatalog();
  }, [search, typeFilter, diffFilter, skillFilter, activeAssessment]);

  useEffect(() => {
    if (initialAssessmentId) {
      openAssessment(initialAssessmentId);
      onClearInitial?.();
    }
  }, [initialAssessmentId]);

  useEffect(() => {
    if (!activeAssessment || resultView || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [activeAssessment, resultView, secondsLeft]);

  async function openAssessment(id: number) {
    setLoading(true);
    setResultView(null);
    setRunOutput(null);
    try {
      const res = await apiFetch(`/api/student/assessments/${id}`);
      setActiveAssessment(res.assessment);
      setQuestions(res.questions || []);
      setTestCases(res.testCases || []);
      setAnswers({});
      setCode(res.assessment.starter_code || '');
      setSelectedLanguage(res.assessment.language || 'Python');
      setSecondsLeft((res.assessment.duration_minutes || 20) * 60);
    } catch (err: any) {
      onNotify('error', err.message || 'Could not start assessment.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRunCode() {
    if (!activeAssessment) return;
    setRunning(true);
    try {
      const res = await apiFetch(`/api/student/assessments/${activeAssessment.id}/run`, {
        method: 'POST',
        body: JSON.stringify({ code, language: selectedLanguage }),
      });
      setRunOutput(res);
    } catch (err: any) {
      onNotify('error', err.message || 'Test run failed.');
    } finally {
      setRunning(false);
    }
  }

  async function handleSubmit() {
    if (!activeAssessment) return;
    setConfirmOpen(false);
    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/student/assessments/${activeAssessment.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers, code, language: selectedLanguage }),
      });
      setResultView(res.result);
      onNotify('success', `Evaluated! Score: ${res.result.score}/${res.result.maxMarks} (${res.result.percentage}%).`);
    } catch (err: any) {
      onNotify('error', err.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  // =================== RESULTS VIEW ===================
  if (resultView && activeAssessment) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => { setActiveAssessment(null); setResultView(null); }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Assessment Catalog
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-[#4338CA]">
                Official Deterministic Evaluation · {resultView.evaluationMode === 'simulated_sandbox' ? 'Simulated Sandbox' : 'MCQ Rubric'}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#0F172A]">{resultView.assessmentTitle}</h1>
              <p className="text-xs text-slate-500 mt-1">Difficulty: {resultView.difficulty} · Evidence updated in Competency Profile</p>
            </div>
            <div className="flex items-center gap-8">
              <div>
                <p className="text-xs text-slate-500">Score</p>
                <p className="font-mono text-3xl font-bold text-[#0F172A] tabular-nums">
                  {resultView.score}/{resultView.maxMarks}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Percentage</p>
                <p className={`font-mono text-3xl font-bold tabular-nums ${resultView.percentage >= 60 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {resultView.percentage}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Accuracy</p>
                <p className="font-mono text-3xl font-bold text-[#4338CA] tabular-nums">{resultView.accuracy}%</p>
              </div>
            </div>
          </div>

          {/* Strengths & Improvements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-b border-slate-200">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-2">Demonstrated Strengths</h3>
              <ul className="space-y-1.5 text-sm text-emerald-800">
                {(resultView.strengths || []).map((s: string) => (
                  <li key={s} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-2">Areas Requiring Improvement</h3>
              <ul className="space-y-1.5 text-sm text-amber-900">
                {(resultView.improvements || []).map((s: string) => (
                  <li key={s} className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Question-by-Question Feedback (MCQ) */}
          {resultView.questionFeedback && resultView.questionFeedback.length > 0 && (
            <div className="pt-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">Question Explanations</h3>
              {resultView.questionFeedback.map((qf: any, idx: number) => (
                <div key={qf.questionId} className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-medium text-[#0F172A]">
                      {idx + 1}. {qf.prompt}
                    </p>
                    <span className={`font-mono text-xs font-semibold whitespace-nowrap ${qf.isCorrect ? 'text-emerald-700' : 'text-red-700'}`}>
                      {qf.marksEarned}/{qf.maxMarks}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    <span className="font-semibold text-[#0F172A]">Explanation:</span> {qf.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Test Case Results (Coding/Debug) */}
          {resultView.testResults && resultView.testResults.length > 0 && (
            <div className="pt-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Simulated Test Case Results ({resultView.passedTests}/{resultView.totalTests} passed)
              </h3>
              {resultView.testResults.map((tr: any) => (
                <div key={tr.testCaseId} className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A] flex items-center gap-2">
                      {tr.passed ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <XCircle className="h-4 w-4 text-red-600" />}
                      {tr.description}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">{tr.note}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                    {tr.marksEarned}/{tr.maxMarks}
                  </span>
                </div>
              ))}
              {resultView.solutionExplanation && (
                <div className="p-4 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-950">
                  <span className="font-semibold">Reference Approach:</span> {resultView.solutionExplanation}
                </div>
              )}
            </div>
          )}

          <div className="mt-8 pt-5 border-t border-slate-200 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('competencies')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg"
            >
              View Updated Competencies
            </button>
            <button
              type="button"
              onClick={() => onNavigate('readiness')}
              className="px-5 py-2.5 text-sm font-medium text-[#0F172A] border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              Check Career Readiness
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =================== ACTIVE RUNNER VIEW ===================
  if (activeAssessment) {
    return (
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-16 z-20">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setActiveAssessment(null)}
              className="text-xs font-medium text-slate-500 hover:text-[#0F172A] inline-flex items-center gap-1 mb-1"
            >
              <ArrowLeft className="h-3 w-3" /> Exit Assessment
            </button>
            <h1 className="font-display text-lg font-bold text-[#0F172A] truncate">{activeAssessment.title}</h1>
            <p className="text-xs text-slate-500">
              {activeAssessment.skill_name} · {activeAssessment.difficulty} · {activeAssessment.total_marks} marks
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              <Clock className="h-4 w-4 text-[#4338CA]" />
              {mm}:{ss}
            </div>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Evaluating...' : 'Submit'}
            </button>
          </div>
        </div>

        {/* Instructions Notice */}
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700">
          <span className="font-semibold text-[#0F172A]">Instructions:</span> {activeAssessment.instructions}{' '}
          {activeAssessment.type !== 'mcq' && (
            <span className="font-medium text-[#312E81]">{activeAssessment.evaluationNotice}</span>
          )}
        </div>

        {activeAssessment.type === 'mcq' ? (
          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <p className="text-xs font-medium text-[#4338CA]">Question {idx + 1} · {q.topic}</p>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">{q.marks} marks</span>
                </div>
                <p className="text-sm sm:text-base font-medium text-[#0F172A] leading-snug">{q.prompt}</p>
                {q.codeSnippet && (
                  <pre className="mt-3 p-3.5 rounded-lg bg-[#0F172A] text-slate-100 font-mono text-xs overflow-x-auto">
                    {q.codeSnippet}
                  </pre>
                )}
                <div className="mt-4 space-y-2">
                  {q.options.map((opt: string, optIdx: number) => {
                    const checked = answers[String(q.id)] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [String(q.id)]: optIdx }))}
                        className={`w-full text-left px-4 py-3 text-sm rounded-lg border transition-colors ${
                          checked
                            ? 'bg-indigo-50 border-[#4338CA] text-[#0F172A] font-medium'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="font-mono text-xs text-slate-500 mr-2.5">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Problem Statement */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">Problem Specification</h2>
                <p className="mt-2 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {activeAssessment.problem_statement}
                </p>
              </div>
              {activeAssessment.examples?.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-700">Examples</h3>
                  {activeAssessment.examples.map((ex: any, i: number) => (
                    <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs space-y-1">
                      <p><span className="text-slate-500">Input:</span> {ex.input}</p>
                      <p><span className="text-slate-500">Output:</span> {ex.output}</p>
                      {ex.explanation && <p className="font-sans text-slate-600 pt-1">{ex.explanation}</p>}
                    </div>
                  ))}
                </div>
              )}
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-2">Evaluation Rubric Cases</h3>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {testCases.map((tc) => (
                    <li key={tc.id} className="flex items-center justify-between gap-2">
                      <span>{tc.description}</span>
                      <span className="font-mono text-slate-500 tabular-nums">{tc.marks} pts</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Code Editor */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-[#0F172A] rounded-xl overflow-hidden border border-slate-800">
                <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Language:</span>
                    <select
                      value={selectedLanguage}
                      onChange={(e) => setSelectedLanguage(e.target.value)}
                      className="bg-slate-800 text-white text-xs rounded px-2 py-1 border border-slate-700 focus:outline-none"
                    >
                      <option>Python</option>
                      <option>C++</option>
                      <option>Java</option>
                      <option>JavaScript</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleRunCode}
                    disabled={running}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-700 hover:bg-slate-600 text-white rounded-md transition-colors disabled:opacity-60"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {running ? 'Checking...' : 'Run Simulated Tests'}
                  </button>
                </div>
                <textarea
                  rows={14}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  spellCheck={false}
                  className="w-full p-4 bg-[#0A1128] text-slate-100 font-mono text-xs sm:text-sm leading-relaxed focus:outline-none resize-y"
                />
              </div>

              {runOutput && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                      Simulated Test Run: {runOutput.passedTests}/{runOutput.totalTests} passed ({runOutput.percentage}%)
                    </h3>
                    <span className="text-[11px] font-medium text-slate-500">Mock Sandbox Mode</span>
                  </div>
                  <p className="text-xs text-slate-500">{runOutput.disclaimer}</p>
                  <div className="space-y-2">
                    {runOutput.testResults.map((tr: any) => (
                      <div key={tr.testCaseId} className="text-xs flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 last:border-b-0">
                        <span className="flex items-center gap-2">
                          {tr.passed ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <XCircle className="h-3.5 w-3.5 text-red-600" />}
                          {tr.description}
                        </span>
                        <span className="font-mono text-slate-500">{tr.passed ? 'PASS' : 'MISS'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <Modal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title="Submit Assessment?"
          subtitle="Official scores will be computed immediately and synced to your competency records."
        >
          <p className="text-sm text-slate-600">
            {activeAssessment.type === 'mcq'
              ? `You answered ${Object.keys(answers).length} of ${questions.length} questions.`
              : `Your ${selectedLanguage} solution (${code.trim().length} characters) will be evaluated against ${testCases.length} test cases.`}
          </p>
          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Keep Working
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg"
            >
              Confirm &amp; Score
            </button>
          </div>
        </Modal>
      </div>
    );
  }

  // =================== CATALOG / HISTORY VIEW ===================
  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'coding' ? 'Coding & Debugging Challenges' : 'Skill Assessments'}
        subtitle="Demonstrate real competence through timed MCQs, coding challenges, debugging exercises, and practical tasks."
        action={
          <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('catalog')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md ${
                subTab === 'catalog' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
              }`}
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setSubTab('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md ${
                subTab === 'history' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              History ({history.length})
            </button>
          </div>
        }
      />

      {subTab === 'catalog' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assessments by title or skill..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
              />
            </div>
            <div className="md:col-span-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="all">All Types</option>
                <option value="mcq">MCQ Quiz</option>
                <option value="coding">Coding</option>
                <option value="debugging">Debugging</option>
                <option value="practical">Practical</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="all">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <select
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="">All Skills</option>
                {skills.map((s) => (
                  <option key={s.id} value={String(s.id)}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingBlock rows={4} />
          ) : assessments.length === 0 ? (
            <div className="p-10 text-center bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
              No assessments match your current filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assessments.map((a) => (
                <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      <span className="font-medium text-[#4338CA] capitalize">{a.type}</span> · {a.skill_name} · {a.difficulty}
                    </p>
                    <h3 className="mt-1.5 font-display text-base font-semibold text-[#0F172A]">{a.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{a.description}</p>
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 tabular-nums">
                      {a.duration_minutes} min · {a.total_marks} marks
                      {a.bestPercentage !== null && (
                        <span className="text-emerald-700 font-semibold ml-2">· Best {a.bestPercentage}%</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => openAssessment(a.id)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap"
                    >
                      {a.attempted ? 'Retake' : 'Start Assessment'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {history.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No completed assessments yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="text-left font-medium px-6 py-3">Assessment</th>
                    <th className="text-left font-medium px-4 py-3">Skill</th>
                    <th className="text-left font-medium px-4 py-3">Type</th>
                    <th className="text-right font-medium px-4 py-3">Score</th>
                    <th className="text-right font-medium px-4 py-3">Percentage</th>
                    <th className="text-left font-medium px-6 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-medium text-[#0F172A]">
                        {r.assessmentTitle}
                        {r.isDemo && <span className="text-[11px] text-slate-400 ml-2">Demo</span>}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{r.skillName}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 capitalize">{r.evidenceType}</td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-700">{r.score}/{r.maxMarks}</td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0F172A]">{r.percentage}%</td>
                      <td className="px-6 py-3.5 text-xs text-slate-500 tabular-nums">{formatShortDate(r.evaluatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
