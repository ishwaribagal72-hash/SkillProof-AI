import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { db, initSchema } from './server/db.ts';
import { seedDatabase } from './server/seed.ts';
import {
  hashPassword,
  verifyPassword,
  createSession,
  destroySession,
  hashToken,
  generateVerificationToken,
  requireAuth,
  requireRole,
  isSafeHttpUrl,
  type AuthedRequest,
} from './server/auth.ts';
import {
  evaluateMcqSubmission,
  evaluateCodeSubmissionSimulated,
  syncStudentCompetency,
  calculateCareerReadiness,
  computeProfileCompletion,
} from './server/evaluation.ts';
import {
  generateSkillGapAnalysisAI,
  generateProjectReviewAI,
} from './server/gemini.ts';

// Initialize schema and seed database on startup
initSchema();
seedDatabase();

const app = express();
app.use(express.json({ limit: '2mb' }));

// Helper to safely parse JSON columns
function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getStudentProfileByUserId(userId: number) {
  return db
    .prepare(
      `SELECT sp.*, u.email, u.full_name, u.avatar_url, u.is_demo as user_is_demo,
              c.title as target_career_title, c.slug as target_career_slug
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN careers c ON c.id = sp.target_career_id
       WHERE sp.user_id = ?`
    )
    .get(userId) as Record<string, any> | undefined;
}

function getCollegeProfileByUserId(userId: number) {
  return db
    .prepare(
      `SELECT cp.*, u.email, u.full_name, u.avatar_url
       FROM college_profiles cp
       JOIN users u ON u.id = cp.admin_user_id
       WHERE cp.admin_user_id = ?`
    )
    .get(userId) as Record<string, any> | undefined;
}

function getEmployerProfileByUserId(userId: number) {
  return db
    .prepare(
      `SELECT ep.*, u.email, u.full_name, u.avatar_url
       FROM employer_profiles ep
       JOIN users u ON u.id = ep.user_id
       WHERE ep.user_id = ?`
    )
    .get(userId) as Record<string, any> | undefined;
}

function formatPublicStudentProfile(studentId: number, includePrivate = false) {
  const sp = db
    .prepare(
      `SELECT sp.*, u.full_name, u.avatar_url, u.email,
              c.title as target_career_title, c.slug as target_career_slug
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN careers c ON c.id = sp.target_career_id
       WHERE sp.id = ?`
    )
    .get(studentId) as Record<string, any> | undefined;

  if (!sp) return null;

  const competencies = db
    .prepare(
      `SELECT cr.*, s.name as skill_name, s.slug as skill_slug, s.category
       FROM competency_records cr
       JOIN skills s ON s.id = cr.skill_id
       WHERE cr.student_id = ?
       ORDER BY (cr.score IS NULL), cr.score DESC, s.name ASC`
    )
    .all(studentId) as Array<Record<string, any>>;

  const evidence = db
    .prepare(
      `SELECT se.id, se.skill_id, s.name as skill_name, se.evidence_type, se.title, se.summary,
              se.score_display, se.url, se.file_name, se.verification_label, se.created_at
       FROM skill_evidence se
       JOIN skills s ON s.id = se.skill_id
       WHERE se.student_id = ?
       ORDER BY se.created_at DESC`
    )
    .all(studentId) as Array<Record<string, any>>;

  const projects = db
    .prepare(
      `SELECT p.*, pr.overall_score as review_score, pr.rubric_scores_json, pr.strengths_json,
              pr.improvements_json, pr.is_advisory, pr.review_note
       FROM projects p
       LEFT JOIN (
         SELECT pr1.* FROM project_reviews pr1
         INNER JOIN (SELECT project_id, MAX(id) as max_id FROM project_reviews GROUP BY project_id) pr2
         ON pr1.id = pr2.max_id
       ) pr ON pr.project_id = p.id
       WHERE p.student_id = ?
       ORDER BY p.created_at DESC`
    )
    .all(studentId) as Array<Record<string, any>>;

  const certificates = db
    .prepare(
      `SELECT cert.id, cert.skill_id, s.name as skill_name, cert.title, cert.issuer, cert.issue_date, cert.credential_url, cert.file_name
       FROM certificates cert
       JOIN skills s ON s.id = cert.skill_id
       WHERE cert.student_id = ?
       ORDER BY cert.issue_date DESC`
    )
    .all(studentId) as Array<Record<string, any>>;

  const readiness = calculateCareerReadiness(studentId, sp.target_career_id);

  const result: Record<string, any> = {
    id: sp.id,
    fullName: sp.full_name,
    avatarUrl: sp.avatar_url,
    collegeName: sp.college_name,
    university: sp.university,
    branch: sp.branch,
    academicYear: sp.academic_year,
    graduationYear: sp.graduation_year,
    targetCareerId: sp.target_career_id,
    targetCareerTitle: sp.target_career_title || 'Unselected',
    experienceLevel: sp.experience_level,
    headline: sp.headline,
    bio: sp.bio,
    careerInterests: safeJson<string[]>(sp.career_interests_json, []),
    selfDeclaredSkills: safeJson<string[]>(sp.self_declared_skills_json, []),
    achievements: safeJson<string[]>(sp.achievements_json, []),
    githubUrl: sp.github_url,
    linkedinUrl: sp.linkedin_url,
    discoverable: Boolean(sp.discoverable),
    portfolioPublic: Boolean(sp.portfolio_public),
    isDemo: Boolean(sp.is_demo),
    readiness,
    competencies: competencies.map((c) => ({
      id: c.id,
      skillId: c.skill_id,
      skillName: c.skill_name,
      skillSlug: c.skill_slug,
      category: c.category,
      score: c.score,
      assessedLevel: c.assessed_level,
      verificationStatus: c.verification_status,
      methodology: c.methodology,
      evidenceCount: c.evidence_count,
      topicBreakdown: safeJson(c.topic_breakdown_json, []),
      lastDifficulty: c.last_difficulty,
      lastAssessedAt: c.last_assessed_at,
      isDemo: Boolean(c.is_demo),
    })),
    evidence,
    projects: projects.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      technologies: safeJson<string[]>(p.technologies_json, []),
      skills: safeJson<string[]>(p.skills_json, []),
      githubUrl: p.github_url,
      liveUrl: p.live_url,
      fileName: p.file_name,
      documentationNotes: p.documentation_notes,
      status: p.status,
      createdAt: p.created_at,
      advisoryReview: p.review_score !== null && p.review_score !== undefined
        ? {
            overallScore: p.review_score,
            rubricScores: safeJson(p.rubric_scores_json, {}),
            strengths: safeJson<string[]>(p.strengths_json, []),
            improvements: safeJson<string[]>(p.improvements_json, []),
            isAdvisory: Boolean(p.is_advisory),
            reviewNote: p.review_note,
          }
        : null,
    })),
    certificates,
  };

  if (includePrivate) {
    result.email = sp.email;
    result.learningGoals = sp.learning_goals;
    result.onboardingCompleted = Boolean(sp.onboarding_completed);
  }

  return result;
}

function buildRoleProfile(user: { id: number; role: string }) {
  if (user.role === 'student') {
    const sp = getStudentProfileByUserId(user.id);
    if (!sp) return null;
    return {
      studentId: sp.id,
      collegeId: sp.college_id,
      collegeName: sp.college_name,
      university: sp.university,
      branch: sp.branch,
      academicYear: sp.academic_year,
      graduationYear: sp.graduation_year,
      targetCareerId: sp.target_career_id,
      targetCareerTitle: sp.target_career_title,
      experienceLevel: sp.experience_level,
      learningGoals: sp.learning_goals,
      careerInterests: safeJson<string[]>(sp.career_interests_json, []),
      selfDeclaredSkills: safeJson<string[]>(sp.self_declared_skills_json, []),
      headline: sp.headline,
      bio: sp.bio,
      achievements: safeJson<string[]>(sp.achievements_json, []),
      githubUrl: sp.github_url,
      linkedinUrl: sp.linkedin_url,
      onboardingCompleted: Boolean(sp.onboarding_completed),
      discoverable: Boolean(sp.discoverable),
      portfolioPublic: Boolean(sp.portfolio_public),
      isDemo: Boolean(sp.is_demo),
      profileCompletion: computeProfileCompletion(sp.id),
    };
  }
  if (user.role === 'college') {
    const cp = getCollegeProfileByUserId(user.id);
    if (!cp) return null;
    return {
      collegeId: cp.id,
      collegeName: cp.college_name,
      university: cp.university,
      city: cp.city,
      website: cp.website,
      accreditation: cp.accreditation,
      departments: safeJson<string[]>(cp.departments_json, []),
    };
  }
  if (user.role === 'employer') {
    const ep = getEmployerProfileByUserId(user.id);
    if (!ep) return null;
    return {
      employerId: ep.id,
      companyName: ep.company_name,
      industry: ep.industry,
      companySize: ep.company_size,
      website: ep.website,
      location: ep.location,
      description: ep.description,
      hiringRoles: safeJson<string[]>(ep.hiring_roles_json, []),
      isDemo: Boolean(ep.is_demo),
    };
  }
  return null;
}

// =========================================================================
// 1. PUBLIC ENDPOINTS
// =========================================================================

app.get('/api/public/stats', (_req, res) => {
  const students = (db.prepare(`SELECT COUNT(*) as c FROM student_profiles`).get() as { c: number }).c;
  const assessments = (db.prepare(`SELECT COUNT(*) as c FROM assessments WHERE is_published = 1`).get() as { c: number }).c;
  const completedAssessments = (db.prepare(`SELECT COUNT(*) as c FROM assessment_results`).get() as { c: number }).c;
  const verifiedSkills = (db.prepare(`SELECT COUNT(*) as c FROM competency_records WHERE verification_status = 'verified'`).get() as { c: number }).c;
  const careers = (db.prepare(`SELECT COUNT(*) as c FROM careers`).get() as { c: number }).c;
  const projects = (db.prepare(`SELECT COUNT(*) as c FROM projects`).get() as { c: number }).c;
  const demoCount = (db.prepare(`SELECT COUNT(*) as c FROM student_profiles WHERE is_demo = 1`).get() as { c: number }).c;

  res.json({
    students,
    assessments,
    completedAssessments,
    verifiedSkills,
    careers,
    projects,
    includesDemoData: demoCount > 0,
  });
});

app.get('/api/skills', (_req, res) => {
  const skills = db.prepare(`SELECT id, slug, name, category, description FROM skills ORDER BY category, name`).all();
  res.json({ skills });
});

