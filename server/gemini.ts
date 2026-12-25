import { GoogleGenAI } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in server secrets. Please configure it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export interface SkillGapReportPayload {
  overallAnalysis: string;
  strongestCompetencies: Array<{ skill: string; evidenceSummary: string }>;
  weakCompetencies: Array<{ skill: string; gapReason: string }>;
  missingCompetencies: Array<{ skill: string; whyItMatters: string }>;
  priorityImprovementAreas: Array<{ skill: string; priority: 'High' | 'Medium' | 'Low'; reason: string }>;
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
}

export async function generateSkillGapAnalysisAI(context: {
  studentName: string;
  careerTitle: string;
  readinessScore: number | null;
  assessmentCoveragePct: number;
  competencies: Array<{
    skillName: string;
    requiredLevel: number;
    weight: number;
    studentScore: number | null;
    verificationStatus: string;
    evidenceCount: number;
    gapStatus: string;
  }>;
  projects: Array<{ title: string; technologies: string[]; skills: string[] }>;
  learningGoals: string;
}): Promise<{ data: SkillGapReportPayload; modelUsed: string }> {
  const ai = getGeminiClient();
  const model = 'gemini-helium';

  const systemInstruction = [
    'You are an academic career readiness analyst for SkillProof AI.',
    'STRICT GROUNDING RULES:',
    '- Use ONLY the actual assessment scores, evidence counts, and project titles supplied in the JSON input.',
    '- NEVER invent, estimate, or alter any student score.',
    '- Competencies with studentScore = null MUST be reported under missingCompetencies as Not Assessed.',
    '- NEVER promise employment, job placement, or hiring probability.',
    '- Explain briefly why each recommendation is being made based on the student gap data.',
    '- Keep language concise, practical, encouraging, and suitable for a college engineering student.',
    '- Generate 6 structured roadmapSteps spanning weeks 1 to 4.',
  ].join('\n');

  const prompt = `Analyze this student's verified competency profile and produce a structured JSON skill-gap report.\n\nStudent Data:\n${JSON.stringify(context, null, 2)}`;

  const interaction = await ai.interactions.create({
    model,
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          overallAnalysis: { type: 'string' },
          strongestCompetencies: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                skill: { type: 'string' },
                evidenceSummary: { type: 'string' },
              },
              required: ['skill', 'evidenceSummary'],
            },
          },
          weakCompetencies: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                skill: { type: 'string' },
                gapReason: { type: 'string' },
              },
              required: ['skill', 'gapReason'],
            },
          },
          missingCompetencies: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                skill: { type: 'string' },
                whyItMatters: { type: 'string' },
              },
              required: ['skill', 'whyItMatters'],
            },
          },
          priorityImprovementAreas: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                skill: { type: 'string' },
                priority: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['skill', 'priority', 'reason'],
            },
          },
          recommendedTopics: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                skill: { type: 'string' },
                topics: { type: 'array', items: { type: 'string' } },
              },
              required: ['skill', 'topics'],
            },
          },
          recommendedChallenges: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                skill: { type: 'string' },
                difficulty: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['title', 'skill', 'difficulty', 'reason'],
            },
          },
          suggestedProjects: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                skills: { type: 'array', items: { type: 'string' } },
                outcome: { type: 'string' },
              },
              required: ['title', 'skills', 'outcome'],
            },
          },
          careerAdvice: { type: 'string' },
          roadmapSteps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                weekNumber: { type: 'integer' },
                title: { type: 'string' },
                description: { type: 'string' },
                category: { type: 'string' },
                skillName: { type: 'string' },
                dailyActivity: { type: 'string' },
              },
              required: ['weekNumber', 'title', 'description', 'category', 'skillName', 'dailyActivity'],
            },
          },
        },
        required: [
          'overallAnalysis',
          'strongestCompetencies',
          'weakCompetencies',
          'missingCompetencies',
          'priorityImprovementAreas',
          'recommendedTopics',
          'recommendedChallenges',
          'suggestedProjects',
          'careerAdvice',
          'roadmapSteps',
        ],
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('AI analysis returned an empty response. Please try again.');
  }
  const parsed = JSON.parse(raw) as SkillGapReportPayload;

  // Normalize enums strictly
  const validCategories = new Set(['study', 'practice', 'coding', 'project', 'milestone']);
  parsed.roadmapSteps = (parsed.roadmapSteps || []).map((step) => ({
    ...step,
    weekNumber: Math.min(8, Math.max(1, Number(step.weekNumber) || 1)),
    category: (validCategories.has(step.category) ? step.category : 'study') as SkillGapReportPayload['roadmapSteps'][number]['category'],
  }));

  parsed.priorityImprovementAreas = (parsed.priorityImprovementAreas || []).map((item) => ({
    ...item,
    priority:
      item.priority === 'High' || item.priority === 'Medium' || item.priority === 'Low'
        ? item.priority
        : 'Medium',
  }));

  return { data: parsed, modelUsed: model };
}

