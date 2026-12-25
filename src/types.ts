export type UserRole = 'student' | 'college' | 'employer';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl: string | null;
}

export interface SkillItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
}

export interface CareerCompetencyReq {
  skill_id: number;
  skill_name: string;
  skill_slug: string;
  category: string;
  required_level: number;
  weight: number;
  importance: 'Core' | 'High' | 'Supporting';
}

export interface CareerItem {
  id: number;
  slug: string;
  title: string;
  category: string;
  description: string;
  demandOutlook: string;
  technicalSkills: string[];
  supportingSkills: string[];
  suggestedProjects: string[];
  learningRoadmap: string[];
  competencies: CareerCompetencyReq[];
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

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: string;
  is_read: number;
  action_view: string | null;
  created_at: string;
}

export interface AssessmentSummary {
  id: number;
  slug: string;
  title: string;
  skill_id: number;
  skill_name: string;
  skill_category: string;
  type: 'mcq' | 'coding' | 'debugging' | 'practical';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration_minutes: number;
  total_marks: number;
  description: string;
  language: string | null;
  attempted: boolean;
  attempts: number;
  bestPercentage: number | null;
  lastTaken: string | null;
}

export interface PublicStats {
  students: number;
  assessments: number;
  completedAssessments: number;
  verifiedSkills: number;
  careers: number;
  projects: number;
  includesDemoData: boolean;
}

export interface PublicPortfolio {
  id: number;
  fullName: string;
  avatarUrl: string | null;
  collegeName: string;
  university: string;
  branch: string;
  academicYear: string;
  graduationYear: string;
  targetCareerId: number | null;
  targetCareerTitle: string;
  experienceLevel: string;
  headline: string;
  bio: string;
  careerInterests: string[];
  selfDeclaredSkills: string[];
  achievements: string[];
  githubUrl: string;
  linkedinUrl: string;
  discoverable: boolean;
  portfolioPublic: boolean;
  isDemo: boolean;
  email?: string;
  learningGoals?: string;
  readiness: CareerReadinessSummary | null;
  competencies: Array<{
    id: number;
    skillId: number;
    skillName: string;
    skillSlug: string;
    category: string;
    score: number | null;
    assessedLevel: string;
    verificationStatus: string;
    methodology: string;
    evidenceCount: number;
    topicBreakdown: Array<{ topic: string; score: number; maxMarks: number; percentage: number }>;
    lastDifficulty: string | null;
    lastAssessedAt: string | null;
    isDemo: boolean;
  }>;
  evidence: Array<{
    id: number;
    skill_id: number;
    skill_name: string;
    evidence_type: string;
    title: string;
    summary: string;
    score_display: string | null;
    url: string | null;
    file_name: string | null;
    verification_label: string;
    created_at: string;
  }>;
  projects: Array<{
    id: number;
    title: string;
    description: string;
    technologies: string[];
    skills: string[];
    githubUrl: string;
    liveUrl: string;
    fileName: string | null;
    documentationNotes: string;
    status: string;
    createdAt: string;
    advisoryReview?: {
      overallScore: number;
      rubricScores: Record<string, number>;
      strengths: string[];
      improvements: string[];
      isAdvisory: boolean;
      reviewNote: string;
    } | null;
  }>;
  certificates: Array<{
    id: number;
    skill_id: number;
    skill_name: string;
    title: string;
    issuer: string;
    issue_date: string;
    credential_url: string | null;
    file_name: string | null;
  }>;
}

export interface AIReport {
  id: number;
  careerId: number;
  careerTitle: string;
  readinessScore: number | null;
  overallAnalysis: string;
  strongestCompetencies: Array<{ skill: string; evidenceSummary: string }>;
  weakCompetencies: Array<{ skill: string; gapReason: string }>;
  missingCompetencies: Array<{ skill: string; whyItMatters: string }>;
  priorityImprovementAreas: Array<{ skill: string; priority: string; reason: string }>;
  recommendedTopics: Array<{ skill: string; topics: string[] }>;
  recommendedChallenges: Array<{ title: string; skill: string; difficulty: string; reason: string }>;
  suggestedProjects: Array<{ title: string; skills: string[]; outcome: string }>;
  careerAdvice: string;
  roadmapSteps: Array<{
    weekNumber: number;
    title: string;
    description: string;
    category: 'study' | 'practice' | 'coding' | 'project' | 'milestone';
    skillName: string;
    dailyActivity: string;
  }>;
  modelUsed: string;
  generatedAt: string;
}

export interface RoadmapTask {
  id: number;
  roadmap_id: number;
  week_number: number;
  title: string;
  description: string;
  category: 'study' | 'practice' | 'coding' | 'project' | 'milestone';
  skill_name: string;
  daily_activity: string;
  status: 'todo' | 'in_progress' | 'completed';
}
