export type SkillImportance = 'CORE' | 'IMPORTANT' | 'USEFUL' | 'OPTIONAL';

export type EvidenceType =
  | 'PROJECT'
  | 'GITHUB_REPOSITORY'
  | 'HACKATHON'
  | 'CERTIFICATE'
  | 'COURSEWORK';

export type EvidenceCategory = 'PRACTICAL' | 'LEARNING';

export type VerificationStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

export type ReadinessTier = 'EARLY_STAGE' | 'NEEDS_WORK' | 'CLOSE' | 'READY';

export type ConfidenceLevel = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH';

export type ArtifactKeyType = 'REPOSITORY' | 'PROJECT_DEMO';

export const IMPORTANCE_WEIGHT: Readonly<Record<SkillImportance, number>> = {
  CORE: 4,
  IMPORTANT: 3,
  USEFUL: 2,
  OPTIONAL: 1,
};

export const EVIDENCE_TYPE_CATEGORY: Readonly<Record<EvidenceType, EvidenceCategory>> = {
  PROJECT: 'PRACTICAL',
  GITHUB_REPOSITORY: 'PRACTICAL',
  HACKATHON: 'PRACTICAL',
  CERTIFICATE: 'LEARNING',
  COURSEWORK: 'LEARNING',
};

export const READINESS_TIER_LABELS: Readonly<Record<ReadinessTier, string>> = {
  EARLY_STAGE: 'Early Stage',
  NEEDS_WORK: 'Needs Work',
  CLOSE: 'Close',
  READY: 'Ready',
};

export const EVIDENCE_TYPE_LABELS: Readonly<Record<EvidenceType, string>> = {
  PROJECT: 'Project',
  GITHUB_REPOSITORY: 'GitHub Repository',
  HACKATHON: 'Hackathon',
  CERTIFICATE: 'Certificate',
  COURSEWORK: 'Coursework',
};

// =============================================================================
// Structured Evidence Assessment Rubric v1 (questionSetVersion = "v1")
// =============================================================================

export const QUESTION_SET_VERSION_V1 = 'v1';

export type ImplementationScope =
  | 'SNIPPET'
  | 'SCRIPT_OR_MODULE'
  | 'FEATURE_COMPLETE_APP'
  | 'FULL_PRODUCTION_SYSTEM';

export type ContributionRole =
  | 'SOLO'
  | 'LEAD_OR_PRIMARY'
  | 'MAJOR_CONTRIBUTOR'
  | 'MINOR_CONTRIBUTOR';

export interface PracticalRubricAnswersV1 {
  implementationScope: ImplementationScope;
  contributionRole: ContributionRole;
  contributionSummary?: string;
  usesPersistentData: boolean;
  implementsAuthOrSecurity: boolean;
  handlesAsyncOrExternalApis: boolean;
  includesAlgorithmsOrCoreLogic: boolean;
  hasAutomatedTests: boolean;
  hasDocumentation: boolean;
  isDeployedOrRunnable: boolean;
  hasErrorHandlingAndValidation: boolean;
  hasCodeReviewOrCi: boolean;
}

export type LearningCompletionType =
  | 'READING_ONLY'
  | 'GRADED_COURSEWORK'
  | 'EXAM_PASSED'
  | 'CAPSTONE_VERIFIED';

export interface LearningRubricAnswersV1 {
  completionType: LearningCompletionType;
  hasAssessmentsOrAssignments: boolean;
  includesHandsOnExercises: boolean;
}

export type RubricAnswersV1 = PracticalRubricAnswersV1 | LearningRubricAnswersV1;

// =============================================================================
// API Error Shapes
// =============================================================================

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string[]>;
  };
}

// =============================================================================
// Auth & Profile DTOs
// =============================================================================

export interface AuthTokensDto {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface UserDto {
  id: string;
  email: string;
  createdAt: string;
}

export interface RoleSummaryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  currentFrameworkVersion: string;
}

export interface SkillDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export interface RoleSkillDto {
  skillId: string;
  skillSlug: string;
  skillName: string;
  importance: SkillImportance;
  weight: number;
  frameworkVersion: string;
}

export interface RoleDetailDto extends RoleSummaryDto {
  skills: RoleSkillDto[];
}

export interface StudentProfileDto {
  id: string;
  userId: string;
  email: string;
  fullName: string | null;
  graduationYear: number | null;
  institution: string | null;
  bio: string | null;
  targetRoleId: string | null;
  targetRole: RoleSummaryDto | null;
  createdAt: string;
  updatedAt: string;
}

// =============================================================================
// Evidence & Artifact DTOs
// =============================================================================

export interface ArtifactKeyDto {
  id: string;
  artifactId: string;
  keyType: ArtifactKeyType;
  normalizedValue: string;
  createdAt: string;
}

export interface EvidenceSkillDto {
  id: string;
  skillId: string;
  skillSlug: string;
  skillName: string;
  questionSetVersion: string;
  answers: RubricAnswersV1;
  derivedPreview?: {
    practicalDepth: number | null;
    quality: number | null;
  };
}

export interface EvidenceDto {
  id: string;
  type: EvidenceType;
  category: EvidenceCategory;
  title: string;
  description: string | null;
  artifactId: string | null;
  corroboratesArtifactId: string | null;
  declaredArtifactId: string | null;
  activityDate: string;
  sourceUrl: string | null;
  demoUrl: string | null;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
  skills: EvidenceSkillDto[];
  artifactKeys: ArtifactKeyDto[];
  certificateDetail: {
    issuingOrganization: string | null;
    courseName: string | null;
    completionDate: string | null;
    credentialUrl: string | null;
  } | null;
  gitHubRepositoryLink: {
    repoOwner: string | null;
    repoName: string | null;
    description: string | null;
    repoUrl: string | null;
  } | null;
  hackathonDetail: {
    eventName: string | null;
    organizer: string | null;
    eventDate: string | null;
    teamSize: number | null;
    placement: string | null;
    contributionDescription: string | null;
  } | null;
}