app.get('/api/careers', (_req, res) => {
  const careers = db.prepare(`SELECT * FROM careers ORDER BY title ASC`).all() as Array<Record<string, any>>;
  const compStmt = db.prepare(
    `SELECT cc.skill_id, s.name as skill_name, s.slug as skill_slug, s.category,
            cc.required_level, cc.weight, cc.importance
     FROM career_competencies cc
     JOIN skills s ON s.id = cc.skill_id
     WHERE cc.career_id = ?
     ORDER BY cc.weight DESC`
  );

  const enriched = careers.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    category: c.category,
    description: c.description,
    demandOutlook: c.demand_outlook,
    technicalSkills: safeJson<string[]>(c.technical_skills_json, []),
    supportingSkills: safeJson<string[]>(c.supporting_skills_json, []),
    suggestedProjects: safeJson<string[]>(c.suggested_projects_json, []),
    learningRoadmap: safeJson<string[]>(c.learning_roadmap_json, []),
    competencies: compStmt.all(c.id),
  }));

  res.json({ careers: enriched });
});

app.get('/api/verify/:token', (req, res) => {
  const token = String(req.params.token || '').trim();
  if (!token || token.length < 10) {
    res.status(404).json({ error: 'Verification link is invalid.' });
    return;
  }

  const link = db
    .prepare(`SELECT * FROM verification_links WHERE token = ?`)
    .get(token) as Record<string, any> | undefined;

  if (!link || !link.is_active) {
    res.status(404).json({ error: 'This verification link has been revoked or does not exist.' });
    return;
  }

  const sp = db
    .prepare(`SELECT portfolio_public FROM student_profiles WHERE id = ?`)
    .get(link.student_id) as { portfolio_public: number } | undefined;

  if (!sp || !sp.portfolio_public) {
    res.status(403).json({
      error: 'This portfolio is currently set to private by the student.',
      isPrivate: true,
    });
    return;
  }

  db.prepare(`UPDATE verification_links SET view_count = view_count + 1 WHERE id = ?`).run(link.id);

  // Strictly exclude private fields (email, password, learning notes)
  const portfolio = formatPublicStudentProfile(link.student_id, false);
  res.json({
    verifiedAt: link.created_at,
    viewCount: (link.view_count ?? 0) + 1,
    visibilityStatus: 'Public & Active',
    portfolio,
  });
});

// =========================================================================
// 2. AUTHENTICATION ENDPOINTS
// =========================================================================

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(120),
  role: z.enum(['student', 'college', 'employer']),
  // Student fields
  collegeName: z.string().trim().max(140).optional(),
  university: z.string().trim().max(140).optional(),
  branch: z.string().trim().max(100).optional(),
  academicYear: z.string().trim().max(50).optional(),
  graduationYear: z.string().trim().max(10).optional(),
  careerInterests: z.array(z.string()).max(10).optional(),
  // College fields
  city: z.string().trim().max(100).optional(),
  // Employer fields
  companyName: z.string().trim().max(140).optional(),
  industry: z.string().trim().max(100).optional(),
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please check your registration details.' });
    return;
  }

  const data = parsed.data;
  const emailLower = data.email.toLowerCase();

  // Password policy: at least 8 chars, 1 letter, 1 digit
  if (!/[A-Za-z]/.test(data.password) || !/\d/.test(data.password)) {
    res.status(400).json({ error: 'Password must contain at least one letter and one number.' });
    return;
  }

  const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(emailLower);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const pwHash = hashPassword(data.password);
  const userInsert = db
    .prepare(`INSERT INTO users (email, password_hash, full_name, role, is_demo) VALUES (?, ?, ?, ?, 0)`)
    .run(emailLower, pwHash, data.fullName, data.role);
  const userId = Number(userInsert.lastInsertRowid);

  if (data.role === 'student') {
    // Link to matching college if exists
    const matchedCollege = data.collegeName
      ? (db.prepare(`SELECT id FROM college_profiles WHERE LOWER(college_name) = LOWER(?) LIMIT 1`).get(data.collegeName) as { id: number } | undefined)
      : undefined;

    const studentInsert = db
      .prepare(
        `INSERT INTO student_profiles (
          user_id, college_id, college_name, university, branch, academic_year, graduation_year,
          career_interests_json, onboarding_completed, discoverable, portfolio_public, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 1, 0)`
      )
      .run(
        userId,
        matchedCollege?.id ?? null,
        data.collegeName || '',
        data.university || '',
        data.branch || '',
        data.academicYear || '',
        data.graduationYear || '',
        JSON.stringify(data.careerInterests || [])
      );
    const studentId = Number(studentInsert.lastInsertRowid);

    // Create initial QR verification link
    db.prepare(`INSERT INTO verification_links (student_id, token, is_active) VALUES (?, ?, 1)`).run(
      studentId,
      generateVerificationToken()
    );

    db.prepare(`INSERT INTO notifications (user_id, title, message, type, action_view) VALUES (?, ?, ?, ?, ?)`).run(
      userId,
      'Welcome to SkillProof AI',
      'Complete your onboarding to pick a target career and unlock your first competency assessment.',
      'system',
      'onboarding'
    );
  } else if (data.role === 'college') {
    db.prepare(
      `INSERT INTO college_profiles (admin_user_id, college_name, university, city, departments_json) VALUES (?, ?, ?, ?, ?)`
    ).run(
      userId,
      data.collegeName || `${data.fullName}'s Institution`,
      data.university || '',
      data.city || '',
      JSON.stringify(['Computer Engineering', 'Information Technology', 'AI & Data Science'])
    );
  } else if (data.role === 'employer') {
    db.prepare(
      `INSERT INTO employer_profiles (user_id, company_name, industry, location, is_demo) VALUES (?, ?, ?, ?, 0)`
    ).run(userId, data.companyName || `${data.fullName} Talent`, data.industry || 'Technology', data.city || '');
  }

  const session = createSession(userId);
  const userObj = { id: userId, email: emailLower, fullName: data.fullName, role: data.role, avatarUrl: null };
  res.status(201).json({
    token: session.token,
    user: userObj,
    profile: buildRoleProfile(userObj),
  });
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email and password.' });
    return;
  }

  const row = db
    .prepare(`SELECT id, email, password_hash, full_name, role, avatar_url FROM users WHERE email = ?`)
    .get(parsed.data.email.toLowerCase()) as
    | { id: number; email: string; password_hash: string; full_name: string; role: string; avatar_url: string | null }
    | undefined;

  if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const session = createSession(row.id);
  const userObj = { id: row.id, email: row.email, fullName: row.full_name, role: row.role, avatarUrl: row.avatar_url };
  res.json({
    token: session.token,
    user: userObj,
    profile: buildRoleProfile(userObj),
  });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.tokenHash) destroySession(req.tokenHash);
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({
    user: req.user,
    profile: req.user ? buildRoleProfile(req.user) : null,
  });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'Please enter a valid registered email address.' });
    return;
  }

  const user = db.prepare(`SELECT id, is_demo FROM users WHERE email = ?`).get(email) as { id: number; is_demo: number } | undefined;
  let recoveryCodePreview: string | undefined;

  if (user) {
    const rawCode = randomBytes(4).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30).toISOString();
    db.prepare(
      `INSERT INTO password_resets (user_id, reset_token_hash, expires_at) VALUES (?, ?, ?)`
    ).run(user.id, hashToken(rawCode), expiresAt);
    recoveryCodePreview = rawCode;
  }

  res.json({
    message: 'If an account matches that email, a password recovery code has been generated. Because no email server is attached in this local prototype, the code is shown below for testing.',
    recoveryCode: recoveryCodePreview || null,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim().toUpperCase();
  const newPassword = String(req.body?.newPassword || '');

  if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
    res.status(400).json({ error: 'New password must be at least 8 characters and include a letter and number.' });
    return;
  }

  const user = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email) as { id: number } | undefined;
  if (!user) {
    res.status(400).json({ error: 'Invalid recovery details.' });
    return;
  }

  const resetRow = db
    .prepare(
      `SELECT id, expires_at FROM password_resets
       WHERE user_id = ? AND reset_token_hash = ? AND used_at IS NULL
       ORDER BY id DESC LIMIT 1`
    )
    .get(user.id, hashToken(code)) as { id: number; expires_at: string } | undefined;

  if (!resetRow || new Date(resetRow.expires_at).getTime() <= Date.now()) {
    res.status(400).json({ error: 'Recovery code is invalid or expired.' });
    return;
  }

  db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(hashPassword(newPassword), user.id);
  db.prepare(`UPDATE password_resets SET used_at = datetime('now') WHERE id = ?`).run(resetRow.id);
  db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(user.id);

  res.json({ message: 'Password updated successfully. You can now sign in with your new password.' });
});

// =========================================================================
// 3. NOTIFICATIONS (All Roles)
// =========================================================================

app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(`SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`)
    .all(req.user!.id);
  res.json({ notifications: rows });
});

app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`).run(id, req.user!.id);
  res.json({ success: true });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`).run(req.user!.id);
  res.json({ success: true });
});

// =========================================================================
// 4. STUDENT ENDPOINTS
// =========================================================================

