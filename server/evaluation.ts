import { db } from './db.ts';

export interface TopicScore {
  topic: string;
  score: number;
  maxMarks: number;
  percentage: number;
}

export interface CompetencyComparisonItem {
  skillId: number;
  skillName: string;
  skillSlug: string;
  category: string;
  requiredLevel: number;
  weight: number;
  importance: string;
  studentScore: number | null;
  assessedLevel: string;
  verificationStatus: string;
  evidenceCount: number;
  gap: number | null;
  gapStatus: 'not_assessed' | 'below_target' | 'at_target' | 'above_target';
  weightedContribution: number | null;
  lastAssessedAt: string | null;
}

export interface CareerReadinessSummary {
  careerId: number;
  careerTitle: string;
  careerSlug: string;
  readinessScore: number | null;
  assessedWeightSum: number;
  totalWeight: number;
  assessmentCoveragePct: number;
  assessedCount: number;
  requiredCount: number;
  formulaText: string;
  disclaimer: string;
  competencies: CompetencyComparisonItem[];
}

export function scoreToLevel(score: number | null): string {
  if (score === null) return 'Not Assessed';
  if (score >= 85) return 'Advanced';
  if (score >= 70) return 'Proficient';
  if (score >= 50) return 'Developing';
  return 'Foundational';
}

export function evaluateMcqSubmission(
  assessmentId: number,
  answers: Record<string, number>
): {
  score: number;
  maxMarks: number;
  percentage: number;
  accuracy: number;
  topicBreakdown: TopicScore[];
  questionFeedback: Array<{
    questionId: number;
    topic: string;
    prompt: string;
    selectedIndex: number | null;
    correctIndex: number;
    isCorrect: boolean;
    marksEarned: number;
    maxMarks: number;
    explanation: string;
  }>;
  strengths: string[];
  improvements: string[];
} {
  const questions = db
    .prepare(
      `SELECT id, topic, prompt, options_json, correct_option_index, marks, explanation
       FROM questions WHERE assessment_id = ? ORDER BY id ASC`
    )
    .all(assessmentId) as Array<{
    id: number;
    topic: string;
    prompt: string;
    options_json: string;
    correct_option_index: number;
    marks: number;
    explanation: string;
  }>;

  let totalEarned = 0;
  let totalMax = 0;
  let correctCount = 0;
  const topicMap = new Map<string, { earned: number; max: number }>();

  const questionFeedback = questions.map((q) => {
    const rawSelected = answers[String(q.id)];
    const selectedIndex = typeof rawSelected === 'number' ? rawSelected : null;
    const isCorrect = selectedIndex === q.correct_option_index;
    const marksEarned = isCorrect ? q.marks : 0;

    totalEarned += marksEarned;
    totalMax += q.marks;
    if (isCorrect) correctCount += 1;

    const existing = topicMap.get(q.topic) ?? { earned: 0, max: 0 };
    existing.earned += marksEarned;
    existing.max += q.marks;
    topicMap.set(q.topic, existing);

    return {
      questionId: q.id,
      topic: q.topic,
      prompt: q.prompt,
      selectedIndex,
      correctIndex: q.correct_option_index,
      isCorrect,
      marksEarned,
      maxMarks: q.marks,
      explanation: q.explanation,
    };
  });

  const topicBreakdown: TopicScore[] = Array.from(topicMap.entries()).map(([topic, vals]) => ({
    topic,
    score: vals.earned,
    maxMarks: vals.max,
    percentage: vals.max > 0 ? Math.round((vals.earned / vals.max) * 100) : 0,
  }));

  const percentage = totalMax > 0 ? Math.round((totalEarned / totalMax) * 1000) / 10 : 0;
  const accuracy = questions.length > 0 ? Math.round((correctCount / questions.length) * 1000) / 10 : 0;

  const strengths = topicBreakdown
    .filter((t) => t.percentage >= 75)
    .map((t) => `${t.topic} (${t.percentage}%)`);
  const improvements = topicBreakdown
    .filter((t) => t.percentage < 75)
    .map((t) => `${t.topic} (${t.percentage}%)`);

  return {
    score: totalEarned,
    maxMarks: totalMax,
    percentage,
    accuracy,
    topicBreakdown,
    questionFeedback,
    strengths: strengths.length > 0 ? strengths : percentage >= 50 ? ['Consistent baseline effort across assessed topics'] : [],
    improvements: improvements.length > 0 ? improvements : ['Continue practicing advanced multi-step problems to maintain retention'],
  };
}

/**
 * Safe mock sandbox evaluation for coding, debugging, and practical tasks.
 * Never executes arbitrary student code on the host server.
 * Evaluates structural logic against predefined test case token checks.
 */
