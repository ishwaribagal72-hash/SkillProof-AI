import React, { useEffect, useState } from 'react';
import { Sparkles, Plus, Trash2, CheckCircle2, Clock, Circle, ArrowRight, RefreshCw } from 'lucide-react';
import { PageHeader, LoadingBlock, Modal } from '../ui/Primitives';
import { apiFetch, formatShortDate } from '../../lib/api';
import type { AIReport, RoadmapTask } from '../../types';

export function AiAnalysisAndRoadmapView({
  mode,
  onNotify,
  onNavigate,
}: {
  mode: 'ai-analysis' | 'roadmap';
  onNotify: (type: 'success' | 'error', message: string) => void;
  onNavigate: (view: string) => void;
}) {
  const [reports, setReports] = useState<AIReport[]>([]);
  const [activeReport, setActiveReport] = useState<AIReport | null>(null);
  const [generating, setGenerating] = useState(false);
  const [savingRoadmap, setSavingRoadmap] = useState(false);

  const [roadmap, setRoadmap] = useState<any>(null);
  const [tasks, setTasks] = useState<RoadmapTask[]>([]);
  const [progressPct, setProgressPct] = useState(0);
  const [loading, setLoading] = useState(true);

  // Add Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSkill, setNewTaskSkill] = useState('');
  const [newTaskWeek, setNewTaskWeek] = useState(1);
  const [newTaskCategory, setNewTaskCategory] = useState<'study' | 'practice' | 'coding' | 'project' | 'milestone'>('study');
  const [newTaskDaily, setNewTaskDaily] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const [repRes, rmRes] = await Promise.all([
        apiFetch('/api/student/ai-reports'),
        apiFetch('/api/student/roadmap'),
      ]);
      const list = repRes.reports || [];
      setReports(list);
      setActiveReport((prev) => prev || list[0] || null);
      setRoadmap(rmRes.roadmap);
      setTasks(rmRes.tasks || []);
      setProgressPct(rmRes.progressPct || 0);
    } catch (err: any) {
      onNotify('error', err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [mode]);

  async function generateReport() {
    setGenerating(true);
    try {
      const res = await apiFetch('/api/student/ai-analysis', { method: 'POST' });
      const created = res.report as AIReport;
      setReports((prev) => [created, ...prev]);
      setActiveReport(created);
      onNotify('success', 'AI skill-gap report generated from your verified assessment records.');
    } catch (err: any) {
      onNotify('error', err.message || 'AI analysis failed.');
    } finally {
      setGenerating(false);
    }
  }

  async function saveToRoadmap(reportId: number) {
    setSavingRoadmap(true);
    try {
      const res = await apiFetch(`/api/student/roadmap/from-report/${reportId}`, { method: 'POST' });
      onNotify('success', `Roadmap updated with ${res.tasksCreated} weekly goals.`);
      await loadAll();
      onNavigate('roadmap');
    } catch (err: any) {
      onNotify('error', err.message || 'Could not create roadmap.');
    } finally {
      setSavingRoadmap(false);
    }
  }

  async function updateTaskStatus(taskId: number, status: 'todo' | 'in_progress' | 'completed') {
    try {
      await apiFetch(`/api/student/roadmap/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setTasks((prev) => {
        const updated = prev.map((t) => (t.id === taskId ? { ...t, status } : t));
        const done = updated.filter((t) => t.status === 'completed').length;
        setProgressPct(updated.length ? Math.round((done / updated.length) * 100) : 0);
        return updated;
      });
    } catch (err: any) {
      onNotify('error', err.message || 'Could not update task.');
    }
  }

  async function deleteTask(taskId: number) {
    try {
      await apiFetch(`/api/student/roadmap/tasks/${taskId}`, { method: 'DELETE' });
      setTasks((prev) => {
        const updated = prev.filter((t) => t.id !== taskId);
        const done = updated.filter((t) => t.status === 'completed').length;
        setProgressPct(updated.length ? Math.round((done / updated.length) * 100) : 0);
        return updated;
      });
    } catch (err: any) {
      onNotify('error', err.message || 'Could not delete task.');
    }
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/student/roadmap/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: newTaskTitle,
          skillName: newTaskSkill || 'General',
          weekNumber: newTaskWeek,
          category: newTaskCategory,
          dailyActivity: newTaskDaily,
        }),
      });
      setTaskModalOpen(false);
      setNewTaskTitle('');
      setNewTaskSkill('');
      setNewTaskDaily('');
      onNotify('success', 'Task added to your learning roadmap.');
      await loadAll();
    } catch (err: any) {
      onNotify('error', err.message || 'Could not add task.');
    }
  }

  if (loading) return <LoadingBlock rows={5} />;

  // =================== AI ANALYSIS VIEW ===================
  if (mode === 'ai-analysis') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="AI Skill-Gap Analysis"
          subtitle="Powered by Gemini AI grounded strictly in your database assessment scores, evidence counts, and career weights. Never fabricates scores or job guarantees."
          action={
            <button
              type="button"
              disabled={generating}
              onClick={generateReport}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg disabled:opacity-60 whitespace-nowrap"
            >
              {generating ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {generating ? 'Analyzing Evidence...' : activeReport ? 'Regenerate AI Report' : 'Generate AI Report'}
            </button>
          }
        />

        {!activeReport ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
            <Sparkles className="h-9 w-9 text-[#4338CA] mx-auto mb-3" />
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">Generate your first grounded skill-gap report</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              SkillProof sends your actual assessed competency scores, unassessed required skills, and project submissions to Gemini AI to produce prioritized recommendations and a 4-week learning plan.
            </p>
            <button
              type="button"
              disabled={generating}
              onClick={generateReport}
              className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg disabled:opacity-60"
            >
              {generating ? 'Analyzing...' : 'Generate AI Report'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* History Sidebar */}
            <div className="lg:col-span-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 px-1 mb-2">Report History ({reports.length})</p>
              {reports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setActiveReport(rep)}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                    activeReport.id === rep.id
                      ? 'bg-indigo-50 border-[#4338CA]'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#0F172A] truncate">{rep.careerTitle}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {formatShortDate(rep.generatedAt)} · Readiness {rep.readinessScore !== null ? `${rep.readinessScore}%` : 'N/A'}
                  </p>
                </button>
              ))}
            </div>

            {/* Active Report Body */}
            <div className="lg:col-span-9 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-medium text-[#4338CA]">
                      {activeReport.careerTitle} · Generated {formatShortDate(activeReport.generatedAt)} · Model: {activeReport.modelUsed}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#0F172A]">Overall Competency Analysis</h2>
                  </div>
                  <button
                    type="button"
                    disabled={savingRoadmap}
                    onClick={() => saveToRoadmap(activeReport.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg whitespace-nowrap shrink-0"
                  >
                    {savingRoadmap ? 'Saving...' : 'Save as Active Roadmap'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{activeReport.overallAnalysis}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
                  <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-100">
                    <h3 className="text-xs font-semibold text-emerald-900 mb-2">Strongest Competencies</h3>
                    <ul className="space-y-2 text-xs text-emerald-900">
                      {activeReport.strongestCompetencies.map((item, i) => (
                        <li key={i}>
                          <span className="font-semibold">{item.skill}:</span> {item.evidenceSummary}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-amber-50/60 border border-amber-100">
                    <h3 className="text-xs font-semibold text-amber-900 mb-2">Weak Competencies</h3>
                    <ul className="space-y-2 text-xs text-amber-900">
                      {activeReport.weakCompetencies.map((item, i) => (
                        <li key={i}>
                          <span className="font-semibold">{item.skill}:</span> {item.gapReason}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <h3 className="text-xs font-semibold text-[#0F172A] mb-2">Missing / Not Assessed</h3>
                    <ul className="space-y-2 text-xs text-slate-700">
                      {activeReport.missingCompetencies.map((item, i) => (
                        <li key={i}>
                          <span className="font-semibold">{item.skill}:</span> {item.whyItMatters}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Priority Areas & Recommendations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-base font-semibold text-[#0F172A] mb-3">Priority Improvement Areas</h3>
                  <div className="space-y-3">
                    {activeReport.priorityImprovementAreas.map((p, idx) => (
                      <div key={idx} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#0F172A]">{p.skill}</span>
                          <span className={`text-xs font-semibold ${p.priority === 'High' ? 'text-red-700' : p.priority === 'Medium' ? 'text-amber-700' : 'text-slate-600'}`}>
                            {p.priority} Priority
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{p.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-base font-semibold text-[#0F172A] mb-3">Recommended Challenges &amp; Projects</h3>
                  <div className="space-y-3 text-xs">
                    {activeReport.recommendedChallenges.map((ch, idx) => (
                      <div key={idx} className="pb-2.5 border-b border-slate-100">
                        <p className="font-semibold text-[#0F172A]">{ch.title} <span className="font-normal text-slate-500">· {ch.skill} · {ch.difficulty}</span></p>
                        <p className="text-slate-600 mt-0.5">{ch.reason}</p>
                      </div>
                    ))}
                    {activeReport.suggestedProjects.map((pr, idx) => (
                      <div key={idx}>
                        <p className="font-semibold text-[#4338CA]">Project: {pr.title}</p>
                        <p className="text-slate-600 mt-0.5">{pr.outcome}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-1.5">Career-Specific Guidance</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{activeReport.careerAdvice}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =================== LEARNING ROADMAP VIEW ===================
  const columns: Array<{ key: 'todo' | 'in_progress' | 'completed'; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'todo', label: 'To Do', icon: Circle },
    { key: 'in_progress', label: 'In Progress', icon: Clock },
    { key: 'completed', label: 'Completed', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personalized Learning Roadmap"
        subtitle={roadmap?.title || 'Track weekly learning goals, practice tasks, and project milestones.'}
        action={
          <button
            type="button"
            onClick={() => setTaskModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        }
      />

      {/* Progress Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[#0F172A]">Roadmap Completion</span>
            <span className="font-mono font-semibold text-[#4338CA] tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-[#4338CA] rounded-full transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        <p className="text-xs text-slate-600 tabular-nums shrink-0">
          {tasks.filter((t) => t.status === 'completed').length} / {tasks.length} tasks completed
        </p>
      </div>

      {/* 3-Column Kanban Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          const Icon = col.icon;
          return (
            <div key={col.key} className="bg-slate-100/80 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                  <Icon className="h-4 w-4 text-[#4338CA]" />
                  {col.label}
                </span>
                <span className="font-mono text-xs text-slate-500 tabular-nums">{colTasks.length}</span>
              </div>

              {colTasks.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">No tasks here.</p>
              ) : (
                colTasks.map((task) => (
                  <div key={task.id} className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs text-slate-500">
                        Week {task.week_number} · {task.skill_name} · <span className="capitalize">{task.category}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <h4 className="text-sm font-semibold text-[#0F172A] leading-snug">{task.title}</h4>
                    {task.description && <p className="text-xs text-slate-600 leading-relaxed">{task.description}</p>}
                    {task.daily_activity && (
                      <p className="text-[11px] text-[#312E81] bg-indigo-50/60 px-2.5 py-1.5 rounded">
                        Daily: {task.daily_activity}
                      </p>
                    )}
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5">
                      {(['todo', 'in_progress', 'completed'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateTaskStatus(task.id, st)}
                          className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                            task.status === st
                              ? 'bg-[#0F172A] text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {st === 'todo' ? 'To Do' : st === 'in_progress' ? 'Active' : 'Done'}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>

      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Add Learning Task">
        <form onSubmit={createTask} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Task Title</label>
            <input
              type="text"
              required
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Solve 5 SQL window-function problems"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Week</label>
              <input
                type="number"
                min={1}
                max={12}
                value={newTaskWeek}
                onChange={(e) => setNewTaskWeek(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Skill</label>
              <input
                type="text"
                value={newTaskSkill}
                onChange={(e) => setNewTaskSkill(e.target.value)}
                placeholder="SQL"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={newTaskCategory}
                onChange={(e) => setNewTaskCategory(e.target.value as any)}
                className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="study">Study</option>
                <option value="practice">Practice</option>
                <option value="coding">Coding</option>
                <option value="project">Project</option>
                <option value="milestone">Milestone</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Daily Activity</label>
            <input
              type="text"
              value={newTaskDaily}
              onChange={(e) => setNewTaskDaily(e.target.value)}
              placeholder="30 minutes of query practice daily"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTaskModalOpen(false)} className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-[#4338CA] rounded-lg">
              Save Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