app.get('/api/student/dashboard', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) {
    res.status(404).json({ error: 'Student profile not found.' });
    return;
  }
  const studentId = sp.id;
  const readiness = calculateCareerReadiness(studentId, sp.target_career_id);
  const profileCompletion = computeProfileCompletion(studentId);

  const competencies = db
    .prepare(
      `SELECT cr.*, s.name as skill_name, s.category
       FROM competency_records cr
       JOIN skills s ON s.id = cr.skill_id
       WHERE cr.student_id = ?
       ORDER BY (cr.score IS NULL), cr.score DESC`
    )
    .all(studentId) as Array<Record<string, any>>;

  const totalPublished = (db.prepare(`SELECT COUNT(*) as c FROM assessments WHERE is_published = 1`).get() as { c: number }).c;
  const completedRows = db
    .prepare(
      `SELECT ar.*, a.title as assessment_title, s.name as skill_name
       FROM assessment_results ar
       JOIN assessments a ON a.id = ar.assessment_id
       JOIN skills s ON s.id = ar.skill_id
       WHERE ar.student_id = ?
       ORDER BY ar.evaluated_at ASC`
    )
    .all(studentId) as Array<Record<string, any>>;

  const completedAssessmentIds = new Set(completedRows.map((r) => r.assessment_id));
  const projectsCount = (db.prepare(`SELECT COUNT(*) as c FROM projects WHERE student_id = ?`).get(studentId) as { c: number }).c;
  const certificatesCount = (db.prepare(`SELECT COUNT(*) as c FROM certificates WHERE student_id = ?`).get(studentId) as { c: number }).c;

  const assigned = sp.college_id
    ? (db
        .prepare(
          `SELECT aa.id, aa.assessment_id, aa.due_date, aa.notes, aa.branch_filter,
                  a.title, a.type, a.difficulty, a.duration_minutes, s.name as skill_name
           FROM assigned_assessments aa
           JOIN assessments a ON a.id = aa.assessment_id
           JOIN skills s ON s.id = a.skill_id
           WHERE aa.college_id = ? AND (aa.branch_filter = 'All' OR aa.branch_filter = ?)
           ORDER BY aa.due_date ASC`
        )
        .all(sp.college_id, sp.branch) as Array<Record<string, any>>)
    : [];

  const upcomingChallenges = db
    .prepare(
      `SELECT a.id, a.title, a.type, a.difficulty, a.duration_minutes, s.name as skill_name
       FROM assessments a
       JOIN skills s ON s.id = a.skill_id
       WHERE a.is_published = 1
       ORDER BY a.id ASC`
    )
    .all()
    .filter((a: any) => !completedAssessmentIds.has(a.id))
    .slice(0, 4);

  const latestReport = db
    .prepare(`SELECT * FROM ai_reports WHERE student_id = ? ORDER BY id DESC LIMIT 1`)
    .get(studentId) as Record<string, any> | undefined;

  const roadmapStats = db
    .prepare(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as done
       FROM roadmap_tasks WHERE student_id = ?`
    )
    .get(studentId) as { total: number; done: number | null };

  const recentEvidence = db
    .prepare(
      `SELECT se.id, se.title, se.evidence_type, se.score_display, se.verification_label, se.created_at, s.name as skill_name
       FROM skill_evidence se
       JOIN skills s ON s.id = se.skill_id
       WHERE se.student_id = ?
       ORDER BY se.created_at DESC
       LIMIT 6`
    )
    .all(studentId);

  const assessedSkillsCount = competencies.filter((c) => c.score !== null).length;
  const verifiedSkillsCount = competencies.filter((c) => c.verification_status === 'verified').length;

  res.json({
    student: buildRoleProfile(req.user!),
    isDemo: Boolean(sp.is_demo),
    metrics: {
      profileCompletionPct: profileCompletion.percentage,
      readinessScore: readiness?.readinessScore ?? null,
      assessmentCoveragePct: readiness?.assessmentCoveragePct ?? 0,
      assessedSkillsCount,
      verifiedSkillsCount,
      completedAssessmentsCount: completedAssessmentIds.size,
      pendingAssessmentsCount: Math.max(0, totalPublished - completedAssessmentIds.size),
      projectsCount,
      certificatesCount,
      roadmapProgressPct: roadmapStats.total > 0 ? Math.round(((roadmapStats.done || 0) / roadmapStats.total) * 100) : 0,
    },
    readiness,
    skillOverview: competencies.map((c) => ({
      skillId: c.skill_id,
      skillName: c.skill_name,
      category: c.category,
      score: c.score,
      assessedLevel: c.assessed_level,
      verificationStatus: c.verification_status,
      evidenceCount: c.evidence_count,
      isDemo: Boolean(c.is_demo),
    })),
    performanceTrend: completedRows.map((r) => ({
      date: String(r.evaluated_at).slice(0, 10),
      title: r.assessment_title,
      skillName: r.skill_name,
      percentage: r.percentage,
      evidenceType: r.evidence_type,
    })),
    assignedAssessments: assigned.map((a) => ({
      ...a,
      completed: completedAssessmentIds.has(a.assessment_id),
    })),
    upcomingChallenges,
    recentActivity: recentEvidence,
    latestAiInsight: latestReport
      ? {
          id: latestReport.id,
          overallAnalysis: latestReport.overall_analysis,
          careerAdvice: latestReport.career_advice,
          generatedAt: latestReport.generated_at,
        }
      : null,
  });
});

app.put('/api/student/profile', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) {
    res.status(404).json({ error: 'Student profile not found.' });
    return;
  }

  const schema = z.object({
    fullName: z.string().trim().min(2).max(100).optional(),
    collegeName: z.string().trim().max(140).optional(),
    university: z.string().trim().max(140).optional(),
    branch: z.string().trim().max(100).optional(),
    academicYear: z.string().trim().max(50).optional(),
    graduationYear: z.string().trim().max(10).optional(),
    targetCareerId: z.number().int().positive().nullable().optional(),
    experienceLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional(),
    learningGoals: z.string().trim().max(1000).optional(),
    careerInterests: z.array(z.string().trim().max(60)).max(12).optional(),
    selfDeclaredSkills: z.array(z.string().trim().max(60)).max(25).optional(),
    headline: z.string().trim().max(160).optional(),
    bio: z.string().trim().max(1200).optional(),
    achievements: z.array(z.string().trim().max(160)).max(12).optional(),
    githubUrl: z.string().trim().max(300).optional(),
    linkedinUrl: z.string().trim().max(300).optional(),
    onboardingCompleted: z.boolean().optional(),
    discoverable: z.boolean().optional(),
    portfolioPublic: z.boolean().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile fields.' });
    return;
  }

  const d = parsed.data;
  if (!isSafeHttpUrl(d.githubUrl) || !isSafeHttpUrl(d.linkedinUrl)) {
    res.status(400).json({ error: 'Links must start with https:// or http://.' });
    return;
  }

  if (d.fullName) {
    db.prepare(`UPDATE users SET full_name = ? WHERE id = ?`).run(d.fullName, req.user!.id);
  }

  db.prepare(
    `UPDATE student_profiles SET
      college_name = COALESCE(?, college_name),
      university = COALESCE(?, university),
      branch = COALESCE(?, branch),
      academic_year = COALESCE(?, academic_year),
      graduation_year = COALESCE(?, graduation_year),
      target_career_id = ?,
      experience_level = COALESCE(?, experience_level),
      learning_goals = COALESCE(?, learning_goals),
      career_interests_json = COALESCE(?, career_interests_json),
      self_declared_skills_json = COALESCE(?, self_declared_skills_json),
      headline = COALESCE(?, headline),
      bio = COALESCE(?, bio),
      achievements_json = COALESCE(?, achievements_json),
      github_url = COALESCE(?, github_url),
      linkedin_url = COALESCE(?, linkedin_url),
      onboarding_completed = COALESCE(?, onboarding_completed),
      discoverable = COALESCE(?, discoverable),
      portfolio_public = COALESCE(?, portfolio_public),
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    d.collegeName ?? null,
    d.university ?? null,
    d.branch ?? null,
    d.academicYear ?? null,
    d.graduationYear ?? null,
    d.targetCareerId !== undefined ? d.targetCareerId : sp.target_career_id,
    d.experienceLevel ?? null,
    d.learningGoals ?? null,
    d.careerInterests ? JSON.stringify(d.careerInterests) : null,
    d.selfDeclaredSkills ? JSON.stringify(d.selfDeclaredSkills) : null,
    d.headline ?? null,
    d.bio ?? null,
    d.achievements ? JSON.stringify(d.achievements) : null,
    d.githubUrl ?? null,
    d.linkedinUrl ?? null,
    d.onboardingCompleted !== undefined ? (d.onboardingCompleted ? 1 : 0) : null,
    d.discoverable !== undefined ? (d.discoverable ? 1 : 0) : null,
    d.portfolioPublic !== undefined ? (d.portfolioPublic ? 1 : 0) : null,
    sp.id
  );

  // Sync self-declared skills into competency_records strictly as self_declared (never verified!)
  if (d.selfDeclaredSkills) {
    const findSkill = db.prepare(`SELECT id FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1`);
    for (const sName of d.selfDeclaredSkills) {
      const sk = findSkill.get(sName) as { id: number } | undefined;
      if (sk) {
        const exists = db.prepare(`SELECT id FROM competency_records WHERE student_id = ? AND skill_id = ?`).get(sp.id, sk.id);
        if (!exists) {
          syncStudentCompetency(sp.id, sk.id);
        }
      }
    }
  }

  const updatedUser = db.prepare(`SELECT id, email, full_name, role, avatar_url FROM users WHERE id = ?`).get(req.user!.id) as Record<string, any>;
  res.json({
    user: { id: updatedUser.id, email: updatedUser.email, fullName: updatedUser.full_name, role: updatedUser.role, avatarUrl: updatedUser.avatar_url },
    profile: buildRoleProfile({ id: updatedUser.id, role: updatedUser.role }),
  });
});

app.get('/api/student/assessments', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const q = String(req.query.q || '').trim().toLowerCase();
  const type = String(req.query.type || '').trim();
  const difficulty = String(req.query.difficulty || '').trim();
  const skillId = req.query.skillId ? Number(req.query.skillId) : null;

  const rows = db
    .prepare(
      `SELECT a.id, a.slug, a.title, a.skill_id, s.name as skill_name, s.category as skill_category,
              a.type, a.difficulty, a.duration_minutes, a.total_marks, a.description, a.language
       FROM assessments a
       JOIN skills s ON s.id = a.skill_id
       WHERE a.is_published = 1
       ORDER BY a.id ASC`
    )
    .all() as Array<Record<string, any>>;

  const bestResults = db
    .prepare(
      `SELECT assessment_id, MAX(percentage) as best_pct, COUNT(*) as attempts, MAX(evaluated_at) as last_taken
       FROM assessment_results
       WHERE student_id = ?
       GROUP BY assessment_id`
    )
    .all(sp.id) as Array<{ assessment_id: number; best_pct: number; attempts: number; last_taken: string }>;

  const resultMap = new Map(bestResults.map((r) => [r.assessment_id, r]));

  const filtered = rows
    .filter((a) => (!type || type === 'all' || a.type === type))
    .filter((a) => (!difficulty || difficulty === 'all' || a.difficulty === difficulty))
    .filter((a) => (!skillId || a.skill_id === skillId))
    .filter((a) => (!q || a.title.toLowerCase().includes(q) || a.skill_name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)))
    .map((a) => {
      const r = resultMap.get(a.id);
      return {
        ...a,
        attempted: Boolean(r),
        attempts: r?.attempts ?? 0,
        bestPercentage: r?.best_pct ?? null,
        lastTaken: r?.last_taken ?? null,
      };
    });

  res.json({ assessments: filtered });
});

app.get('/api/student/assessments/:id', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const assessment = db
    .prepare(
      `SELECT a.id, a.slug, a.title, a.skill_id, s.name as skill_name, a.type, a.difficulty,
              a.duration_minutes, a.total_marks, a.description, a.instructions, a.language,
              a.starter_code, a.problem_statement, a.examples_json
       FROM assessments a
       JOIN skills s ON s.id = a.skill_id
       WHERE a.id = ? AND a.is_published = 1`
    )
    .get(id) as Record<string, any> | undefined;

  if (!assessment) {
    res.status(404).json({ error: 'Assessment not found.' });
    return;
  }

  let questions: Array<Record<string, any>> = [];
  let testCases: Array<Record<string, any>> = [];

  if (assessment.type === 'mcq') {
    const rawQs = db
      .prepare(`SELECT id, topic, prompt, code_snippet, options_json, marks FROM questions WHERE assessment_id = ? ORDER BY id ASC`)
      .all(id) as Array<Record<string, any>>;
    questions = rawQs.map((q) => ({
      id: q.id,
      topic: q.topic,
      prompt: q.prompt,
      codeSnippet: q.code_snippet,
      options: safeJson<string[]>(q.options_json, []),
      marks: q.marks,
    }));
  } else {
    const rawTCs = db
      .prepare(`SELECT id, input_text, expected_output, description, is_hidden, marks FROM test_cases WHERE assessment_id = ? ORDER BY id ASC`)
      .all(id) as Array<Record<string, any>>;
    testCases = rawTCs.map((tc) => ({
      id: tc.id,
      description: tc.description,
      inputText: tc.is_hidden ? '[Hidden test input]' : tc.input_text,
      expectedOutput: tc.is_hidden ? '[Hidden expected output]' : tc.expected_output,
      isHidden: Boolean(tc.is_hidden),
      marks: tc.marks,
    }));
  }

  res.json({
    assessment: {
      ...assessment,
      examples: safeJson(assessment.examples_json, []),
      evaluationNotice:
        assessment.type === 'mcq'
          ? 'Automatic deterministic scoring'
          : 'Simulated verification sandbox — student code is never executed directly on the host server.',
    },
    questions,
    testCases,
  });
});