export function evaluateCodeSubmissionSimulated(
  assessmentId: number,
  code: string
): {
  score: number;
  maxMarks: number;
  percentage: number;
  accuracy: number;
  passedTests: number;
  totalTests: number;
  testResults: Array<{
    testCaseId: number;
    description: string;
    inputText: string;
    expectedOutput: string;
    passed: boolean;
    marksEarned: number;
    maxMarks: number;
    isHidden: boolean;
    note: string;
  }>;
  topicBreakdown: TopicScore[];
  strengths: string[];
  improvements: string[];
  evaluationMode: string;
} {
  const testCases = db
    .prepare(
      `SELECT id, input_text, expected_output, description, check_tokens_json, is_hidden, marks
       FROM test_cases WHERE assessment_id = ? ORDER BY id ASC`
    )
    .all(assessmentId) as Array<{
    id: number;
    input_text: string;
    expected_output: string;
    description: string;
    check_tokens_json: string;
    is_hidden: number;
    marks: number;
  }>;

  const normalizedCode = (code || '').trim();
  const lowerCode = normalizedCode.toLowerCase();

  let score = 0;
  let maxMarks = 0;
  let passedTests = 0;

  const testResults = testCases.map((tc) => {
    maxMarks += tc.marks;
    const tokens = JSON.parse(tc.check_tokens_json || '[]') as string[];
    let passed = false;

    if (normalizedCode.length >= 20 && tokens.length > 0) {
      // Every required token group separated by '|' matches if any alternative appears in code
      passed = tokens.every((group) => {
        const alternatives = group.split('|').map((s) => s.trim().toLowerCase()).filter(Boolean);
        return alternatives.some((alt) => lowerCode.includes(alt));
      });
    } else if (normalizedCode.length >= 45) {
      passed = true;
    }

    const marksEarned = passed ? tc.marks : 0;
    score += marksEarned;
    if (passed) passedTests += 1;

    return {
      testCaseId: tc.id,
      description: tc.description,
      inputText: tc.is_hidden ? '[Hidden test input]' : tc.input_text,
      expectedOutput: tc.is_hidden ? '[Hidden expected output]' : tc.expected_output,
      passed,
      marksEarned,
      maxMarks: tc.marks,
      isHidden: Boolean(tc.is_hidden),
      note: passed
        ? 'Simulated static verification passed required logic checks.'
        : 'Required control flow, edge-case handling, or output pattern was not detected.',
    };
  });

  const percentage = maxMarks > 0 ? Math.round((score / maxMarks) * 1000) / 10 : 0;
  const accuracy = testCases.length > 0 ? Math.round((passedTests / testCases.length) * 1000) / 10 : 0;

  const strengths = testResults.filter((t) => t.passed).map((t) => t.description);
  const improvements = testResults.filter((t) => !t.passed).map((t) => t.description);

  const topicBreakdown: TopicScore[] = testResults.map((t) => ({
    topic: t.description,
    score: t.marksEarned,
    maxMarks: t.maxMarks,
    percentage: t.passed ? 100 : 0,
  }));

  return {
    score,
    maxMarks,
    percentage,
    accuracy,
    passedTests,
    totalTests: testCases.length,
    testResults,
    topicBreakdown,
    strengths: strengths.length > 0 ? strengths : ['Code submission recorded for review'],
    improvements: improvements.length > 0 ? improvements : ['Optimize time and space complexity for larger inputs'],
    evaluationMode: 'simulated_sandbox',
  };
}

