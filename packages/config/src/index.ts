import type {
  ContributionRole,
  ImplementationScope,
  LearningCompletionType,
  SkillImportance,
} from '@internship-os/shared-types';

/**
 * Canonical ScoringConfig v1 values mirroring prisma/schema.prisma and SCORING_MODEL.md.
 */
export const CANONICAL_SCORING_CONFIG_V1 = Object.freeze({
  version: 'v1',
  description: 'Evidence Aggregation v1 canonical baseline',
  practicalDepthWeight: 0.6,
  qualityWeight: 0.4,
  recencyMin: 0.5,
  recencyMax: 1.0,
  recencyDecayMonths: 12,
  practicalW1: 1.0,
  practicalW2: 0.1,
  practicalW3: 0.05,
  practicalWTail: 0.02,
  practicalSupportThreshold: 0.5,
  certCapWithPractical: 5.0,
  certCapAlone: 40.0,
  certW1Standalone: 1.0,
  certW2Standalone: 0.15,
  certWTailStandalone: 0.05,
  certW1WithPractical: 0.05,
  certWTailWithPractical: 0.02,
  tierNeedsWorkMin: 40,
  tierCloseMin: 70,
  tierReadyMin: 85,
  coreGateMin: 40,
  activeQuestionSetVersion: 'v1',
});

export const FRAMEWORK_VERSION_MVP1 = 'mvp-1';

export interface CanonicalRoleSeed {
  slug: string;
  name: string;
  description: string;
  skills: ReadonlyArray<{
    slug: string;
    name: string;
    importance: SkillImportance;
    weight: number;
  }>;
}

export interface CanonicalSkillSeed {
  slug: string;
  name: string;
  description: string;
}

export const CANONICAL_SKILLS: ReadonlyArray<CanonicalSkillSeed> = Object.freeze([
  {
    slug: 'dsa',
    name: 'Data Structures & Algorithms',
    description: 'Problem decomposition, core data structures, algorithmic complexity, and graph/tree/DP reasoning.',
  },
  {
    slug: 'prog-fund',
    name: 'Programming Fundamentals',
    description: 'Clean modular code, debugging, language idioms, state management, and maintainable design.',
  },
  {
    slug: 'git',
    name: 'Git & Version Control',
    description: 'Branching workflows, meaningful commits, pull requests, code review hygiene, and conflict resolution.',
  },
  {
    slug: 'db-sql',
    name: 'Database Systems & SQL',
    description: 'Relational modeling, normalization, SQL querying, indexing, constraints, and migration safety.',
  },
  {
    slug: 'web-rest',
    name: 'Web Fundamentals & REST APIs',
    description: 'HTTP semantics, REST endpoint design, request validation, authentication, and error handling.',
  },
  {
    slug: 'testing-qa',
    name: 'Testing & Quality Assurance',
    description: 'Automated unit/integration/end-to-end tests, edge-case coverage, and regression protection.',
  },
  {
    slug: 'sys-design',
    name: 'System Design & Architecture',
    description: 'Component boundaries, data flow, modularity, trade-off analysis, and operational reliability.',
  },
  {
    slug: 'frontend-core',
    name: 'Frontend Core (HTML/CSS/JS)',
    description: 'Semantic HTML, accessible markup, responsive CSS layouts, and core browser JavaScript.',
  },
  {
    slug: 'frontend-frameworks',
    name: 'Frontend Frameworks & UI Engineering',
    description: 'Component architecture, state flow, forms, performance optimization, and accessible UI patterns.',
  },
  {
    slug: 'data-analysis',
    name: 'Data Analysis & Visualization',
    description: 'Data cleaning, exploratory analysis, reproducible notebooks, and clear quantitative storytelling.',
  },
  {
    slug: 'applied-stats',
    name: 'Applied Statistics & Mathematics',
    description: 'Probability, hypothesis testing, distributions, correlation vs causation, and metric rigor.',
  },
]);

/**
 * Locked mvp-1 role-skill framework table (DECISIONS.md ADR-027).
 */