app.post('/api/student/assessments/:id/run', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const code = String(req.body?.code || '');
  const assessment = db.prepare(`SELECT id, type FROM assessments WHERE id = ?`).get(id) as { id: number; type: string } | undefined;
  if (!assessment || assessment.type === 'mcq') {
    res.status(400).json({ error: 'Test run is available only for coding, debugging, and practical challenges.' });
    return;
  }

  const evaluation = evaluateCodeSubmissionSimulated(id, code);
  res.json({
    ...evaluation,
    disclaimer: 'Mock / simulated evaluation mode: SkillProof checks structural logic safely without executing arbitrary code on the server.',
  });
});

app.post('/api/student/assessments/:id/submit', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const assessment = db
    .prepare(`SELECT * FROM assessments WHERE id = ? AND is_published = 1`)
    .get(id) as Record<string, any> | undefined;
  if (!assessment) {
    res.status(404).json({ error: 'Assessment not found.' });
    return;
  }

  const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
  const submittedCode = typeof req.body?.code === 'string' ? req.body.code : null;
  const language = typeof req.body?.language === 'string' ? req.body.language : assessment.language;

  const subRes = db
    .prepare(
      `INSERT INTO submissions (assessment_id, student_id, answers_json, submitted_code, language, status)
       VALUES (?, ?, ?, ?, ?, 'evaluated')`
    )
    .run(id, sp.id, JSON.stringify(answers), submittedCode, language);
  const submissionId = Number(subRes.lastInsertRowid);

  let savedResult: Record<string, any>;

  if (assessment.type === 'mcq') {
    const evalOut = evaluateMcqSubmission(id, answers);
    const resultInsert = db
      .prepare(
        `INSERT INTO assessment_results (
          submission_id, assessment_id, student_id, skill_id, score, max_marks, percentage, accuracy,
          difficulty, evidence_type, topic_breakdown_json, question_feedback_json, test_results_json,
          passed_tests, total_tests, strengths_json, improvements_json, evaluation_mode, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'assessment', ?, ?, '[]', 0, 0, ?, ?, 'deterministic', 0)`
      )
      .run(
        submissionId, id, sp.id, assessment.skill_id, evalOut.score, evalOut.maxMarks,
        evalOut.percentage, evalOut.accuracy, assessment.difficulty,
        JSON.stringify(evalOut.topicBreakdown), JSON.stringify(evalOut.questionFeedback),
        JSON.stringify(evalOut.strengths), JSON.stringify(evalOut.improvements)
      );
    const resultId = Number(resultInsert.lastInsertRowid);

    db.prepare(
      `INSERT INTO skill_evidence (student_id, skill_id, evidence_type, ref_id, title, summary, score_display, verification_label)
       VALUES (?, ?, 'assessment', ?, ?, ?, ?, 'Assessed via Rubric')`
    ).run(
      sp.id, assessment.skill_id, resultId, assessment.title,
      `Scored ${evalOut.score}/${evalOut.maxMarks} (${evalOut.percentage}%) on timed MCQ assessment.`,
      `${evalOut.percentage}%`
    );

    savedResult = {
      id: resultId,
      assessmentTitle: assessment.title,
      type: 'mcq',
      difficulty: assessment.difficulty,
      ...evalOut,
      evaluationMode: 'deterministic',
    };
  } else {
    const evalOut = evaluateCodeSubmissionSimulated(id, submittedCode || '');
    const evidenceType = assessment.type === 'debugging' ? 'debugging' : assessment.type === 'practical' ? 'practical' : 'coding';

    const resultInsert = db
      .prepare(
        `INSERT INTO assessment_results (
          submission_id, assessment_id, student_id, skill_id, score, max_marks, percentage, accuracy,
          difficulty, evidence_type, topic_breakdown_json, question_feedback_json, test_results_json,
          passed_tests, total_tests, strengths_json, improvements_json, evaluation_mode, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, 'simulated_sandbox', 0)`
      )
      .run(
        submissionId, id, sp.id, assessment.skill_id, evalOut.score, evalOut.maxMarks,
        evalOut.percentage, evalOut.accuracy, assessment.difficulty, evidenceType,
        JSON.stringify(evalOut.topicBreakdown), JSON.stringify(evalOut.testResults),
        evalOut.passedTests, evalOut.totalTests,
        JSON.stringify(evalOut.strengths), JSON.stringify(evalOut.improvements)
      );
    const resultId = Number(resultInsert.lastInsertRowid);

    db.prepare(
      `INSERT INTO skill_evidence (student_id, skill_id, evidence_type, ref_id, title, summary, score_display, verification_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Simulated Sandbox Evaluation')`
    ).run(
      sp.id, assessment.skill_id, evidenceType, resultId, assessment.title,
      `Passed ${evalOut.passedTests}/${evalOut.totalTests} simulated test cases (${evalOut.percentage}%).`,
      `${evalOut.percentage}%`
    );

    savedResult = {
      id: resultId,
      assessmentTitle: assessment.title,
      type: assessment.type,
      difficulty: assessment.difficulty,
      solutionExplanation: assessment.solution_explanation,
      ...evalOut,
    };
  }

  // Recalculate competency record and notify student
  syncStudentCompetency(sp.id, assessment.skill_id);
  const readiness = calculateCareerReadiness(sp.id, sp.target_career_id);

  db.prepare(
    `INSERT INTO notifications (user_id, title, message, type, action_view) VALUES (?, ?, ?, 'result', 'competencies')`
  ).run(
    req.user!.id,
    `Assessment evaluated: ${assessment.title}`,
    `Official score: ${savedResult.score}/${savedResult.maxMarks} (${savedResult.percentage}%). Your competency record and career readiness have been updated.`
  );

  res.json({ result: savedResult, readiness });
});

app.get('/api/student/results', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const rows = db
    .prepare(
      `SELECT ar.*, a.title as assessment_title, a.type as assessment_type, s.name as skill_name
       FROM assessment_results ar
       JOIN assessments a ON a.id = ar.assessment_id
       JOIN skills s ON s.id = ar.skill_id
       WHERE ar.student_id = ?
       ORDER BY ar.evaluated_at DESC`
    )
    .all(sp.id) as Array<Record<string, any>>;

  res.json({
    results: rows.map((r) => ({
      id: r.id,
      assessmentId: r.assessment_id,
      assessmentTitle: r.assessment_title,
      assessmentType: r.assessment_type,
      skillName: r.skill_name,
      score: r.score,
      maxMarks: r.max_marks,
      percentage: r.percentage,
      accuracy: r.accuracy,
      difficulty: r.difficulty,
      evidenceType: r.evidence_type,
      passedTests: r.passed_tests,
      totalTests: r.total_tests,
      evaluationMode: r.evaluation_mode,
      evaluatedAt: r.evaluated_at,
      topicBreakdown: safeJson(r.topic_breakdown_json, []),
      strengths: safeJson<string[]>(r.strengths_json, []),
      improvements: safeJson<string[]>(r.improvements_json, []),
      isDemo: Boolean(r.is_demo),
    })),
  });
});

app.get('/api/student/competencies', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const competencies = db
    .prepare(
      `SELECT cr.*, s.name as skill_name, s.slug as skill_slug, s.category
       FROM competency_records cr
       JOIN skills s ON s.id = cr.skill_id
       WHERE cr.student_id = ?
       ORDER BY (cr.score IS NULL), cr.score DESC, s.name ASC`
    )
    .all(sp.id) as Array<Record<string, any>>;

  const evidence = db
    .prepare(
      `SELECT se.*, s.name as skill_name
       FROM skill_evidence se
       JOIN skills s ON s.id = se.skill_id
       WHERE se.student_id = ?
       ORDER BY se.created_at DESC`
    )
    .all(sp.id);

  const readiness = calculateCareerReadiness(sp.id, sp.target_career_id);

  res.json({
    competencies: competencies.map((c) => ({
      id: c.id,
      skillId: c.skill_id,
      skillName: c.skill_name,
      category: c.category,
      score: c.score,
      assessedLevel: c.assessed_level,
      verificationStatus: c.verification_status,
      methodology: c.methodology,
      evidenceCount: c.evidence_count,
      topicBreakdown: safeJson(c.topic_breakdown_json, []),
      lastDifficulty: c.last_difficulty,
      lastAssessedAt: c.last_assessed_at,
      isDemo: Boolean(c.is_demo),
    })),
    evidence,
    readiness,
  });
});

app.get('/api/student/ai-reports', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const rows = db
    .prepare(
      `SELECT r.*, c.title as career_title
       FROM ai_reports r
       JOIN careers c ON c.id = r.career_id
       WHERE r.student_id = ?
       ORDER BY r.id DESC`
    )
    .all(sp.id) as Array<Record<string, any>>;

  res.json({
    reports: rows.map((r) => ({
      id: r.id,
      careerId: r.career_id,
      careerTitle: r.career_title,
      readinessScore: r.readiness_score,
      overallAnalysis: r.overall_analysis,
      strongestCompetencies: safeJson(r.strongest_json, []),
      weakCompetencies: safeJson(r.weak_json, []),
      missingCompetencies: safeJson(r.missing_json, []),
      priorityImprovementAreas: safeJson(r.priority_areas_json, []),
      recommendedTopics: safeJson(r.recommended_topics_json, []),
      recommendedChallenges: safeJson(r.recommended_challenges_json, []),
      suggestedProjects: safeJson(r.suggested_projects_json, []),
      careerAdvice: r.career_advice,
      roadmapSteps: safeJson(r.roadmap_steps_json, []),
      modelUsed: r.model_used,
      generatedAt: r.generated_at,
    })),
  });
});