export interface ProjectReviewPayload {
  rubricScores: {
    relevance: number;
    functionality: number;
    technicalImplementation: number;
    problemSolving: number;
    documentation: number;
    demonstratedCompetencies: number;
  };
  overallScore: number;
  strengths: string[];
  improvements: string[];
  missingDocumentation: string[];
  demonstratedSkills: string[];
  suggestedNextSteps: string[];
  reviewNote: string;
}

export async function generateProjectReviewAI(project: {
  title: string;
  description: string;
  technologies: string[];
  skills: string[];
  githubUrl: string;
  liveUrl: string;
  documentationNotes: string;
  fileName: string | null;
}): Promise<{ data: ProjectReviewPayload; modelUsed: string }> {
  const ai = getGeminiClient();
  const model = 'gemini-helium';

  const systemInstruction = [
    'You are an advisory software project reviewer for SkillProof AI.',
    'STRICT HONESTY RULES:',
    '- You have NOT fetched or inspected external GitHub repositories, live websites, or private files.',
    '- Base your advisory rubric evaluation strictly on the metadata, description, technologies, skills, and documentation notes provided below.',
    '- Explicitly state in reviewNote that this is an advisory review based on submitted metadata, not a code audit or official grade.',
    '- Score each rubric dimension from 0 to 100 fairly (penalize missing links, thin descriptions, or missing documentation honestly).',
  ].join('\n');

  const prompt = `Evaluate this student project submission using the SkillProof advisory rubric.\n\nSubmission:\n${JSON.stringify(project, null, 2)}`;

  const interaction = await ai.interactions.create({
    model,
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          rubricScores: {
            type: 'object',
            properties: {
              relevance: { type: 'integer' },
              functionality: { type: 'integer' },
              technicalImplementation: { type: 'integer' },
              problemSolving: { type: 'integer' },
              documentation: { type: 'integer' },
              demonstratedCompetencies: { type: 'integer' },
            },
            required: [
              'relevance',
              'functionality',
              'technicalImplementation',
              'problemSolving',
              'documentation',
              'demonstratedCompetencies',
            ],
          },
          overallScore: { type: 'number' },
          strengths: { type: 'array', items: { type: 'string' } },
          improvements: { type: 'array', items: { type: 'string' } },
          missingDocumentation: { type: 'array', items: { type: 'string' } },
          demonstratedSkills: { type: 'array', items: { type: 'string' } },
          suggestedNextSteps: { type: 'array', items: { type: 'string' } },
          reviewNote: { type: 'string' },
        },
        required: [
          'rubricScores',
          'overallScore',
          'strengths',
          'improvements',
          'missingDocumentation',
          'demonstratedSkills',
          'suggestedNextSteps',
          'reviewNote',
        ],
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('AI project review returned an empty response.');
  }
  const parsed = JSON.parse(raw) as ProjectReviewPayload;
  const r = parsed.rubricScores;
  const avg = Math.round(
    ((r.relevance + r.functionality + r.technicalImplementation + r.problemSolving + r.documentation + r.demonstratedCompetencies) / 6) * 10
  ) / 10;
  parsed.overallScore = avg;

  return { data: parsed, modelUsed: model };
}