export const CANONICAL_ROLES_MVP1: ReadonlyArray<CanonicalRoleSeed> = Object.freeze([
  {
    slug: 'swe-intern',
    name: 'Software Engineer Intern',
    description: 'Generalist software engineering internship covering algorithms, core coding, systems, and web fundamentals.',
    skills: [
      { slug: 'dsa', name: 'Data Structures & Algorithms', importance: 'CORE', weight: 4 },
      { slug: 'prog-fund', name: 'Programming Fundamentals', importance: 'CORE', weight: 4 },
      { slug: 'git', name: 'Git & Version Control', importance: 'CORE', weight: 4 },
      { slug: 'db-sql', name: 'Database Systems & SQL', importance: 'IMPORTANT', weight: 3 },
      { slug: 'web-rest', name: 'Web Fundamentals & REST APIs', importance: 'IMPORTANT', weight: 3 },
      { slug: 'testing-qa', name: 'Testing & Quality Assurance', importance: 'USEFUL', weight: 2 },
      { slug: 'sys-design', name: 'System Design & Architecture', importance: 'OPTIONAL', weight: 1 },
    ],
  },
  {
    slug: 'backend-intern',
    name: 'Backend Developer Intern',
    description: 'API engineering, relational databases, authentication, testing, and maintainable server architecture.',
    skills: [
      { slug: 'db-sql', name: 'Database Systems & SQL', importance: 'CORE', weight: 4 },
      { slug: 'web-rest', name: 'Web Fundamentals & REST APIs', importance: 'CORE', weight: 4 },
      { slug: 'prog-fund', name: 'Programming Fundamentals', importance: 'CORE', weight: 4 },
      { slug: 'git', name: 'Git & Version Control', importance: 'IMPORTANT', weight: 3 },
      { slug: 'testing-qa', name: 'Testing & Quality Assurance', importance: 'IMPORTANT', weight: 3 },
      { slug: 'dsa', name: 'Data Structures & Algorithms', importance: 'IMPORTANT', weight: 3 },
      { slug: 'sys-design', name: 'System Design & Architecture', importance: 'USEFUL', weight: 2 },
    ],
  },
  {
    slug: 'frontend-intern',
    name: 'Frontend Developer Intern',
    description: 'Semantic web fundamentals, UI component engineering, accessibility, API integration, and browser performance.',
    skills: [
      { slug: 'frontend-core', name: 'Frontend Core (HTML/CSS/JS)', importance: 'CORE', weight: 4 },
      { slug: 'frontend-frameworks', name: 'Frontend Frameworks & UI Engineering', importance: 'CORE', weight: 4 },
      { slug: 'web-rest', name: 'Web Fundamentals & REST APIs', importance: 'CORE', weight: 4 },
      { slug: 'git', name: 'Git & Version Control', importance: 'IMPORTANT', weight: 3 },
      { slug: 'prog-fund', name: 'Programming Fundamentals', importance: 'USEFUL', weight: 2 },
      { slug: 'testing-qa', name: 'Testing & Quality Assurance', importance: 'USEFUL', weight: 2 },
      { slug: 'dsa', name: 'Data Structures & Algorithms', importance: 'OPTIONAL', weight: 1 },
    ],
  },
  {
    slug: 'data-analyst-intern',
    name: 'Data Analyst Intern',
    description: 'SQL querying, exploratory data analysis, statistical reasoning, and communicating quantitative insights.',
    skills: [
      { slug: 'db-sql', name: 'Database Systems & SQL', importance: 'CORE', weight: 4 },
      { slug: 'data-analysis', name: 'Data Analysis & Visualization', importance: 'CORE', weight: 4 },
      { slug: 'applied-stats', name: 'Applied Statistics & Mathematics', importance: 'CORE', weight: 4 },
      { slug: 'prog-fund', name: 'Programming Fundamentals', importance: 'IMPORTANT', weight: 3 },
      { slug: 'git', name: 'Git & Version Control', importance: 'IMPORTANT', weight: 3 },
      { slug: 'web-rest', name: 'Web Fundamentals & REST APIs', importance: 'OPTIONAL', weight: 1 },
    ],
  },
]);

/**
 * Deterministic scoring table for Evidence Assessment Rubric v1.
 * Shared so frontend previews and documentation never drift from server derivation.
 * Server ALWAYS recomputes authoritative PracticalDepth and Quality.
 */
export const RUBRIC_V1_PRACTICAL_POINTS = Object.freeze({
  implementationScope: {
    SNIPPET: 10,
    SCRIPT_OR_MODULE: 25,
    FEATURE_COMPLETE_APP: 40,
    FULL_PRODUCTION_SYSTEM: 50,
  } satisfies Record<ImplementationScope, number>,
  contributionRole: {
    SOLO: 25,
    LEAD_OR_PRIMARY: 22,
    MAJOR_CONTRIBUTOR: 16,
    MINOR_CONTRIBUTOR: 6,
  } satisfies Record<ContributionRole, number>,
  complexity: {
    usesPersistentData: 6,
    implementsAuthOrSecurity: 6,
    handlesAsyncOrExternalApis: 5,
    includesAlgorithmsOrCoreLogic: 8,
  },
  quality: {
    hasAutomatedTests: 25,
    hasDocumentation: 20,
    isDeployedOrRunnable: 20,
    hasErrorHandlingAndValidation: 15,
    hasCodeReviewOrCi: 10,
    hasVerificationUrl: 10,
  },
});

export const RUBRIC_V1_LEARNING_POINTS = Object.freeze({
  completionType: {
    READING_ONLY: 35,
    GRADED_COURSEWORK: 60,
    EXAM_PASSED: 75,
    CAPSTONE_VERIFIED: 90,
  } satisfies Record<LearningCompletionType, number>,
  hasAssessmentsOrAssignments: 5,
  includesHandsOnExercises: 5,
});

export const TARGET_SCORES_BY_IMPORTANCE: Readonly<Record<SkillImportance, number>> = Object.freeze({
  CORE: 85,
  IMPORTANT: 70,
  USEFUL: 60,
  OPTIONAL: 50,
});
