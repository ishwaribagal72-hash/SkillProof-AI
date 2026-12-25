import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'skillproof.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'college', 'employer')),
      avatar_url TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      reset_token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS careers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      technical_skills_json TEXT NOT NULL,
      supporting_skills_json TEXT NOT NULL,
      suggested_projects_json TEXT NOT NULL,
      learning_roadmap_json TEXT NOT NULL,
      demand_outlook TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS career_competencies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      career_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      required_level INTEGER NOT NULL,
      weight INTEGER NOT NULL,
      importance TEXT NOT NULL CHECK(importance IN ('Core', 'High', 'Supporting')),
      UNIQUE(career_id, skill_id),
      FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS college_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_user_id INTEGER UNIQUE NOT NULL,
      college_name TEXT NOT NULL,
      university TEXT NOT NULL,
      city TEXT NOT NULL,
      website TEXT,
      accreditation TEXT,
      departments_json TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY (admin_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      college_id INTEGER,
      college_name TEXT NOT NULL DEFAULT '',
      university TEXT NOT NULL DEFAULT '',
      branch TEXT NOT NULL DEFAULT '',
      academic_year TEXT NOT NULL DEFAULT '',
      graduation_year TEXT NOT NULL DEFAULT '',
      target_career_id INTEGER,
      experience_level TEXT NOT NULL DEFAULT 'Beginner',
      learning_goals TEXT NOT NULL DEFAULT '',
      career_interests_json TEXT NOT NULL DEFAULT '[]',
      self_declared_skills_json TEXT NOT NULL DEFAULT '[]',
      headline TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      achievements_json TEXT NOT NULL DEFAULT '[]',
      github_url TEXT NOT NULL DEFAULT '',
      linkedin_url TEXT NOT NULL DEFAULT '',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      discoverable INTEGER NOT NULL DEFAULT 1,
      portfolio_public INTEGER NOT NULL DEFAULT 1,
      is_demo INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (college_id) REFERENCES college_profiles(id) ON DELETE SET NULL,
      FOREIGN KEY (target_career_id) REFERENCES careers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS employer_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      company_name TEXT NOT NULL,
      industry TEXT NOT NULL DEFAULT 'Technology',
      company_size TEXT NOT NULL DEFAULT '50-200',
      website TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      hiring_roles_json TEXT NOT NULL DEFAULT '[]',
      is_demo INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      skill_id INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('mcq', 'coding', 'debugging', 'practical')),
      difficulty TEXT NOT NULL CHECK(difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
      duration_minutes INTEGER NOT NULL,
      total_marks INTEGER NOT NULL,
      description TEXT NOT NULL,
      instructions TEXT NOT NULL,
      language TEXT,
      starter_code TEXT,
      problem_statement TEXT,
      examples_json TEXT NOT NULL DEFAULT '[]',
      expected_patterns_json TEXT NOT NULL DEFAULT '[]',
      solution_explanation TEXT,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_by_college_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by_college_id) REFERENCES college_profiles(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id INTEGER NOT NULL,
      topic TEXT NOT NULL,
      prompt TEXT NOT NULL,
      code_snippet TEXT,
      options_json TEXT NOT NULL,
      correct_option_index INTEGER NOT NULL,
      marks INTEGER NOT NULL DEFAULT 10,
      explanation TEXT NOT NULL,
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS test_cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id INTEGER NOT NULL,
      input_text TEXT NOT NULL,
      expected_output TEXT NOT NULL,
      description TEXT NOT NULL,
      check_tokens_json TEXT NOT NULL DEFAULT '[]',
      is_hidden INTEGER NOT NULL DEFAULT 0,
      marks INTEGER NOT NULL DEFAULT 25,
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assigned_assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id INTEGER NOT NULL,
      college_id INTEGER NOT NULL,
      assigned_by INTEGER NOT NULL,
      branch_filter TEXT NOT NULL DEFAULT 'All',
      due_date TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
      FOREIGN KEY (college_id) REFERENCES college_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      answers_json TEXT NOT NULL DEFAULT '{}',
      submitted_code TEXT,
      language TEXT,
      status TEXT NOT NULL DEFAULT 'submitted',
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assessment_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      submission_id INTEGER UNIQUE NOT NULL,
      assessment_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      score REAL NOT NULL,
      max_marks REAL NOT NULL,
      percentage REAL NOT NULL,
      accuracy REAL NOT NULL,
      difficulty TEXT NOT NULL,
      evidence_type TEXT NOT NULL,
      topic_breakdown_json TEXT NOT NULL DEFAULT '[]',
      question_feedback_json TEXT NOT NULL DEFAULT '[]',
      test_results_json TEXT NOT NULL DEFAULT '[]',
      passed_tests INTEGER NOT NULL DEFAULT 0,
      total_tests INTEGER NOT NULL DEFAULT 0,
      strengths_json TEXT NOT NULL DEFAULT '[]',
      improvements_json TEXT NOT NULL DEFAULT '[]',
      evaluation_mode TEXT NOT NULL DEFAULT 'deterministic',
      evaluated_at TEXT NOT NULL DEFAULT (datetime('now')),
      is_demo INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS competency_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      score REAL,
      assessed_level TEXT NOT NULL,
      verification_status TEXT NOT NULL CHECK(verification_status IN ('self_declared', 'evidence_submitted', 'assessed', 'verified')),
      methodology TEXT NOT NULL,
      evidence_count INTEGER NOT NULL DEFAULT 0,
      topic_breakdown_json TEXT NOT NULL DEFAULT '[]',
      last_difficulty TEXT,
      last_assessed_at TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      UNIQUE(student_id, skill_id),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skill_evidence (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      evidence_type TEXT NOT NULL CHECK(evidence_type IN ('assessment', 'coding', 'debugging', 'practical', 'project', 'certificate')),
      ref_id INTEGER,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      score_display TEXT,
      url TEXT,
      file_name TEXT,
      verification_label TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      technologies_json TEXT NOT NULL DEFAULT '[]',
      github_url TEXT NOT NULL DEFAULT '',
      live_url TEXT NOT NULL DEFAULT '',
      skills_json TEXT NOT NULL DEFAULT '[]',
      file_name TEXT,
      documentation_notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'submitted',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS project_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      rubric_scores_json TEXT NOT NULL,
      overall_score REAL NOT NULL,
      strengths_json TEXT NOT NULL,
      improvements_json TEXT NOT NULL,
      missing_docs_json TEXT NOT NULL,
      demonstrated_skills_json TEXT NOT NULL,
      next_steps_json TEXT NOT NULL,
      review_note TEXT NOT NULL,
      is_advisory INTEGER NOT NULL DEFAULT 1,
      model_used TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      credential_url TEXT,
      file_name TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS verification_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      token TEXT UNIQUE NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      view_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      revoked_at TEXT,
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ai_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      career_id INTEGER NOT NULL,
      readiness_score REAL,
      overall_analysis TEXT NOT NULL,
      strongest_json TEXT NOT NULL,
      weak_json TEXT NOT NULL,
      missing_json TEXT NOT NULL,
      priority_areas_json TEXT NOT NULL,
      recommended_topics_json TEXT NOT NULL,
      recommended_challenges_json TEXT NOT NULL,
      suggested_projects_json TEXT NOT NULL,
      career_advice TEXT NOT NULL,
      roadmap_steps_json TEXT NOT NULL,
      model_used TEXT NOT NULL,
      generated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_roadmaps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      career_id INTEGER,
      title TEXT NOT NULL,
      source_report_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE SET NULL,
      FOREIGN KEY (source_report_id) REFERENCES ai_reports(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS roadmap_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roadmap_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      week_number INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('study', 'practice', 'coding', 'project', 'milestone')),
      skill_name TEXT NOT NULL,
      daily_activity TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo', 'in_progress', 'completed')),
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (roadmap_id) REFERENCES learning_roadmaps(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      action_view TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS shortlisted_candidates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employer_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'shortlisted' CHECK(status IN ('shortlisted', 'saved', 'interviewing')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(employer_id, student_id),
      FOREIGN KEY (employer_id) REFERENCES employer_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );
  `);
}