export interface ArtifactDetailDto {
  id: string;
  createdAt: string;
  updatedAt: string;
  keys: ArtifactKeyDto[];
  evidence: Array<{
    id: string;
    type: EvidenceType;
    category: EvidenceCategory;
    title: string;
    activityDate: string;
    sourceUrl: string | null;
    demoUrl: string | null;
  }>;
  corroboratingEvidence: Array<{
    id: string;
    type: EvidenceType;
    category: EvidenceCategory;
    title: string;
    activityDate: string;
    sourceUrl: string | null;
  }>;
}

// =============================================================================
// Assessment DTOs
// =============================================================================

export interface SkillAssessmentEvidenceDto {
  id: string;
  evidenceIdSnapshot: string;
  artifactIdSnapshot: string | null;
  artifactCanonicalKeySnapshot: string | null;
  evidenceType: EvidenceType;
  evidenceCategory: EvidenceCategory;
  evidenceTitle: string;
  activityDate: string;
  questionSetVersion: string;
  practicalDepth: number | null;
  quality: number | null;
  recencyMultiplier: number | null;
  evidenceScore: number;
  isPrimaryPractical: boolean;
  contributionDescription: string | null;
}

export interface SkillAssessmentDto {
  id: string;
  skillId: string;
  skillSlug: string;
  skillName: string;
  importance: SkillImportance;
  weight: number;
  confidence: ConfidenceLevel;
  skillScore: number;
  practicalArtifactCount: number;
  certificateCount: number;
  targetScore: number;
  gap: number;
  priorityScore: number;
  isCoreGateTrigger: boolean;
  explanation?: string;
  recommendation?: string;
  evidence: SkillAssessmentEvidenceDto[];
}

export interface ExcludedEvidenceDto {
  evidenceId: string;
  title: string;
  skillId: string;
  reason: 'REQUIRES_REANSWERING' | 'INVALID_INPUT' | 'INCOMPATIBLE_VERSION';
  questionSetVersion: string;
  details?: string;
}

export interface ReadinessAssessmentDto {
  id: string;
  roleId: string;
  roleSlug: string;
  roleName: string;
  evaluationDate: string;
  scoringConfigVersion: string;
  frameworkVersion: string;
  overallScore: number;
  readinessTier: ReadinessTier;
  rawTierBeforeCoreGate?: ReadinessTier;
  coreGateTriggered: boolean;
  coreGateSkillIds: string[];
  coreGateSkillNames: string[];
  createdAt: string;
  skills: SkillAssessmentDto[];
  excludedEvidence: ExcludedEvidenceDto[];
}

// =============================================================================
// Action Plan & Progress DTOs
// =============================================================================

export type ActionItemStatus = 'OPEN' | 'COMPLETED' | 'DISMISSED';

export interface ActionItemDto {
  id: string;
  actionPlanId: string;
  skillId: string;
  skillSlug: string;
  skillName: string;
  importance?: SkillImportance;
  title: string;
  description: string | null;
  priority: number;
  status: ActionItemStatus;
  completedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActionPlanDto {
  id: string;
  readinessAssessmentId: string | null;
  roleName: string | null;
  createdAt: string;
  updatedAt: string;
  totalItems: number;
  completedItems: number;
  dismissedItems: number;
  items: ActionItemDto[];
}

export interface ProgressHistoryPointDto {
  assessmentId: string;
  roleId: string;
  roleSlug: string;
  roleName: string;
  evaluationDate: string;
  overallScore: number;
  readinessTier: ReadinessTier;
  coreGateTriggered: boolean;
  scoringConfigVersion: string;
  frameworkVersion: string;
  createdAt: string;
}

export interface ProgressSummaryDto {
  totalAssessments: number;
  totalEvidence: number;
  totalArtifacts: number;
  latestScore: number | null;
  latestTier: ReadinessTier | null;
  scoreDelta: number | null;
  activePlanTotal: number;
  activePlanCompleted: number;
  history: ProgressHistoryPointDto[];
}

// =============================================================================
// Public Recruiter Demo DTO
// =============================================================================

export interface DemoPayloadDto {
  profile: {
    fullName: string;
    institution: string;
    graduationYear: number;
    bio: string;
    targetRole: RoleSummaryDto;
  };
  scoringConfigVersion: string;
  frameworkVersion: string;
  latestAssessment: ReadinessAssessmentDto;
  evidence: EvidenceDto[];
  actionPlan: ActionPlanDto;
  progress: ProgressSummaryDto;
}

export interface ScoringConfigPublicDto {
  version: string;
  description: string | null;
  practicalDepthWeight: number;
  qualityWeight: number;
  recencyMin: number;
  recencyMax: number;
  recencyDecayMonths: number;
  practicalW1: number;
  practicalW2: number;
  practicalW3: number;
  practicalWTail: number;
  practicalSupportThreshold: number;
  certCapWithPractical: number;
  certCapAlone: number;
  tierNeedsWorkMin: number;
  tierCloseMin: number;
  tierReadyMin: number;
  coreGateMin: number;
  activeQuestionSetVersion: string;
}