app.post('/api/student/ai-analysis', requireAuth, requireRole('student'), async (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  if (!sp.target_career_id) {
    res.status(400).json({ error: 'Please select a target career goal before generating a skill-gap report.' });
    return;
  }

  const readiness = calculateCareerReadiness(sp.id, sp.target_career_id);
  if (!readiness) {
    res.status(400).json({ error: 'Could not load competency framework for your selected career.' });
    return;
  }

  const projects = (
    db.prepare(`SELECT title, technologies_json, skills_json FROM projects WHERE student_id = ?`).all(sp.id) as Array<Record<string, any>>
  ).map((p) => ({
    title: p.title,
    technologies: safeJson<string[]>(p.technologies_json, []),
    skills: safeJson<string[]>(p.skills_json, []),
  }));

  try {
    const { data, modelUsed } = await generateSkillGapAnalysisAI({
      studentName: req.user!.fullName,
      careerTitle: readiness.careerTitle,
      readinessScore: readiness.readinessScore,
      assessmentCoveragePct: readiness.assessmentCoveragePct,
      competencies: readiness.competencies.map((c) => ({
        skillName: c.skillName,
        requiredLevel: c.requiredLevel,
        weight: c.weight,
        studentScore: c.studentScore,
        verificationStatus: c.verificationStatus,
        evidenceCount: c.evidenceCount,
        gapStatus: c.gapStatus,
      })),
      projects,
      learningGoals: sp.learning_goals || 'Build verified practical readiness.',
    });

    const insert = db
      .prepare(
        `INSERT INTO ai_reports (
          student_id, career_id, readiness_score, overall_analysis, strongest_json, weak_json,
          missing_json, priority_areas_json, recommended_topics_json, recommended_challenges_json,
          suggested_projects_json, career_advice, roadmap_steps_json, model_used
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        sp.id, sp.target_career_id, readiness.readinessScore, data.overallAnalysis,
        JSON.stringify(data.strongestCompetencies), JSON.stringify(data.weakCompetencies),
        JSON.stringify(data.missingCompetencies), JSON.stringify(data.priorityImprovementAreas),
        JSON.stringify(data.recommendedTopics), JSON.stringify(data.recommendedChallenges),
        JSON.stringify(data.suggestedProjects), data.careerAdvice,
        JSON.stringify(data.roadmapSteps), modelUsed
      );

    db.prepare(
      `INSERT INTO notifications (user_id, title, message, type, action_view) VALUES (?, ?, ?, 'ai', 'ai-analysis')`
    ).run(
      req.user!.id,
      'AI skill-gap report generated',
      `Your personalized competency analysis for ${readiness.careerTitle} is ready to review and convert into a roadmap.`
    );

    res.status(201).json({
      report: {
        id: Number(insert.lastInsertRowid),
        careerId: sp.target_career_id,
        careerTitle: readiness.careerTitle,
        readinessScore: readiness.readinessScore,
        ...data,
        modelUsed,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.error('Gemini skill-gap error:', err);
    res.status(502).json({
      error: err?.message || 'Unable to generate AI analysis right now. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
});

app.get('/api/student/roadmap', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const roadmap = db
    .prepare(`SELECT * FROM learning_roadmaps WHERE student_id = ? ORDER BY id DESC LIMIT 1`)
    .get(sp.id) as Record<string, any> | undefined;

  if (!roadmap) {
    res.json({ roadmap: null, tasks: [], progressPct: 0 });
    return;
  }

  const tasks = db
    .prepare(`SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY week_number ASC, sort_order ASC, id ASC`)
    .all(roadmap.id) as Array<Record<string, any>>;

  const doneCount = tasks.filter((t) => t.status === 'completed').length;
  res.json({
    roadmap,
    tasks,
    progressPct: tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0,
  });
});

app.post('/api/student/roadmap/from-report/:reportId', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const reportId = Number(req.params.reportId);
  const report = db
    .prepare(`SELECT r.*, c.title as career_title FROM ai_reports r JOIN careers c ON c.id = r.career_id WHERE r.id = ? AND r.student_id = ?`)
    .get(reportId, sp.id) as Record<string, any> | undefined;

  if (!report) {
    res.status(404).json({ error: 'AI report not found.' });
    return;
  }

  const steps = safeJson<Array<Record<string, any>>>(report.roadmap_steps_json, []);
  const rInsert = db
    .prepare(`INSERT INTO learning_roadmaps (student_id, career_id, title, source_report_id) VALUES (?, ?, ?, ?)`)
    .run(sp.id, report.career_id, `${report.career_title} — Personalized Roadmap`, report.id);
  const roadmapId = Number(rInsert.lastInsertRowid);

  const insertTask = db.prepare(
    `INSERT INTO roadmap_tasks (roadmap_id, student_id, week_number, title, description, category, skill_name, daily_activity, status, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'todo', ?)`
  );
  steps.forEach((s, idx) => {
    insertTask.run(
      roadmapId, sp.id, Number(s.weekNumber) || 1, String(s.title || 'Study goal'),
      String(s.description || ''), String(s.category || 'study'), String(s.skillName || 'General'),
      String(s.dailyActivity || ''), idx + 1
    );
  });

  db.prepare(`INSERT INTO notifications (user_id, title, message, type, action_view) VALUES (?, ?, ?, 'roadmap', 'roadmap')`).run(
    req.user!.id,
    'Learning roadmap updated',
    `Created ${steps.length} actionable milestones from your latest ${report.career_title} AI analysis.`
  );

  res.status(201).json({ roadmapId, tasksCreated: steps.length });
});

app.post('/api/student/roadmap/tasks', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const schema = z.object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().max(400).optional(),
    weekNumber: z.number().int().min(1).max(12).optional(),
    category: z.enum(['study', 'practice', 'coding', 'project', 'milestone']).optional(),
    skillName: z.string().trim().max(60).optional(),
    dailyActivity: z.string().trim().max(240).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid task.' });

  let roadmap = db.prepare(`SELECT id FROM learning_roadmaps WHERE student_id = ? ORDER BY id DESC LIMIT 1`).get(sp.id) as { id: number } | undefined;
  if (!roadmap) {
    const ins = db.prepare(`INSERT INTO learning_roadmaps (student_id, career_id, title) VALUES (?, ?, ?)`).run(
      sp.id, sp.target_career_id, 'My Career Learning Roadmap'
    );
    roadmap = { id: Number(ins.lastInsertRowid) };
  }

  const d = parsed.data;
  const insTask = db
    .prepare(
      `INSERT INTO roadmap_tasks (roadmap_id, student_id, week_number, title, description, category, skill_name, daily_activity, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'todo')`
    )
    .run(roadmap.id, sp.id, d.weekNumber ?? 1, d.title, d.description || '', d.category || 'study', d.skillName || 'General', d.dailyActivity || '');

  res.status(201).json({ taskId: Number(insTask.lastInsertRowid) });
});

app.patch('/api/student/roadmap/tasks/:taskId', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const taskId = Number(req.params.taskId);
  const status = String(req.body?.status || '');
  if (!['todo', 'in_progress', 'completed'].includes(status)) {
    res.status(400).json({ error: 'Invalid status value.' });
    return;
  }

  const result = db
    .prepare(`UPDATE roadmap_tasks SET status = ?, updated_at = datetime('now') WHERE id = ? AND student_id = ?`)
    .run(status, taskId, sp.id);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  res.json({ success: true });
});

app.delete('/api/student/roadmap/tasks/:taskId', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  db.prepare(`DELETE FROM roadmap_tasks WHERE id = ? AND student_id = ?`).run(Number(req.params.taskId), sp.id);
  res.json({ success: true });
});

app.get('/api/student/projects', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const projects = db
    .prepare(`SELECT * FROM projects WHERE student_id = ? ORDER BY created_at DESC`)
    .all(sp.id) as Array<Record<string, any>>;

  const reviewStmt = db.prepare(`SELECT * FROM project_reviews WHERE project_id = ? ORDER BY id DESC LIMIT 1`);
  res.json({
    projects: projects.map((p) => {
      const r = reviewStmt.get(p.id) as Record<string, any> | undefined;
      return {
        id: p.id,
        title: p.title,
        description: p.description,
        technologies: safeJson<string[]>(p.technologies_json, []),
        skills: safeJson<string[]>(p.skills_json, []),
        githubUrl: p.github_url,
        liveUrl: p.live_url,
        fileName: p.file_name,
        documentationNotes: p.documentation_notes,
        status: p.status,
        createdAt: p.created_at,
        review: r
          ? {
              id: r.id,
              overallScore: r.overall_score,
              rubricScores: safeJson(r.rubric_scores_json, {}),
              strengths: safeJson<string[]>(r.strengths_json, []),
              improvements: safeJson<string[]>(r.improvements_json, []),
              missingDocumentation: safeJson<string[]>(r.missing_docs_json, []),
              demonstratedSkills: safeJson<string[]>(r.demonstrated_skills_json, []),
              suggestedNextSteps: safeJson<string[]>(r.next_steps_json, []),
              reviewNote: r.review_note,
              isAdvisory: Boolean(r.is_advisory),
              modelUsed: r.model_used,
              createdAt: r.created_at,
            }
          : null,
      };
    }),
  });
});

app.post('/api/student/projects', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const schema = z.object({
    title: z.string().trim().min(3).max(140),
    description: z.string().trim().min(15).max(2000),
    technologies: z.array(z.string().trim().max(40)).max(15).default([]),
    skills: z.array(z.string().trim().max(60)).min(1).max(10),
    githubUrl: z.string().trim().max(300).optional(),
    liveUrl: z.string().trim().max(300).optional(),
    fileName: z.string().trim().max(180).optional(),
    documentationNotes: z.string().trim().max(1500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data.' });

  const d = parsed.data;
  if (!isSafeHttpUrl(d.githubUrl) || !isSafeHttpUrl(d.liveUrl)) {
    return res.status(400).json({ error: 'Repository and demo links must use https:// or http://.' });
  }

  const ins = db
    .prepare(
      `INSERT INTO projects (student_id, title, description, technologies_json, github_url, live_url, skills_json, file_name, documentation_notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`
    )
    .run(
      sp.id, d.title, d.description, JSON.stringify(d.technologies),
      d.githubUrl || '', d.liveUrl || '', JSON.stringify(d.skills), d.fileName || null, d.documentationNotes || ''
    );
  const projectId = Number(ins.lastInsertRowid);

  // Map project evidence to skills
  const findSkill = db.prepare(`SELECT id FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1`);
  for (const sName of d.skills) {
    const sk = findSkill.get(sName) as { id: number } | undefined;
    if (sk) {
      db.prepare(
        `INSERT INTO skill_evidence (student_id, skill_id, evidence_type, ref_id, title, summary, score_display, url, file_name, verification_label)
         VALUES (?, ?, 'project', ?, ?, ?, 'Project Linked', ?, ?, 'Evidence Submitted')`
      ).run(sp.id, sk.id, projectId, d.title, `Submitted project mapped to ${sName}.`, d.githubUrl || null, d.fileName || null);
      syncStudentCompetency(sp.id, sk.id);
    }
  }

  res.status(201).json({ projectId });
});

app.post('/api/student/projects/:id/review', requireAuth, requireRole('student'), async (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const projectId = Number(req.params.id);
  const proj = db.prepare(`SELECT * FROM projects WHERE id = ? AND student_id = ?`).get(projectId, sp.id) as Record<string, any> | undefined;
  if (!proj) return res.status(404).json({ error: 'Project not found.' });

  try {
    const { data, modelUsed } = await generateProjectReviewAI({
      title: proj.title,
      description: proj.description,
      technologies: safeJson<string[]>(proj.technologies_json, []),
      skills: safeJson<string[]>(proj.skills_json, []),
      githubUrl: proj.github_url || '',
      liveUrl: proj.live_url || '',
      documentationNotes: proj.documentation_notes || '',
      fileName: proj.file_name || null,
    });

    const ins = db
      .prepare(
        `INSERT INTO project_reviews (
          project_id, rubric_scores_json, overall_score, strengths_json, improvements_json,
          missing_docs_json, demonstrated_skills_json, next_steps_json, review_note, is_advisory, model_used
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .run(
        projectId, JSON.stringify(data.rubricScores), data.overallScore,
        JSON.stringify(data.strengths), JSON.stringify(data.improvements),
        JSON.stringify(data.missingDocumentation), JSON.stringify(data.demonstratedSkills),
        JSON.stringify(data.suggestedNextSteps), data.reviewNote, modelUsed
      );

    db.prepare(`UPDATE projects SET status = 'reviewed', updated_at = datetime('now') WHERE id = ?`).run(projectId);
    db.prepare(`INSERT INTO notifications (user_id, title, message, type, action_view) VALUES (?, ?, ?, 'project', 'projects')`).run(
      req.user!.id,
      `Advisory review ready: ${proj.title}`,
      `Rubric evaluation completed (${data.overallScore}/100 advisory). Review feedback notes and suggested improvements.`
    );

    res.status(201).json({
      review: {
        id: Number(ins.lastInsertRowid),
        ...data,
        isAdvisory: true,
        modelUsed,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.error('Gemini project review error:', err);
    res.status(502).json({
      error: err?.message || 'Unable to generate AI project review right now. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
});

app.delete('/api/student/projects/:id', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const projectId = Number(req.params.id);
  const affectedSkills = db
    .prepare(`SELECT DISTINCT skill_id FROM skill_evidence WHERE student_id = ? AND evidence_type = 'project' AND ref_id = ?`)
    .all(sp.id, projectId) as Array<{ skill_id: number }>;

  db.prepare(`DELETE FROM skill_evidence WHERE student_id = ? AND evidence_type = 'project' AND ref_id = ?`).run(sp.id, projectId);
  db.prepare(`DELETE FROM projects WHERE id = ? AND student_id = ?`).run(projectId, sp.id);
  affectedSkills.forEach((s) => syncStudentCompetency(sp.id, s.skill_id));

  res.json({ success: true });
});

app.get('/api/student/certificates', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const certificates = db
    .prepare(
      `SELECT cert.*, s.name as skill_name
       FROM certificates cert
       JOIN skills s ON s.id = cert.skill_id
       WHERE cert.student_id = ?
       ORDER BY cert.issue_date DESC`
    )
    .all(sp.id);
  res.json({ certificates });
});

app.post('/api/student/certificates', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const schema = z.object({
    skillId: z.number().int().positive(),
    title: z.string().trim().min(3).max(150),
    issuer: z.string().trim().min(2).max(120),
    issueDate: z.string().trim().min(4).max(30),
    credentialUrl: z.string().trim().max(300).optional(),
    fileName: z.string().trim().max(180).optional(),
    notes: z.string().trim().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid certificate.' });

  const d = parsed.data;
  if (!isSafeHttpUrl(d.credentialUrl)) return res.status(400).json({ error: 'Credential URL must use https:// or http://.' });

  const ins = db
    .prepare(
      `INSERT INTO certificates (student_id, skill_id, title, issuer, issue_date, credential_url, file_name, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(sp.id, d.skillId, d.title, d.issuer, d.issueDate, d.credentialUrl || null, d.fileName || null, d.notes || null);
  const certId = Number(ins.lastInsertRowid);

  db.prepare(
    `INSERT INTO skill_evidence (student_id, skill_id, evidence_type, ref_id, title, summary, score_display, url, file_name, verification_label)
     VALUES (?, ?, 'certificate', ?, ?, ?, 'Uploaded', ?, ?, 'Evidence Submitted')`
  ).run(sp.id, d.skillId, certId, d.title, `Issued by ${d.issuer} (${d.issueDate}). Supporting evidence only.`, d.credentialUrl || null, d.fileName || null);

  syncStudentCompetency(sp.id, d.skillId);
  res.status(201).json({ certificateId: certId });
});

app.delete('/api/student/certificates/:id', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  const certId = Number(req.params.id);
  const cert = db.prepare(`SELECT skill_id FROM certificates WHERE id = ? AND student_id = ?`).get(certId, sp.id) as { skill_id: number } | undefined;
  db.prepare(`DELETE FROM skill_evidence WHERE student_id = ? AND evidence_type = 'certificate' AND ref_id = ?`).run(sp.id, certId);
  db.prepare(`DELETE FROM certificates WHERE id = ? AND student_id = ?`).run(certId, sp.id);
  if (cert) syncStudentCompetency(sp.id, cert.skill_id);
  res.json({ success: true });
});

app.get('/api/student/portfolio', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });
  res.json({ portfolio: formatPublicStudentProfile(sp.id, true) });
});

app.get('/api/student/verification-link', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  let link = db
    .prepare(`SELECT * FROM verification_links WHERE student_id = ? AND is_active = 1 ORDER BY id DESC LIMIT 1`)
    .get(sp.id) as Record<string, any> | undefined;

  res.json({
    link: link
      ? {
          id: link.id,
          token: link.token,
          isActive: Boolean(link.is_active),
          viewCount: link.view_count,
          createdAt: link.created_at,
        }
      : null,
    portfolioPublic: Boolean(sp.portfolio_public),
    discoverable: Boolean(sp.discoverable),
  });
});

app.post('/api/student/verification-link/regenerate', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  db.prepare(`UPDATE verification_links SET is_active = 0, revoked_at = datetime('now') WHERE student_id = ? AND is_active = 1`).run(sp.id);
  const newToken = generateVerificationToken();
  const ins = db.prepare(`INSERT INTO verification_links (student_id, token, is_active) VALUES (?, ?, 1)`).run(sp.id, newToken);

  db.prepare(`INSERT INTO notifications (user_id, title, message, type, action_view) VALUES (?, ?, ?, 'portfolio', 'qr')`).run(
    req.user!.id,
    'QR verification link updated',
    'Previous public verification URLs were revoked and a fresh non-guessable QR link is now active.'
  );

  res.status(201).json({
    link: { id: Number(ins.lastInsertRowid), token: newToken, isActive: true, viewCount: 0, createdAt: new Date().toISOString() },
  });
});

app.post('/api/student/verification-link/revoke', requireAuth, requireRole('student'), (req: AuthedRequest, res) => {
  const sp = getStudentProfileByUserId(req.user!.id);
  if (!sp) return res.status(404).json({ error: 'Student profile not found.' });

  db.prepare(`UPDATE verification_links SET is_active = 0, revoked_at = datetime('now') WHERE student_id = ? AND is_active = 1`).run(sp.id);
  res.json({ success: true });
});

// =========================================================================
// 5. COLLEGE ADMINISTRATOR ENDPOINTS
// =========================================================================

app.get('/api/college/overview', requireAuth, requireRole('college'), (req: AuthedRequest, res) => {
  const cp = getCollegeProfileByUserId(req.user!.id);
  if (!cp) return res.status(404).json({ error: 'College profile not found.' });

  const students = db
    .prepare(
      `SELECT sp.id, sp.branch, sp.academic_year, sp.target_career_id, c.title as career_title,
              u.full_name, u.created_at
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN careers c ON c.id = sp.target_career_id
       WHERE sp.college_id = ?`
    )
    .all(cp.id) as Array<Record<string, any>>;

  const studentIds = students.map((s) => s.id);
  const placeholders = studentIds.length ? studentIds.map(() => '?').join(',') : 'NULL';

  const compRows = studentIds.length
    ? (db
        .prepare(
          `SELECT cr.student_id, cr.score, cr.verification_status, s.name as skill_name, sp.branch
           FROM competency_records cr
           JOIN skills s ON s.id = cr.skill_id
           JOIN student_profiles sp ON sp.id = cr.student_id
           WHERE cr.student_id IN (${placeholders}) AND cr.score IS NOT NULL`
        )
        .all(...studentIds) as Array<{ student_id: number; score: number; verification_status: string; skill_name: string; branch: string }>)
    : [];

  const totalResults = studentIds.length
    ? (db.prepare(`SELECT COUNT(*) as c FROM assessment_results WHERE student_id IN (${placeholders})`).get(...studentIds) as { c: number }).c
    : 0;

  const activeStudents = new Set(compRows.map((c) => c.student_id)).size;

  // Average skill scores
  const skillAgg = new Map<string, { sum: number; count: number; belowTarget: number }>();
  for (const r of compRows) {
    const cur = skillAgg.get(r.skill_name) ?? { sum: 0, count: 0, belowTarget: 0 };
    cur.sum += r.score;
    cur.count += 1;
    if (r.score < 65) cur.belowTarget += 1;
    skillAgg.set(r.skill_name, cur);
  }
  const averageSkillScores = Array.from(skillAgg.entries()).map(([skill, v]) => ({
    skill,
    avgScore: Math.round((v.sum / v.count) * 10) / 10,
    assessedCount: v.count,
    gapCount: v.belowTarget,
  })).sort((a, b) => b.avgScore - a.avgScore);

  // Branch-wise distribution
  const branchAgg = new Map<string, { students: Set<number>; sum: number; count: number }>();
  for (const s of students) {
    const b = s.branch || 'Unassigned';
    const cur = branchAgg.get(b) ?? { students: new Set<number>(), sum: 0, count: 0 };
    cur.students.add(s.id);
    branchAgg.set(b, cur);
  }
  for (const r of compRows) {
    const b = r.branch || 'Unassigned';
    const cur = branchAgg.get(b) ?? { students: new Set<number>(), sum: 0, count: 0 };
    cur.sum += r.score;
    cur.count += 1;
    branchAgg.set(b, cur);
  }
  const branchDistribution = Array.from(branchAgg.entries()).map(([branch, v]) => ({
    branch,
    studentCount: v.students.size,
    avgScore: v.count > 0 ? Math.round((v.sum / v.count) * 10) / 10 : 0,
  }));

  // Career interest distribution
  const careerAgg = new Map<string, number>();
  for (const s of students) {
    const title = s.career_title || 'Unselected';
    careerAgg.set(title, (careerAgg.get(title) ?? 0) + 1);
  }
  const careerTrends = Array.from(careerAgg.entries()).map(([career, count]) => ({ career, count }));

  const assignedCount = (db.prepare(`SELECT COUNT(*) as c FROM assigned_assessments WHERE college_id = ?`).get(cp.id) as { c: number }).c;

  const avgReadinessList = students
    .map((s) => calculateCareerReadiness(s.id, s.target_career_id)?.readinessScore)
    .filter((v): v is number => typeof v === 'number');
  const avgReadiness = avgReadinessList.length
    ? Math.round((avgReadinessList.reduce((a, b) => a + b, 0) / avgReadinessList.length) * 10) / 10
    : 0;

  res.json({
    college: buildRoleProfile(req.user!),
    metrics: {
      totalStudents: students.length,
      activeStudents,
      participationPct: students.length > 0 ? Math.round((activeStudents / students.length) * 100) : 0,
      completedAssessments: totalResults,
      assignedPrograms: assignedCount,
      avgReadiness,
      verifiedCompetencies: compRows.filter((c) => c.verification_status === 'verified').length,
    },
    averageSkillScores,
    commonSkillGaps: averageSkillScores.filter((s) => s.avgScore < 70 || s.gapCount > 0).sort((a, b) => a.avgScore - b.avgScore),
    branchDistribution,
    careerTrends,
  });
});

app.get('/api/college/students', requireAuth, requireRole('college'), (req: AuthedRequest, res) => {
  const cp = getCollegeProfileByUserId(req.user!.id);
  if (!cp) return res.status(404).json({ error: 'College profile not found.' });

  const q = String(req.query.q || '').trim().toLowerCase();
  const branch = String(req.query.branch || '').trim();

  const rows = db
    .prepare(
      `SELECT sp.id, sp.branch, sp.academic_year, sp.graduation_year, sp.target_career_id,
              sp.discoverable, sp.portfolio_public, sp.is_demo,
              u.full_name, u.email, u.avatar_url, c.title as career_title
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN careers c ON c.id = sp.target_career_id
       WHERE sp.college_id = ?
       ORDER BY u.full_name ASC`
    )
    .all(cp.id) as Array<Record<string, any>>;

  const enriched = rows
    .filter((s) => (!branch || branch === 'All' || s.branch === branch))
    .filter((s) => (!q || s.full_name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q) || (s.career_title || '').toLowerCase().includes(q)))
    .map((s) => {
      const readiness = calculateCareerReadiness(s.id, s.target_career_id);
      const verifiedCount = (
        db.prepare(`SELECT COUNT(*) as c FROM competency_records WHERE student_id = ? AND verification_status = 'verified'`).get(s.id) as { c: number }
      ).c;
      const assessedCount = (
        db.prepare(`SELECT COUNT(*) as c FROM assessment_results WHERE student_id = ?`).get(s.id) as { c: number }
      ).c;
      return {
        studentId: s.id,
        fullName: s.full_name,
        email: s.email,
        avatarUrl: s.avatar_url,
        branch: s.branch,
        academicYear: s.academic_year,
        graduationYear: s.graduation_year,
        targetCareer: s.career_title || 'Unselected',
        readinessScore: readiness?.readinessScore ?? null,
        coveragePct: readiness?.assessmentCoveragePct ?? 0,
        verifiedSkills: verifiedCount,
        completedAssessments: assessedCount,
        isDemo: Boolean(s.is_demo),
      };
    });

  res.json({ students: enriched });
});

app.post('/api/college/students', requireAuth, requireRole('college'), (req: AuthedRequest, res) => {
  const cp = getCollegeProfileByUserId(req.user!.id);
  if (!cp) return res.status(404).json({ error: 'College profile not found.' });

  const schema = z.object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(160),
    branch: z.string().trim().min(2).max(100),
    academicYear: z.string().trim().min(2).max(50),
    graduationYear: z.string().trim().min(4).max(10),
    tempPassword: z.string().min(8).max(80),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid student fields.' });

  const d = parsed.data;
  const exists = db.prepare(`SELECT id FROM users WHERE email = ?`).get(d.email.toLowerCase());
  if (exists) return res.status(409).json({ error: 'A user with this email already exists.' });

  const uRes = db
    .prepare(`INSERT INTO users (email, password_hash, full_name, role, is_demo) VALUES (?, ?, ?, 'student', 0)`)
    .run(d.email.toLowerCase(), hashPassword(d.tempPassword), d.fullName);
  const userId = Number(uRes.lastInsertRowid);

  const sRes = db
    .prepare(
      `INSERT INTO student_profiles (user_id, college_id, college_name, university, branch, academic_year, graduation_year, onboarding_completed, discoverable, portfolio_public)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, 1)`
    )
    .run(userId, cp.id, cp.college_name, cp.university, d.branch, d.academicYear, d.graduationYear);
  const studentId = Number(sRes.lastInsertRowid);

  db.prepare(`INSERT INTO verification_links (student_id, token, is_active) VALUES (?, ?, 1)`).run(studentId, generateVerificationToken());
  db.prepare(`INSERT INTO notifications (user_id, title, message, type, action_view) VALUES (?, ?, ?, 'system', 'onboarding')`).run(
    userId,
    `Invited by ${cp.college_name}`,
    'Complete your onboarding and start your assigned practical skill assessments.'
  );

  res.status(201).json({ studentId });
});

app.get('/api/college/assessments', requireAuth, requireRole('college'), (req: AuthedRequest, res) => {
  const cp = getCollegeProfileByUserId(req.user!.id);
  if (!cp) return res.status(404).json({ error: 'College profile not found.' });

  const catalog = db
    .prepare(
      `SELECT a.id, a.title, a.type, a.difficulty, a.duration_minutes, a.total_marks, s.name as skill_name
       FROM assessments a JOIN skills s ON s.id = a.skill_id ORDER BY a.title ASC`
    )
    .all();

  const assignments = db
    .prepare(
      `SELECT aa.*, a.title as assessment_title, a.type, a.difficulty, s.name as skill_name,
              (SELECT COUNT(DISTINCT ar.student_id) FROM assessment_results ar
               JOIN student_profiles sp ON sp.id = ar.student_id
               WHERE ar.assessment_id = aa.assessment_id AND sp.college_id = aa.college_id) as completed_students
       FROM assigned_assessments aa
       JOIN assessments a ON a.id = aa.assessment_id
       JOIN skills s ON s.id = a.skill_id
       WHERE aa.college_id = ?
       ORDER BY aa.created_at DESC`
    )
    .all(cp.id);

  res.json({ catalog, assignments });
});

app.post('/api/college/assessments/assign', requireAuth, requireRole('college'), (req: AuthedRequest, res) => {
  const cp = getCollegeProfileByUserId(req.user!.id);
  if (!cp) return res.status(404).json({ error: 'College profile not found.' });

  const schema = z.object({
    assessmentId: z.number().int().positive(),
    branchFilter: z.string().trim().min(1).max(80).default('All'),
    dueDate: z.string().trim().min(4).max(30),
    notes: z.string().trim().max(400).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid assignment data.' });

  const d = parsed.data;
  const assessment = db.prepare(`SELECT id, title FROM assessments WHERE id = ?`).get(d.assessmentId) as { id: number; title: string } | undefined;
  if (!assessment) return res.status(404).json({ error: 'Assessment not found.' });

  const ins = db
    .prepare(`INSERT INTO assigned_assessments (assessment_id, college_id, assigned_by, branch_filter, due_date, notes) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(d.assessmentId, cp.id, req.user!.id, d.branchFilter, d.dueDate, d.notes || '');

  // Notify matching students
  const targets = db
    .prepare(
      `SELECT user_id FROM student_profiles WHERE college_id = ? AND (? = 'All' OR branch = ?)`
    )
    .all(cp.id, d.branchFilter, d.branchFilter) as Array<{ user_id: number }>;

  const notifStmt = db.prepare(`INSERT INTO notifications (user_id, title, message, type, action_view) VALUES (?, ?, ?, 'assignment', 'assessments')`);
  for (const t of targets) {
    notifStmt.run(t.user_id, 'New assessment assigned', `${cp.college_name} assigned "${assessment.title}" (Due: ${d.dueDate}).`);
  }

  res.status(201).json({ assignmentId: Number(ins.lastInsertRowid), notifiedStudents: targets.length });
});

app.get('/api/college/reports/csv', requireAuth, requireRole('college'), (req: AuthedRequest, res) => {
  const cp = getCollegeProfileByUserId(req.user!.id);
  if (!cp) return res.status(404).json({ error: 'College profile not found.' });

  const rows = db
    .prepare(
      `SELECT sp.id, u.full_name, sp.branch, sp.academic_year, sp.graduation_year, sp.target_career_id, c.title as career_title
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN careers c ON c.id = sp.target_career_id
       WHERE sp.college_id = ?
       ORDER BY sp.branch, u.full_name`
    )
    .all(cp.id) as Array<Record<string, any>>;

  const escapeCsv = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    ['Student Name', 'Branch', 'Academic Year', 'Graduation Year', 'Target Career', 'Readiness Score (%)', 'Assessment Coverage (%)', 'Verified Skills'].map(escapeCsv).join(','),
  ];

  for (const r of rows) {
    const readiness = calculateCareerReadiness(r.id, r.target_career_id);
    const verifiedCount = (
      db.prepare(`SELECT COUNT(*) as c FROM competency_records WHERE student_id = ? AND verification_status = 'verified'`).get(r.id) as { c: number }
    ).c;
    lines.push([
      r.full_name, r.branch, r.academic_year, r.graduation_year, r.career_title || 'Unselected',
      readiness?.readinessScore ?? 'Not Assessed', readiness?.assessmentCoveragePct ?? 0, verifiedCount,
    ].map(escapeCsv).join(','));
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="skillproof-institutional-report.csv"');
  res.send(lines.join('\n'));
});

app.put('/api/college/profile', requireAuth, requireRole('college'), (req: AuthedRequest, res) => {
  const cp = getCollegeProfileByUserId(req.user!.id);
  if (!cp) return res.status(404).json({ error: 'College profile not found.' });

  const schema = z.object({
    collegeName: z.string().trim().min(2).max(160).optional(),
    university: z.string().trim().max(160).optional(),
    city: z.string().trim().max(120).optional(),
    website: z.string().trim().max(240).optional(),
    accreditation: z.string().trim().max(120).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid fields.' });
  if (!isSafeHttpUrl(parsed.data.website)) return res.status(400).json({ error: 'Website must use https:// or http://.' });

  const d = parsed.data;
  db.prepare(
    `UPDATE college_profiles SET
      college_name = COALESCE(?, college_name),
      university = COALESCE(?, university),
      city = COALESCE(?, city),
      website = COALESCE(?, website),
      accreditation = COALESCE(?, accreditation)
     WHERE id = ?`
  ).run(d.collegeName ?? null, d.university ?? null, d.city ?? null, d.website ?? null, d.accreditation ?? null, cp.id);

  res.json({ profile: buildRoleProfile(req.user!) });
});

// =========================================================================
// 6. EMPLOYER / RECRUITER ENDPOINTS
// =========================================================================

app.get('/api/employer/overview', requireAuth, requireRole('employer'), (req: AuthedRequest, res) => {
  const ep = getEmployerProfileByUserId(req.user!.id);
  if (!ep) return res.status(404).json({ error: 'Employer profile not found.' });

  // STRICT PRIVACY: only count discoverable AND public students
  const discoverableCount = (
    db.prepare(`SELECT COUNT(*) as c FROM student_profiles WHERE discoverable = 1 AND portfolio_public = 1`).get() as { c: number }
  ).c;
  const shortlistedCount = (
    db.prepare(`SELECT COUNT(*) as c FROM shortlisted_candidates WHERE employer_id = ?`).get(ep.id) as { c: number }
  ).c;
  const verifiedTotal = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM competency_records cr
         JOIN student_profiles sp ON sp.id = cr.student_id
         WHERE sp.discoverable = 1 AND sp.portfolio_public = 1 AND cr.verification_status = 'verified'`
      )
      .get() as { c: number }
  ).c;

  const skillSupply = db
    .prepare(
      `SELECT s.name as skill, COUNT(*) as verified_candidates, ROUND(AVG(cr.score), 1) as avg_score
       FROM competency_records cr
       JOIN skills s ON s.id = cr.skill_id
       JOIN student_profiles sp ON sp.id = cr.student_id
       WHERE sp.discoverable = 1 AND sp.portfolio_public = 1 AND cr.score IS NOT NULL
       GROUP BY s.id
       ORDER BY verified_candidates DESC, avg_score DESC
       LIMIT 8`
    )
    .all();

  res.json({
    employer: buildRoleProfile(req.user!),
    metrics: {
      discoverableCandidates: discoverableCount,
      shortlistedCount,
      verifiedSkillRecords: verifiedTotal,
    },
    skillSupply,
  });
});

app.get('/api/employer/candidates', requireAuth, requireRole('employer'), (req: AuthedRequest, res) => {
  const ep = getEmployerProfileByUserId(req.user!.id);
  if (!ep) return res.status(404).json({ error: 'Employer profile not found.' });

  const q = String(req.query.q || '').trim().toLowerCase();
  const skillFilter = String(req.query.skill || '').trim().toLowerCase();
  const careerFilter = String(req.query.career || '').trim().toLowerCase();

  // STRICT PRIVACY ENFORCEMENT: only discoverable = 1 AND portfolio_public = 1
  const rows = db
    .prepare(
      `SELECT sp.id, sp.college_name, sp.branch, sp.graduation_year, sp.headline, sp.target_career_id,
              sp.is_demo, u.full_name, u.avatar_url, c.title as target_career_title
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN careers c ON c.id = sp.target_career_id
       WHERE sp.discoverable = 1 AND sp.portfolio_public = 1
       ORDER BY u.full_name ASC`
    )
    .all() as Array<Record<string, any>>;

  const shortlistedMap = new Map(
    (
      db.prepare(`SELECT student_id, status, notes FROM shortlisted_candidates WHERE employer_id = ?`).all(ep.id) as Array<{
        student_id: number;
        status: string;
        notes: string;
      }>
    ).map((s) => [s.student_id, s])
  );

  const compStmt = db.prepare(
    `SELECT s.name as skill_name, cr.score, cr.verification_status, cr.evidence_count
     FROM competency_records cr
     JOIN skills s ON s.id = cr.skill_id
     WHERE cr.student_id = ? AND cr.score IS NOT NULL
     ORDER BY cr.score DESC`
  );

  const candidates = rows
    .map((s) => {
      const competencies = compStmt.all(s.id) as Array<{ skill_name: string; score: number; verification_status: string; evidence_count: number }>;
      const readiness = calculateCareerReadiness(s.id, s.target_career_id);
      const projCount = (db.prepare(`SELECT COUNT(*) as c FROM projects WHERE student_id = ?`).get(s.id) as { c: number }).c;
      const shortlistInfo = shortlistedMap.get(s.id) ?? null;

      return {
        studentId: s.id,
        fullName: s.full_name,
        avatarUrl: s.avatar_url,
        collegeName: s.college_name,
        branch: s.branch,
        graduationYear: s.graduation_year,
        headline: s.headline,
        targetCareerTitle: s.target_career_title || 'General',
        readinessScore: readiness?.readinessScore ?? null,
        coveragePct: readiness?.assessmentCoveragePct ?? 0,
        projectsCount: projCount,
        verifiedCount: competencies.filter((c) => c.verification_status === 'verified').length,
        competencies,
        shortlistStatus: shortlistInfo?.status ?? null,
        isDemo: Boolean(s.is_demo),
      };
    })
    .filter((c) => {
      if (careerFilter && careerFilter !== 'all' && !c.targetCareerTitle.toLowerCase().includes(careerFilter)) return false;
      if (skillFilter && skillFilter !== 'all' && !c.competencies.some((sk) => sk.skill_name.toLowerCase() === skillFilter)) return false;
      if (q) {
        const hay = `${c.fullName} ${c.branch} ${c.collegeName} ${c.targetCareerTitle} ${c.competencies.map((sk) => sk.skill_name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  res.json({ candidates });
});

app.get('/api/employer/candidates/:studentId', requireAuth, requireRole('employer'), (req: AuthedRequest, res) => {
  const ep = getEmployerProfileByUserId(req.user!.id);
  if (!ep) return res.status(404).json({ error: 'Employer profile not found.' });

  const studentId = Number(req.params.studentId);
  const sp = db
    .prepare(`SELECT discoverable, portfolio_public FROM student_profiles WHERE id = ?`)
    .get(studentId) as { discoverable: number; portfolio_public: number } | undefined;

  if (!sp || !sp.discoverable || !sp.portfolio_public) {
    res.status(403).json({ error: 'This student profile is private and not available for employer viewing.' });
    return;
  }

  const portfolio = formatPublicStudentProfile(studentId, false);
  const shortlist = db
    .prepare(`SELECT status, notes FROM shortlisted_candidates WHERE employer_id = ? AND student_id = ?`)
    .get(ep.id, studentId) as { status: string; notes: string } | undefined;

  res.json({ portfolio, shortlist: shortlist || null });
});

app.get('/api/employer/shortlist', requireAuth, requireRole('employer'), (req: AuthedRequest, res) => {
  const ep = getEmployerProfileByUserId(req.user!.id);
  if (!ep) return res.status(404).json({ error: 'Employer profile not found.' });

  const rows = db
    .prepare(
      `SELECT sc.id, sc.student_id, sc.status, sc.notes, sc.created_at,
              u.full_name, u.avatar_url, sp.college_name, sp.branch, sp.graduation_year, sp.target_career_id,
              c.title as target_career_title
       FROM shortlisted_candidates sc
       JOIN student_profiles sp ON sp.id = sc.student_id
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN careers c ON c.id = sp.target_career_id
       WHERE sc.employer_id = ? AND sp.discoverable = 1 AND sp.portfolio_public = 1
       ORDER BY sc.created_at DESC`
    )
    .all(ep.id) as Array<Record<string, any>>;

  const enriched = rows.map((r) => {
    const readiness = calculateCareerReadiness(r.student_id, r.target_career_id);
    const verifiedCount = (
      db.prepare(`SELECT COUNT(*) as c FROM competency_records WHERE student_id = ? AND verification_status = 'verified'`).get(r.student_id) as { c: number }
    ).c;
    return {
      ...r,
      readinessScore: readiness?.readinessScore ?? null,
      verifiedCount,
    };
  });

  res.json({ shortlist: enriched });
});

app.post('/api/employer/shortlist', requireAuth, requireRole('employer'), (req: AuthedRequest, res) => {
  const ep = getEmployerProfileByUserId(req.user!.id);
  if (!ep) return res.status(404).json({ error: 'Employer profile not found.' });

  const schema = z.object({
    studentId: z.number().int().positive(),
    status: z.enum(['shortlisted', 'saved', 'interviewing']).default('shortlisted'),
    notes: z.string().trim().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input.' });

  const sp = db.prepare(`SELECT user_id, discoverable, portfolio_public FROM student_profiles WHERE id = ?`).get(parsed.data.studentId) as
    | { user_id: number; discoverable: number; portfolio_public: number }
    | undefined;
  if (!sp || !sp.discoverable || !sp.portfolio_public) {
    return res.status(403).json({ error: 'Cannot shortlist a private student profile.' });
  }

  db.prepare(
    `INSERT INTO shortlisted_candidates (employer_id, student_id, status, notes)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(employer_id, student_id) DO UPDATE SET status = excluded.status, notes = excluded.notes`
  ).run(ep.id, parsed.data.studentId, parsed.data.status, parsed.data.notes || '');

  db.prepare(`INSERT INTO notifications (user_id, title, message, type, action_view) VALUES (?, ?, ?, 'portfolio', 'portfolio')`).run(
    sp.user_id,
    'Portfolio reviewed by an employer',
    `${ep.company_name} updated your status to "${parsed.data.status}" based on your verified public portfolio.`
  );

  res.json({ success: true });
});

app.delete('/api/employer/shortlist/:studentId', requireAuth, requireRole('employer'), (req: AuthedRequest, res) => {
  const ep = getEmployerProfileByUserId(req.user!.id);
  if (!ep) return res.status(404).json({ error: 'Employer profile not found.' });

  db.prepare(`DELETE FROM shortlisted_candidates WHERE employer_id = ? AND student_id = ?`).run(ep.id, Number(req.params.studentId));
  res.json({ success: true });
});

app.put('/api/employer/profile', requireAuth, requireRole('employer'), (req: AuthedRequest, res) => {
  const ep = getEmployerProfileByUserId(req.user!.id);
  if (!ep) return res.status(404).json({ error: 'Employer profile not found.' });

  const schema = z.object({
    companyName: z.string().trim().min(2).max(140).optional(),
    industry: z.string().trim().max(100).optional(),
    companySize: z.string().trim().max(60).optional(),
    website: z.string().trim().max(240).optional(),
    location: z.string().trim().max(120).optional(),
    description: z.string().trim().max(1000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid company profile.' });
  if (!isSafeHttpUrl(parsed.data.website)) return res.status(400).json({ error: 'Website must use https:// or http://.' });

  const d = parsed.data;
  db.prepare(
    `UPDATE employer_profiles SET
      company_name = COALESCE(?, company_name),
      industry = COALESCE(?, industry),
      company_size = COALESCE(?, company_size),
      website = COALESCE(?, website),
      location = COALESCE(?, location),
      description = COALESCE(?, description)
     WHERE id = ?`
  ).run(d.companyName ?? null, d.industry ?? null, d.companySize ?? null, d.website ?? null, d.location ?? null, d.description ?? null, ep.id);

  res.json({ profile: buildRoleProfile(req.user!) });
});

// =========================================================================
// 7. VITE / STATIC FRONTEND SERVING
// =========================================================================

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(process.cwd(), 'dist');

  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillProof AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