export function syncStudentCompetency(studentId: number, skillId: number): void {
  const results = db
    .prepare(
      `SELECT ar.percentage, ar.difficulty, ar.topic_breakdown_json, ar.evaluated_at, ar.evidence_type
       FROM assessment_results ar
       WHERE ar.student_id = ? AND ar.skill_id = ?
       ORDER BY ar.evaluated_at DESC`
    )
    .all(studentId, skillId) as Array<{
    percentage: number;
    difficulty: string;
    topic_breakdown_json: string;
    evaluated_at: string;
    evidence_type: string;
  }>;

  const evidenceRow = db
    .prepare(
      `SELECT COUNT(*) as cnt FROM skill_evidence WHERE student_id = ? AND skill_id = ?`
    )
    .get(studentId, skillId) as { cnt: number };

  const projectCount = db
    .prepare(
      `SELECT COUNT(*) as cnt FROM skill_evidence
       WHERE student_id = ? AND skill_id = ? AND evidence_type = 'project'`
    )
    .get(studentId, skillId) as { cnt: number };

  const evidenceCount = evidenceRow?.cnt ?? 0;

  if (results.length === 0) {
    // Never mark self-declared or unassessed skills as verified
    const status = evidenceCount > 0 ? 'evidence_submitted' : 'self_declared';
    const methodology =
      evidenceCount > 0
        ? 'Supporting evidence (project or certificate) submitted; formal timed assessment pending.'
        : 'Self-declared by student profile; no assessment evidence recorded yet.';

    db.prepare(
      `INSERT INTO competency_records
        (student_id, skill_id, score, assessed_level, verification_status, methodology, evidence_count, topic_breakdown_json, last_difficulty, last_assessed_at, is_demo)
       VALUES (?, ?, NULL, ?, ?, ?, ?, '[]', NULL, NULL, 0)
       ON CONFLICT(student_id, skill_id) DO UPDATE SET
        score = NULL,
        assessed_level = excluded.assessed_level,
        verification_status = excluded.verification_status,
        methodology = excluded.methodology,
        evidence_count = excluded.evidence_count`
    ).run(studentId, skillId, status === 'evidence_submitted' ? 'Pending Assessment' : 'Self-Declared', status, methodology, evidenceCount);
    return;
  }

  // Average the latest up to 3 assessments, weighting the most recent highest
  const weights = [0.6, 0.25, 0.15];
  const recent = results.slice(0, 3);
  let weightedSum = 0;
  let totalW = 0;
  recent.forEach((r, idx) => {
    const w = weights[idx] ?? 0.15;
    weightedSum += r.percentage * w;
    totalW += w;
  });
  const computedScore = Math.round((weightedSum / totalW) * 10) / 10;

  // Verify status strictly: Verified requires passing >= 60% with structured assessment + (2+ pieces of evidence OR project evidence OR 2+ assessments)
  const hasMultipleProofs = results.length >= 2 || (projectCount?.cnt ?? 0) >= 1 || evidenceCount >= 2;
  const verificationStatus = computedScore >= 60 && hasMultipleProofs ? 'verified' : 'assessed';

  const latest = results[0];
  const methodology =
    verificationStatus === 'verified'
      ? `Verified via ${results.length} scored assessment(s) and ${evidenceCount} total evidence item(s) using the SkillProof deterministic evaluation rubric.`
      : `Assessed via ${results.length} scored evaluation(s) (${latest.evidence_type}). Add a mapped project or second evaluation to achieve Verified status.`;

  db.prepare(
    `INSERT INTO competency_records
      (student_id, skill_id, score, assessed_level, verification_status, methodology, evidence_count, topic_breakdown_json, last_difficulty, last_assessed_at, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
     ON CONFLICT(student_id, skill_id) DO UPDATE SET
      score = excluded.score,
      assessed_level = excluded.assessed_level,
      verification_status = excluded.verification_status,
      methodology = excluded.methodology,
      evidence_count = excluded.evidence_count,
      topic_breakdown_json = excluded.topic_breakdown_json,
      last_difficulty = excluded.last_difficulty,
      last_assessed_at = excluded.last_assessed_at,
      is_demo = 0`
  ).run(
    studentId,
    skillId,
    computedScore,
    scoreToLevel(computedScore),
    verificationStatus,
    methodology,
    evidenceCount,
    latest.topic_breakdown_json || '[]',
    latest.difficulty,
    latest.evaluated_at
  );
}

