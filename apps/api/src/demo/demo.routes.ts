import { Router } from 'express';
import {
  BACKEND_INTERN_SKILLS_MVP1,
  calculateReadiness,
  DEFAULT_SCORING_CONFIG_V1,
  FRAMEWORK_VERSION_MVP1,
} from '@internship-os/readiness-engine';
import {
  DemoPayloadDto,
  EvidenceDto,
  LearningRubricAnswersV1,
  PracticalRubricAnswersV1,
  QUESTION_SET_VERSION_V1,
  ReadinessTier,
  SkillImportance,
} from '@internship-os/shared-types';
import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { mapActionPlanToDto } from '../action-plan/action-plan.service';
import { mapEvidenceToDto } from '../evidence/evidence.mapper';
import { asyncHandler } from '../lib/async-handler';
import { deriveScoresFromRubricV1 } from '../lib/rubric';
import { mapAssessmentToDto } from '../readiness-engine/readiness.service';

export const demoRouter = Router();

/**
 * Deterministic fallback builder used only when the database has not been seeded yet.
 * Runs the real @internship-os/readiness-engine against curated sample facts.
 */
function buildFallbackDemoPayload(): DemoPayloadDto {
  const evalDate1 = '2026-09-10T00:00:00.000Z';
  const evalDate2 = '2026-12-01T00:00:00.000Z';

  const ledgerAnswers: PracticalRubricAnswersV1 = {
    implementationScope: 'FULL_PRODUCTION_SYSTEM',
    contributionRole: 'SOLO',
    contributionSummary: 'Designed schema, REST endpoints, JWT rotation, and automated test suite.',
    usesPersistentData: true,
    implementsAuthOrSecurity: true,
    handlesAsyncOrExternalApis: true,
    includesAlgorithmsOrCoreLogic: true,
    hasAutomatedTests: true,
    hasDocumentation: true,
    isDeployedOrRunnable: true,
    hasErrorHandlingAndValidation: true,
    hasCodeReviewOrCi: true,
  };

  const repoMirrorAnswers: PracticalRubricAnswersV1 = {
    implementationScope: 'FEATURE_COMPLETE_APP',
    contributionRole: 'SOLO',
    usesPersistentData: true,
    implementsAuthOrSecurity: true,
    handlesAsyncOrExternalApis: false,
    includesAlgorithmsOrCoreLogic: true,
    hasAutomatedTests: true,
    hasDocumentation: true,
    isDeployedOrRunnable: true,
    hasErrorHandlingAndValidation: true,
    hasCodeReviewOrCi: false,
  };

  const hackathonAnswers: PracticalRubricAnswersV1 = {
    implementationScope: 'FEATURE_COMPLETE_APP',
    contributionRole: 'MAJOR_CONTRIBUTOR',
    contributionSummary: 'Owned PostgreSQL queue schema and WebSocket broadcast worker in a team of 3.',
    usesPersistentData: true,
    implementsAuthOrSecurity: false,
    handlesAsyncOrExternalApis: true,
    includesAlgorithmsOrCoreLogic: true,
    hasAutomatedTests: false,
    hasDocumentation: true,
    isDeployedOrRunnable: true,
    hasErrorHandlingAndValidation: true,
    hasCodeReviewOrCi: false,
  };

  const cliAnswers: PracticalRubricAnswersV1 = {
    implementationScope: 'SCRIPT_OR_MODULE',
    contributionRole: 'SOLO',
    usesPersistentData: true,
    implementsAuthOrSecurity: false,
    handlesAsyncOrExternalApis: false,
    includesAlgorithmsOrCoreLogic: true,
    hasAutomatedTests: true,
    hasDocumentation: true,
    isDeployedOrRunnable: true,
    hasErrorHandlingAndValidation: false,
    hasCodeReviewOrCi: false,
  };

  const certAnswers: LearningRubricAnswersV1 = {
    completionType: 'CAPSTONE_VERIFIED',
    hasAssessmentsOrAssignments: true,
    includesHandsOnExercises: true,
  };

  const ledgerDerived = deriveScoresFromRubricV1({
    category: 'PRACTICAL',
    answers: ledgerAnswers,
    hasVerificationUrl: true,
    questionSetVersion: QUESTION_SET_VERSION_V1,
  });
  const mirrorDerived = deriveScoresFromRubricV1({
    category: 'PRACTICAL',
    answers: repoMirrorAnswers,
    hasVerificationUrl: true,
    questionSetVersion: QUESTION_SET_VERSION_V1,
  });
  const hackDerived = deriveScoresFromRubricV1({
    category: 'PRACTICAL',
    answers: hackathonAnswers,
    hasVerificationUrl: true,
    questionSetVersion: QUESTION_SET_VERSION_V1,
  });
  const cliDerived = deriveScoresFromRubricV1({
    category: 'PRACTICAL',
    answers: cliAnswers,
    hasVerificationUrl: true,
    questionSetVersion: QUESTION_SET_VERSION_V1,
  });
  const certDerived = deriveScoresFromRubricV1({
    category: 'LEARNING',
    answers: certAnswers,
    hasVerificationUrl: true,
    questionSetVersion: QUESTION_SET_VERSION_V1,
  });

  const baseEvidence = [
    {
      id: 'demo-ev-ledger-api',
      title: 'LedgerFlow Personal Finance REST API',
      type: 'PROJECT',
      category: 'PRACTICAL' as const,
      activityDate: '2026-10-18T00:00:00.000Z',
      artifactId: 'demo-art-ledger',
      skills: ['db-sql', 'web-rest', 'prog-fund', 'git', 'testing-qa'].map((skillId) => ({
        skillId,
        questionSetVersion: QUESTION_SET_VERSION_V1,
        practicalDepth: ledgerDerived.practicalDepth,
        quality: ledgerDerived.quality,
        answers: ledgerAnswers as unknown as Record<string, unknown>,
      })),
    },
    {
      id: 'demo-ev-ledger-repo',
      title: 'LedgerFlow GitHub Repository',
      type: 'GITHUB_REPOSITORY',
      category: 'PRACTICAL' as const,
      activityDate: '2026-10-14T00:00:00.000Z',
      artifactId: 'demo-art-ledger',
      skills: ['db-sql', 'web-rest', 'git'].map((skillId) => ({
        skillId,
        questionSetVersion: QUESTION_SET_VERSION_V1,
        practicalDepth: mirrorDerived.practicalDepth,
        quality: mirrorDerived.quality,
        answers: repoMirrorAnswers as unknown as Record<string, unknown>,
      })),
    },
    {
      id: 'demo-ev-hackathon',
      title: 'CampusPulse Queue Monitor',
      type: 'HACKATHON',
      category: 'PRACTICAL' as const,
      activityDate: '2026-08-22T00:00:00.000Z',
      artifactId: 'demo-art-campuspulse',
      skills: ['db-sql', 'web-rest', 'sys-design', 'git'].map((skillId) => ({
        skillId,
        questionSetVersion: QUESTION_SET_VERSION_V1,
        practicalDepth: hackDerived.practicalDepth,
        quality: hackDerived.quality,
        answers: hackathonAnswers as unknown as Record<string, unknown>,
      })),
    },
    {
      id: 'demo-ev-cli',
      title: 'Algorithmic Task Scheduler CLI',
      type: 'PROJECT',
      category: 'PRACTICAL' as const,
      activityDate: '2026-04-05T00:00:00.000Z',
      artifactId: 'demo-art-cli',
      skills: ['dsa', 'prog-fund', 'testing-qa'].map((skillId) => ({
        skillId,
        questionSetVersion: QUESTION_SET_VERSION_V1,
        practicalDepth: cliDerived.practicalDepth,
        quality: cliDerived.quality,
        answers: cliAnswers as unknown as Record<string, unknown>,
      })),
    },
    {
      id: 'demo-ev-cert',
      title: 'PostgreSQL Internals & Query Tuning',
      type: 'CERTIFICATE',
      category: 'LEARNING' as const,
      activityDate: '2026-07-10T00:00:00.000Z',
      artifactId: 'demo-art-pg-cert',
      corroboratesArtifactId: 'demo-art-ledger',
      skills: [
        {
          skillId: 'db-sql',
          questionSetVersion: QUESTION_SET_VERSION_V1,
          quality: certDerived.quality,
          score: certDerived.score,
          answers: certAnswers as unknown as Record<string, unknown>,
        },
      ],
    },
  ];

  const earlyRun = calculateReadiness(
    {
      targetRoleId: 'backend-intern',
      roleTitle: 'Backend Developer Intern',
      frameworkVersion: FRAMEWORK_VERSION_MVP1,
      roleSkills: [...BACKEND_INTERN_SKILLS_MVP1],
      evidence: baseEvidence.slice(2),
      evaluationDate: evalDate1,
      scoringConfig: DEFAULT_SCORING_CONFIG_V1,
    },
    DEFAULT_SCORING_CONFIG_V1
  );

  const latestRun = calculateReadiness(
    {
      targetRoleId: 'backend-intern',
      roleTitle: 'Backend Developer Intern',
      frameworkVersion: FRAMEWORK_VERSION_MVP1,
      roleSkills: [...BACKEND_INTERN_SKILLS_MVP1],
      evidence: baseEvidence,
      evaluationDate: evalDate2,
      scoringConfig: DEFAULT_SCORING_CONFIG_V1,
    },
    DEFAULT_SCORING_CONFIG_V1
  );

  const gapMap = new Map(latestRun.skillGaps.map((g) => [g.skillId, g]));

  const evidenceDtos: EvidenceDto[] = [
    {
      id: 'demo-ev-ledger-api',
      type: 'PROJECT',
      category: 'PRACTICAL',
      title: 'LedgerFlow Personal Finance REST API',
      description: 'Double-entry ledger service built with TypeScript, PostgreSQL, Prisma, and automated integration tests.',
      artifactId: 'demo-art-ledger',
      corroboratesArtifactId: null,
      declaredArtifactId: null,
      activityDate: '2026-10-18T00:00:00.000Z',
      sourceUrl: 'https://github.com/mayapatel-dev/ledgerflow-api',
      demoUrl: 'https://ledgerflow-demo.example.com',
      verificationStatus: 'VERIFIED',
      createdAt: '2026-10-18T00:00:00.000Z',
      updatedAt: '2026-10-18T00:00:00.000Z',
      skills: [
        { id: 'ds-1', skillId: 'db-sql', skillSlug: 'db-sql', skillName: 'Database Systems & SQL', questionSetVersion: 'v1', answers: ledgerAnswers, derivedPreview: { practicalDepth: ledgerDerived.practicalDepth, quality: ledgerDerived.quality } },
        { id: 'ds-2', skillId: 'web-rest', skillSlug: 'web-rest', skillName: 'Web Fundamentals & REST APIs', questionSetVersion: 'v1', answers: ledgerAnswers, derivedPreview: { practicalDepth: ledgerDerived.practicalDepth, quality: ledgerDerived.quality } },
        { id: 'ds-3', skillId: 'prog-fund', skillSlug: 'prog-fund', skillName: 'Programming Fundamentals', questionSetVersion: 'v1', answers: ledgerAnswers, derivedPreview: { practicalDepth: ledgerDerived.practicalDepth, quality: ledgerDerived.quality } },
      ],
      artifactKeys: [
        { id: 'dk-1', artifactId: 'demo-art-ledger', keyType: 'REPOSITORY', normalizedValue: 'github.com/mayapatel-dev/ledgerflow-api', createdAt: '2026-10-18T00:00:00.000Z' },
        { id: 'dk-2', artifactId: 'demo-art-ledger', keyType: 'PROJECT_DEMO', normalizedValue: 'ledgerflow-demo.example.com', createdAt: '2026-10-18T00:00:00.000Z' },
      ],
      certificateDetail: null,
      gitHubRepositoryLink: { repoOwner: 'mayapatel-dev', repoName: 'ledgerflow-api', description: 'LedgerFlow REST API', repoUrl: 'https://github.com/mayapatel-dev/ledgerflow-api' },
      hackathonDetail: null,
    },
    {
      id: 'demo-ev-ledger-repo',
      type: 'GITHUB_REPOSITORY',
      category: 'PRACTICAL',
      title: 'LedgerFlow GitHub Repository',
      description: 'Consolidated into the same Artifact via canonical repository key — adds verification confidence without double-counting.',
      artifactId: 'demo-art-ledger',
      corroboratesArtifactId: null,
      declaredArtifactId: 'demo-art-ledger',
      activityDate: '2026-10-14T00:00:00.000Z',
      sourceUrl: 'https://github.com/mayapatel-dev/ledgerflow-api',
      demoUrl: null,
      verificationStatus: 'VERIFIED',
      createdAt: '2026-10-14T00:00:00.000Z',
      updatedAt: '2026-10-14T00:00:00.000Z',
      skills: [
        { id: 'ds-4', skillId: 'db-sql', skillSlug: 'db-sql', skillName: 'Database Systems & SQL', questionSetVersion: 'v1', answers: repoMirrorAnswers, derivedPreview: { practicalDepth: mirrorDerived.practicalDepth, quality: mirrorDerived.quality } },
        { id: 'ds-5', skillId: 'git', skillSlug: 'git', skillName: 'Git & Version Control', questionSetVersion: 'v1', answers: repoMirrorAnswers, derivedPreview: { practicalDepth: mirrorDerived.practicalDepth, quality: mirrorDerived.quality } },
      ],
      artifactKeys: [
        { id: 'dk-1', artifactId: 'demo-art-ledger', keyType: 'REPOSITORY', normalizedValue: 'github.com/mayapatel-dev/ledgerflow-api', createdAt: '2026-10-18T00:00:00.000Z' },
      ],
      certificateDetail: null,
      gitHubRepositoryLink: { repoOwner: 'mayapatel-dev', repoName: 'ledgerflow-api', description: 'Canonical repository representation', repoUrl: 'https://github.com/mayapatel-dev/ledgerflow-api' },
      hackathonDetail: null,
    },
    {
      id: 'demo-ev-hackathon',
      type: 'HACKATHON',
      category: 'PRACTICAL',
      title: 'CampusPulse Queue Monitor',
      description: 'Live campus dining & lab wait-time backend built during a 36-hour engineering hackathon.',
      artifactId: 'demo-art-campuspulse',
      corroboratesArtifactId: null,
      declaredArtifactId: null,
      activityDate: '2026-08-22T00:00:00.000Z',
      sourceUrl: 'https://github.com/mayapatel-dev/campuspulse',
      demoUrl: null,
      verificationStatus: 'PENDING',
      createdAt: '2026-08-22T00:00:00.000Z',
      updatedAt: '2026-08-22T00:00:00.000Z',
      skills: [
        { id: 'ds-6', skillId: 'sys-design', skillSlug: 'sys-design', skillName: 'System Design & Architecture', questionSetVersion: 'v1', answers: hackathonAnswers, derivedPreview: { practicalDepth: hackDerived.practicalDepth, quality: hackDerived.quality } },
      ],
      artifactKeys: [
        { id: 'dk-3', artifactId: 'demo-art-campuspulse', keyType: 'REPOSITORY', normalizedValue: 'github.com/mayapatel-dev/campuspulse', createdAt: '2026-08-22T00:00:00.000Z' },
      ],
      certificateDetail: null,
      gitHubRepositoryLink: { repoOwner: 'mayapatel-dev', repoName: 'campuspulse', description: 'Queue telemetry API', repoUrl: 'https://github.com/mayapatel-dev/campuspulse' },
      hackathonDetail: { eventName: 'Fall Systems Hack 2026', organizer: 'State CS Society', eventDate: '2026-08-22T00:00:00.000Z', teamSize: 3, placement: 'Finalist', contributionDescription: 'Owned PostgreSQL queue schema and WebSocket broadcast worker in a team of 3.' },
    },
    {
      id: 'demo-ev-cli',
      type: 'PROJECT',
      category: 'PRACTICAL',
      title: 'Algorithmic Task Scheduler CLI',
      description: 'Priority-queue scheduler supporting DAG dependencies, cycle detection, and deterministic replay tests.',
      artifactId: 'demo-art-cli',
      corroboratesArtifactId: null,
      declaredArtifactId: null,
      activityDate: '2026-04-05T00:00:00.000Z',
      sourceUrl: 'https://github.com/mayapatel-dev/task-scheduler-cli',
      demoUrl: null,
      verificationStatus: 'PENDING',
      createdAt: '2026-04-05T00:00:00.000Z',
      updatedAt: '2026-04-05T00:00:00.000Z',
      skills: [
        { id: 'ds-7', skillId: 'dsa', skillSlug: 'dsa', skillName: 'Data Structures & Algorithms', questionSetVersion: 'v1', answers: cliAnswers, derivedPreview: { practicalDepth: cliDerived.practicalDepth, quality: cliDerived.quality } },
      ],
      artifactKeys: [
        { id: 'dk-4', artifactId: 'demo-art-cli', keyType: 'REPOSITORY', normalizedValue: 'github.com/mayapatel-dev/task-scheduler-cli', createdAt: '2026-04-05T00:00:00.000Z' },
      ],
      certificateDetail: null,
      gitHubRepositoryLink: { repoOwner: 'mayapatel-dev', repoName: 'task-scheduler-cli', description: 'Priority-queue task scheduler', repoUrl: 'https://github.com/mayapatel-dev/task-scheduler-cli' },
      hackathonDetail: null,
    },
    {
      id: 'demo-ev-cert',
      type: 'CERTIFICATE',
      category: 'LEARNING',
      title: 'PostgreSQL Internals & Query Tuning',
      description: 'Verified coursework covering indexing, execution plans, transactions, and locking semantics.',
      artifactId: 'demo-art-pg-cert',
      corroboratesArtifactId: 'demo-art-ledger',
      declaredArtifactId: null,
      activityDate: '2026-07-10T00:00:00.000Z',
      sourceUrl: 'https://credentials.example.com/pg-internals-2026',
      demoUrl: null,
      verificationStatus: 'VERIFIED',
      createdAt: '2026-07-10T00:00:00.000Z',
      updatedAt: '2026-07-10T00:00:00.000Z',
      skills: [
        { id: 'ds-8', skillId: 'db-sql', skillSlug: 'db-sql', skillName: 'Database Systems & SQL', questionSetVersion: 'v1', answers: certAnswers, derivedPreview: { practicalDepth: null, quality: certDerived.quality } },
      ],
      artifactKeys: [],
      certificateDetail: { issuingOrganization: 'Database Engineering Institute', courseName: 'PostgreSQL Internals & Query Tuning', completionDate: '2026-07-10T00:00:00.000Z', credentialUrl: 'https://credentials.example.com/pg-internals-2026' },
      gitHubRepositoryLink: null,
      hackathonDetail: null,
    },
  ];

  const skillDtos = latestRun.skills.map((s) => {
    const gap = gapMap.get(s.skillId);
    return {
      id: `demo-sa-${s.skillId}`,
      skillId: s.skillId,
      skillSlug: s.skillId,
      skillName: s.skillName ?? s.skillId,
      importance: s.importance,
      weight: s.weight,
      confidence: s.confidence,
      skillScore: s.skillScore,
      practicalArtifactCount: s.practicalArtifactCount,
      certificateCount: s.certificateCount,
      targetScore: gap?.targetScore ?? 70,
      gap: gap?.gap ?? 0,
      priorityScore: gap?.priorityScore ?? 0,
      isCoreGateTrigger: gap?.isCoreGateTrigger ?? false,
      explanation: s.breakdown.explanation,
      recommendation: gap?.recommendation,
      evidence: s.contributingEvidence.map((ev, idx) => ({
        id: `demo-sae-${s.skillId}-${idx}`,
        evidenceIdSnapshot: ev.evidenceId,
        artifactIdSnapshot: ev.category === 'PRACTICAL' ? ev.artifactId : null,
        artifactCanonicalKeySnapshot: ev.category === 'PRACTICAL' ? ev.artifactId : null,
        evidenceType: ev.type,
        evidenceCategory: ev.category,
        evidenceTitle: ev.title,
        activityDate: ev.activityDate.toISOString(),
        questionSetVersion: ev.questionSetVersion,
        practicalDepth: ev.practicalDepth,
        quality: ev.quality,
        recencyMultiplier: ev.recencyMultiplier,
        evidenceScore: Math.round(ev.evidenceScore * 100) / 100,
        isPrimaryPractical: idx === 0 && ev.category === 'PRACTICAL',
        contributionDescription: null,
      })),
    };
  }).sort((a, b) => b.priorityScore - a.priorityScore);

  const actionItems = latestRun.skillGaps
    .filter((g) => g.gap > 0)
    .slice(0, 5)
    .map((g, idx) => ({
      id: `demo-ai-${g.skillId}`,
      actionPlanId: 'demo-plan-1',
      skillId: g.skillId,
      skillSlug: g.skillId,
      skillName: g.skillName ?? g.skillId,
      importance: g.importance,
      title:
        idx === 0
          ? `Add a second qualifying artifact for ${g.skillName ?? g.skillId}`
          : `Raise verification quality for ${g.skillName ?? g.skillId}`,
      description: g.recommendation,
      priority: Math.round(g.priorityScore),
      status: (idx === 3 ? 'COMPLETED' : 'OPEN') as 'OPEN' | 'COMPLETED',
      completedAt: idx === 3 ? '2026-11-20T00:00:00.000Z' : null,
      notes: idx === 3 ? 'Added unit tests for topological sort edge cases.' : null,
      createdAt: evalDate2,
      updatedAt: evalDate2,
    }));

  return {
    profile: {
      fullName: 'Maya Patel',
      institution: 'State University of Engineering',
      graduationYear: 2027,
      bio: 'Third-year computer science student preparing for backend engineering internships with a focus on PostgreSQL, REST APIs, and reliable systems.',
      targetRole: {
        id: 'backend-intern',
        name: 'Backend Developer Intern',
        slug: 'backend-intern',
        description: 'API engineering, relational databases, authentication, testing, and maintainable server architecture.',
        currentFrameworkVersion: FRAMEWORK_VERSION_MVP1,
      },
    },
    scoringConfigVersion: 'v1',
    frameworkVersion: FRAMEWORK_VERSION_MVP1,
    latestAssessment: {
      id: 'demo-assessment-latest',
      roleId: 'backend-intern',
      roleSlug: 'backend-intern',
      roleName: 'Backend Developer Intern',
      evaluationDate: evalDate2,
      scoringConfigVersion: 'v1',
      frameworkVersion: FRAMEWORK_VERSION_MVP1,
      overallScore: latestRun.overall.overallScore,
      readinessTier: latestRun.overall.readinessTier,
      rawTierBeforeCoreGate: latestRun.overall.rawTierBeforeCoreGate,
      coreGateTriggered: latestRun.overall.coreGateTriggered,
      coreGateSkillIds: latestRun.overall.coreGateSkillIds,
      coreGateSkillNames: latestRun.overall.coreGateSkillIds,
      createdAt: evalDate2,
      skills: skillDtos,
      excludedEvidence: [],
    },
    evidence: evidenceDtos,
    actionPlan: {
      id: 'demo-plan-1',
      readinessAssessmentId: 'demo-assessment-latest',
      roleName: 'Backend Developer Intern',
      createdAt: evalDate2,
      updatedAt: evalDate2,
      totalItems: actionItems.length,
      completedItems: actionItems.filter((i) => i.status === 'COMPLETED').length,
      dismissedItems: 0,
      items: actionItems,
    },
    progress: {
      totalAssessments: 2,
      totalEvidence: evidenceDtos.length,
      totalArtifacts: 4,
      latestScore: latestRun.overall.overallScore,
      latestTier: latestRun.overall.readinessTier,
      scoreDelta:
        Math.round((latestRun.overall.overallScore - earlyRun.overall.overallScore) * 10) / 10,
      activePlanTotal: actionItems.length,
      activePlanCompleted: actionItems.filter((i) => i.status === 'COMPLETED').length,
      history: [
        {
          assessmentId: 'demo-assessment-early',
          roleId: 'backend-intern',
          roleSlug: 'backend-intern',
          roleName: 'Backend Developer Intern',
          evaluationDate: evalDate1,
          overallScore: earlyRun.overall.overallScore,
          readinessTier: earlyRun.overall.readinessTier,
          coreGateTriggered: earlyRun.overall.coreGateTriggered,
          scoringConfigVersion: 'v1',
          frameworkVersion: FRAMEWORK_VERSION_MVP1,
          createdAt: evalDate1,
        },
        {
          assessmentId: 'demo-assessment-latest',
          roleId: 'backend-intern',
          roleSlug: 'backend-intern',
          roleName: 'Backend Developer Intern',
          evaluationDate: evalDate2,
          overallScore: latestRun.overall.overallScore,
          readinessTier: latestRun.overall.readinessTier,
          coreGateTriggered: latestRun.overall.coreGateTriggered,
          scoringConfigVersion: 'v1',
          frameworkVersion: FRAMEWORK_VERSION_MVP1,
          createdAt: evalDate2,
        },
      ],
    },
  };
}

demoRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    if (!env.DATABASE_URL) {
      res.json(buildFallbackDemoPayload());
      return;
    }

    try {
      const demoUser = await prisma.user.findUnique({
        where: { email: env.DEMO_USER_EMAIL },
        include: {
          studentProfile: {
            include: { targetRole: true },
          },
        },
      });

      if (!demoUser || !demoUser.studentProfile || !demoUser.studentProfile.targetRole) {
        res.json(buildFallbackDemoPayload());
        return;
      }

      const profile = demoUser.studentProfile;
      const targetRole = profile.targetRole;
      if (!targetRole) {
        res.json(buildFallbackDemoPayload());
        return;
      }
      const [assessments, evidenceRows, artifactCount, plan] = await Promise.all([
        prisma.readinessAssessment.findMany({
          where: { studentProfileId: profile.id },
          include: {
            role: true,
            skillAssessments: {
              include: { skill: true, skillAssessmentEvidences: true },
            },
          },
          orderBy: [{ evaluationDate: 'asc' }, { createdAt: 'asc' }],
        }),
        prisma.evidence.findMany({
          where: { studentProfileId: profile.id, deletedAt: null },
          include: {
            evidenceSkills: { include: { skill: true } },
            certificateDetail: true,
            gitHubRepositoryLink: true,
            hackathonDetail: true,
            artifact: { include: { artifactKeys: true } },
          },
          orderBy: [{ activityDate: 'desc' }],
        }),
        prisma.artifact.count({ where: { studentProfileId: profile.id } }),
        prisma.actionPlan.findFirst({
          where: { studentProfileId: profile.id },
          include: {
            readinessAssessment: { include: { role: true } },
            actionItems: {
              include: {
                skill: true,
                taskCompletions: { orderBy: { createdAt: 'desc' }, take: 1 },
              },
              orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

      if (assessments.length === 0) {
        res.json(buildFallbackDemoPayload());
        return;
      }

      const latest = assessments[assessments.length - 1];
      const previous = assessments.length > 1 ? assessments[assessments.length - 2] : null;
      const importanceMap = new Map(
        latest.skillAssessments.map((s) => [s.skillId, s.importance as SkillImportance])
      );

      const actionPlanDto = plan
        ? mapActionPlanToDto(plan, importanceMap)
        : {
            id: 'empty',
            readinessAssessmentId: latest.id,
            roleName: latest.role.name,
            createdAt: latest.createdAt.toISOString(),
            updatedAt: latest.createdAt.toISOString(),
            totalItems: 0,
            completedItems: 0,
            dismissedItems: 0,
            items: [],
          };

      const payload: DemoPayloadDto = {
        profile: {
          fullName: profile.fullName ?? 'Maya Patel',
          institution: profile.institution ?? 'State University of Engineering',
          graduationYear: profile.graduationYear ?? 2027,
          bio: profile.bio ?? '',
          targetRole: {
            id: targetRole.id,
            name: targetRole.name,
            slug: targetRole.slug,
            description: targetRole.description,
            currentFrameworkVersion: targetRole.currentFrameworkVersion,
          },
        },
        scoringConfigVersion: latest.scoringConfigVersion,
        frameworkVersion: latest.frameworkVersion,
        latestAssessment: mapAssessmentToDto(latest),
        evidence: evidenceRows.map(mapEvidenceToDto),
        actionPlan: actionPlanDto,
        progress: {
          totalAssessments: assessments.length,
          totalEvidence: evidenceRows.length,
          totalArtifacts: artifactCount,
          latestScore: latest.overallScore,
          latestTier: latest.readinessTier as ReadinessTier,
          scoreDelta: previous
            ? Math.round((latest.overallScore - previous.overallScore) * 10) / 10
            : null,
          activePlanTotal: actionPlanDto.totalItems,
          activePlanCompleted: actionPlanDto.completedItems,
          history: assessments.map((a) => ({
            assessmentId: a.id,
            roleId: a.roleId,
            roleSlug: a.role.slug,
            roleName: a.role.name,
            evaluationDate: a.evaluationDate.toISOString(),
            overallScore: a.overallScore,
            readinessTier: a.readinessTier as ReadinessTier,
            coreGateTriggered: a.coreGateTriggered,
            scoringConfigVersion: a.scoringConfigVersion,
            frameworkVersion: a.frameworkVersion,
            createdAt: a.createdAt.toISOString(),
          })),
        },
      };

      res.json(payload);
    } catch {
      // Public demo stays available even if Postgres is temporarily unreachable
      res.json(buildFallbackDemoPayload());
    }
  })
);