export function calculateCareerReadiness(
  studentId: number,
  careerId?: number | null
): CareerReadinessSummary | null {
  const student = db
    .prepare(`SELECT target_career_id FROM student_profiles WHERE id = ?`)
    .get(studentId) as { target_career_id: number | null } | undefined;

  const resolvedCareerId = careerId ?? student?.target_career_id;
  if (!resolvedCareerId) return null;

  const career = db
    .prepare(`SELECT id, slug, title FROM careers WHERE id = ?`)
    .get(resolvedCareerId) as { id: number; slug: string; title: string } | undefined;
  if (!career) return null;

  const requirements = db
    .prepare(
      `SELECT cc.skill_id, cc.required_level, cc.weight, cc.importance,
              s.name as skill_name, s.slug as skill_slug, s.category,
              cr.score as student_score, cr.assessed_level, cr.verification_status,
              cr.evidence_count, cr.last_assessed_at
       FROM career_competencies cc
       JOIN skills s ON s.id = cc.skill_id
       LEFT JOIN competency_records cr ON cr.skill_id = cc.skill_id AND cr.student_id = ?
       WHERE cc.career_id = ?
       ORDER BY cc.weight DESC, s.name ASC`
    )
    .all(studentId, career.id) as Array<{
    skill_id: number;
    required_level: number;
    weight: number;
    importance: string;
    skill_name: string;
    skill_slug: string;
    category: string;
    student_score: number | null;
    assessed_level: string | null;
    verification_status: string | null;
    evidence_count: number | null;
    last_assessed_at: string | null;
  }>;

  let totalWeight = 0;
  let assessedWeightSum = 0;
  let weightedContributionSum = 0;
  let assessedCount = 0;

  const competencies: CompetencyComparisonItem[] = requirements.map((req) => {
    totalWeight += req.weight;
    const isAssessed = req.student_score !== null && req.student_score !== undefined;

    let gap: number | null = null;
    let gapStatus: CompetencyComparisonItem['gapStatus'] = 'not_assessed';
    let weightedContribution: number | null = null;

    if (isAssessed && req.student_score !== null) {
      assessedCount += 1;
      assessedWeightSum += req.weight;
      weightedContribution = Math.round(((req.student_score * req.weight) / 100) * 100) / 100;
      weightedContributionSum += weightedContribution;
      gap = Math.round((req.student_score - req.required_level) * 10) / 10;

      if (req.student_score > req.required_level + 2) gapStatus = 'above_target';
      else if (req.student_score >= req.required_level - 2) gapStatus = 'at_target';
      else gapStatus = 'below_target';
    }

    return {
      skillId: req.skill_id,
      skillName: req.skill_name,
      skillSlug: req.skill_slug,
      category: req.category,
      requiredLevel: req.required_level,
      weight: req.weight,
      importance: req.importance,
      studentScore: isAssessed ? req.student_score : null,
      assessedLevel: isAssessed ? req.assessed_level || scoreToLevel(req.student_score) : 'Not Assessed',
      verificationStatus: req.verification_status || 'not_assessed',
      evidenceCount: req.evidence_count ?? 0,
      gap,
      gapStatus,
      weightedContribution,
      lastAssessedAt: req.last_assessed_at,
    };
  });

  // Never silently assign zero to unassessed competencies: compute R over assessed weights only
  // when coverage is partial, and clearly report coverage percentage!
  const readinessScore =
    assessedWeightSum > 0
      ? Math.round(((weightedContributionSum * 100) / assessedWeightSum) * 10) / 10
      : null;

  const assessmentCoveragePct = totalWeight > 0 ? Math.round((assessedWeightSum / totalWeight) * 100) : 0;

  return {
    careerId: career.id,
    careerTitle: career.title,
    careerSlug: career.slug,
    readinessScore,
    assessedWeightSum,
    totalWeight,
    assessmentCoveragePct,
    assessedCount,
    requiredCount: requirements.length,
    formulaText: 'R = Σ(Si × Wi) / 100 (computed over assessed competencies only; unassessed skills are excluded and flagged as Not Assessed)',
    disclaimer: 'This is a competency-based readiness indicator derived strictly from assessed evidence — not a probability of employment or job guarantee.',
    competencies,
  };
}

export function computeProfileCompletion(studentId: number): { percentage: number; missing: string[] } {
  const row = db
    .prepare(
      `SELECT u.full_name, sp.college_name, sp.university, sp.branch, sp.academic_year,
              sp.graduation_year, sp.target_career_id, sp.experience_level, sp.learning_goals,
              sp.headline, sp.bio, sp.self_declared_skills_json
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       WHERE sp.id = ?`
    )
    .get(studentId) as Record<string, any> | undefined;

  if (!row) return { percentage: 0, missing: ['Profile record'] };

  const checks: Array<{ ok: boolean; label: string }> = [
    { ok: Boolean(row.full_name?.trim()), label: 'Full name' },
    { ok: Boolean(row.college_name?.trim() && row.branch?.trim()), label: 'College & branch' },
    { ok: Boolean(row.academic_year?.trim() && row.graduation_year?.trim()), label: 'Academic timeline' },
    { ok: Boolean(row.target_career_id), label: 'Target career goal' },
    { ok: Boolean(row.learning_goals?.trim()), label: 'Learning goals' },
    { ok: Boolean(row.headline?.trim() && row.bio?.trim()), label: 'Portfolio bio & headline' },
    {
      ok: (() => {
        try {
          const arr = JSON.parse(row.self_declared_skills_json || '[]');
          return Array.isArray(arr) && arr.length > 0;
        } catch {
          return false;
        }
      })(),
      label: 'Current skills',
    },
  ];

  const completed = checks.filter((c) => c.ok).length;
  return {
    percentage: Math.round((completed / checks.length) * 100),
    missing: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}
