import { PrismaClient } from '@prisma/client';
import { hash, Algorithm } from '@node-rs/argon2';
import {
  CANONICAL_ROLES_MVP1,
  CANONICAL_SCORING_CONFIG_V1,
  CANONICAL_SKILLS,
  FRAMEWORK_VERSION_MVP1,
} from '@internship-os/config';
import {
  calculateReadiness,
  ScoringConfig as EngineScoringConfig,
} from '@internship-os/readiness-engine';
import {
  LearningRubricAnswersV1,
  PracticalRubricAnswersV1,
  QUESTION_SET_VERSION_V1,
} from '@internship-os/shared-types';
import { deriveScoresFromRubricV1 } from '../apps/api/src/lib/rubric';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding InternshipOS reference data...');

  // 1. Seed immutable ScoringConfig v1 (use findUnique + create to respect BEFORE UPDATE trigger)
  let scoringConfig = await prisma.scoringConfig.findUnique({
    where: { version: CANONICAL_SCORING_CONFIG_V1.version },
  });

  if (!scoringConfig) {
    scoringConfig = await prisma.scoringConfig.create({
      data: {
        version: CANONICAL_SCORING_CONFIG_V1.version,
        description: CANONICAL_SCORING_CONFIG_V1.description,
        practicalDepthWeight: CANONICAL_SCORING_CONFIG_V1.practicalDepthWeight,
        qualityWeight: CANONICAL_SCORING_CONFIG_V1.qualityWeight,
        recencyMin: CANONICAL_SCORING_CONFIG_V1.recencyMin,
        recencyMax: CANONICAL_SCORING_CONFIG_V1.recencyMax,
        recencyDecayMonths: CANONICAL_SCORING_CONFIG_V1.recencyDecayMonths,
        practicalW1: CANONICAL_SCORING_CONFIG_V1.practicalW1,
        practicalW2: CANONICAL_SCORING_CONFIG_V1.practicalW2,
        practicalW3: CANONICAL_SCORING_CONFIG_V1.practicalW3,
        practicalWTail: CANONICAL_SCORING_CONFIG_V1.practicalWTail,
        practicalSupportThreshold: CANONICAL_SCORING_CONFIG_V1.practicalSupportThreshold,
        certCapWithPractical: CANONICAL_SCORING_CONFIG_V1.certCapWithPractical,
        certCapAlone: CANONICAL_SCORING_CONFIG_V1.certCapAlone,
        certW1Standalone: CANONICAL_SCORING_CONFIG_V1.certW1Standalone,
        certW2Standalone: CANONICAL_SCORING_CONFIG_V1.certW2Standalone,
        certWTailStandalone: CANONICAL_SCORING_CONFIG_V1.certWTailStandalone,
        certW1WithPractical: CANONICAL_SCORING_CONFIG_V1.certW1WithPractical,
        certWTailWithPractical: CANONICAL_SCORING_CONFIG_V1.certWTailWithPractical,
        tierNeedsWorkMin: CANONICAL_SCORING_CONFIG_V1.tierNeedsWorkMin,
        tierCloseMin: CANONICAL_SCORING_CONFIG_V1.tierCloseMin,
        tierReadyMin: CANONICAL_SCORING_CONFIG_V1.tierReadyMin,
        coreGateMin: CANONICAL_SCORING_CONFIG_V1.coreGateMin,
        isActive: true,
      },
    });
    console.log('  Created ScoringConfig v1');
  } else {
    console.log('  ScoringConfig v1 already exists (immutable, skipped)');
  }

  // 2. Seed canonical skills
  const skillBySlug = new Map<string, { id: string; name: string }>();
  for (const sk of CANONICAL_SKILLS) {
    const row = await prisma.skill.upsert({
      where: { slug: sk.slug },
      create: {
        slug: sk.slug,
        name: sk.name,
        description: sk.description,
      },
      update: {
        name: sk.name,
        description: sk.description,
      },
    });
    skillBySlug.set(sk.slug, { id: row.id, name: row.name });
  }
  console.log(`  Seeded ${skillBySlug.size} skills`);

  // 3. Seed roles + locked mvp-1 RoleSkill matrix (ADR-027)
  const roleBySlug = new Map<string, string>();
  for (const role of CANONICAL_ROLES_MVP1) {
    const roleRow = await prisma.role.upsert({
      where: { slug: role.slug },
      create: {
        slug: role.slug,
        name: role.name,
        description: role.description,
        currentFrameworkVersion: FRAMEWORK_VERSION_MVP1,
      },
      update: {
        name: role.name,
        description: role.description,
        currentFrameworkVersion: FRAMEWORK_VERSION_MVP1,
      },
    });
    roleBySlug.set(role.slug, roleRow.id);

    for (const rs of role.skills) {
      const skill = skillBySlug.get(rs.slug);
      if (!skill) throw new Error(`Missing seeded skill slug: ${rs.slug}`);

      await prisma.roleSkill.upsert({
        where: {
          roleId_skillId_frameworkVersion: {
            roleId: roleRow.id,
            skillId: skill.id,
            frameworkVersion: FRAMEWORK_VERSION_MVP1,
          },
        },
        create: {
          roleId: roleRow.id,
          skillId: skill.id,
          importance: rs.importance,
          weight: rs.weight,
          frameworkVersion: FRAMEWORK_VERSION_MVP1,
        },
        update: {
          importance: rs.importance,
          weight: rs.weight,
        },
      });
    }
  }
  console.log(`  Seeded ${roleBySlug.size} roles with ${FRAMEWORK_VERSION_MVP1} skills`);

  // 4. Seed realistic public recruiter demo account (idempotent)
  const demoEmail = process.env.DEMO_USER_EMAIL ?? 'demo@internship-os.local';
  const existingDemo = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (existingDemo) {
    console.log(`  Demo user (${demoEmail}) already exists, skipped`);
    return;
  }

  const backendRoleId = roleBySlug.get('backend-intern')!;
  const demoPassword = process.env.DEMO_USER_PASSWORD ?? 'DemoPassword123!';
  const passwordHash = await hash(demoPassword, {
    algorithm: Algorithm.Argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  const demoUser = await prisma.user.create({
    data: {
      email: demoEmail,
      passwordHash,
      studentProfile: {
        create: {
          fullName: 'Maya Patel',
          institution: 'State University of Engineering',
          graduationYear: 2027,
          bio: 'Third-year computer science student preparing for backend engineering internships with a focus on PostgreSQL, REST APIs, and reliable systems.',
          targetRoleId: backendRoleId,
        },
      },
    },
    include: { studentProfile: true },
  });
  const profileId = demoUser.studentProfile!.id;

  // Artifacts with canonical ArtifactKeys
  const ledgerArt = await prisma.artifact.create({
    data: {
      studentProfileId: profileId,
      artifactKeys: {
        create: [
          {
            studentProfileId: profileId,
            keyType: 'REPOSITORY',
            normalizedValue: 'github.com/mayapatel-dev/ledgerflow-api',
          },
          {
            studentProfileId: profileId,
            keyType: 'PROJECT_DEMO',
            normalizedValue: 'ledgerflow-demo.example.com',
          },
        ],
      },
    },
  });

  const hackArt = await prisma.artifact.create({
    data: {
      studentProfileId: profileId,
      artifactKeys: {
        create: [
          {
            studentProfileId: profileId,
            keyType: 'REPOSITORY',
            normalizedValue: 'github.com/mayapatel-dev/campuspulse',
          },
        ],
      },
    },
  });

  const cliArt = await prisma.artifact.create({
    data: {
      studentProfileId: profileId,
      artifactKeys: {
        create: [
          {
            studentProfileId: profileId,
            keyType: 'REPOSITORY',
            normalizedValue: 'github.com/mayapatel-dev/task-scheduler-cli',
          },
        ],
      },
    },
  });

  const certArt = await prisma.artifact.create({
    data: { studentProfileId: profileId },
  });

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

  const hackAnswers: PracticalRubricAnswersV1 = {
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

  const evLedger = await prisma.evidence.create({
    data: {
      studentProfileId: profileId,
      type: 'PROJECT',
      category: 'PRACTICAL',
      title: 'LedgerFlow Personal Finance REST API',
      description: 'Double-entry ledger service built with TypeScript, PostgreSQL, Prisma, and automated integration tests.',
      artifactId: ledgerArt.id,
      activityDate: new Date('2026-10-18T00:00:00.000Z'),
      sourceUrl: 'https://github.com/mayapatel-dev/ledgerflow-api',
      demoUrl: 'https://ledgerflow-demo.example.com',
      verificationStatus: 'VERIFIED',
      gitHubRepositoryLink: {
        create: {
          repoOwner: 'mayapatel-dev',
          repoName: 'ledgerflow-api',
          description: 'LedgerFlow REST API',
          repoUrl: 'https://github.com/mayapatel-dev/ledgerflow-api',
        },
      },
      evidenceSkills: {
        create: ['db-sql', 'web-rest', 'prog-fund', 'git', 'testing-qa'].map((slug) => ({
          skillId: skillBySlug.get(slug)!.id,
          questionSetVersion: QUESTION_SET_VERSION_V1,
          answers: ledgerAnswers as any,
        })),
      },
    },
  });

  const evRepo = await prisma.evidence.create({
    data: {
      studentProfileId: profileId,
      type: 'GITHUB_REPOSITORY',
      category: 'PRACTICAL',
      title: 'LedgerFlow GitHub Repository',
      description: 'Consolidated into the same Artifact via canonical repository key — adds verification confidence without double-counting.',
      artifactId: ledgerArt.id,
      declaredArtifactId: ledgerArt.id,
      activityDate: new Date('2026-10-14T00:00:00.000Z'),
      sourceUrl: 'https://github.com/mayapatel-dev/ledgerflow-api',
      verificationStatus: 'VERIFIED',
      gitHubRepositoryLink: {
        create: {
          repoOwner: 'mayapatel-dev',
          repoName: 'ledgerflow-api',
          repoUrl: 'https://github.com/mayapatel-dev/ledgerflow-api',
        },
      },
      evidenceSkills: {
        create: ['db-sql', 'web-rest', 'git'].map((slug) => ({
          skillId: skillBySlug.get(slug)!.id,
          questionSetVersion: QUESTION_SET_VERSION_V1,
          answers: repoMirrorAnswers as any,
        })),
      },
    },
  });

  const evHack = await prisma.evidence.create({
    data: {
      studentProfileId: profileId,
      type: 'HACKATHON',
      category: 'PRACTICAL',
      title: 'CampusPulse Queue Monitor',
      description: 'Live campus dining and lab wait-time backend built during a 36-hour engineering hackathon.',
      artifactId: hackArt.id,
      activityDate: new Date('2026-08-22T00:00:00.000Z'),
      sourceUrl: 'https://github.com/mayapatel-dev/campuspulse',
      verificationStatus: 'PENDING',
      hackathonDetail: {
        create: {
          eventName: 'Fall Systems Hack 2026',
          organizer: 'State CS Society',
          eventDate: new Date('2026-08-22T00:00:00.000Z'),
          teamSize: 3,
          placement: 'Finalist',
          contributionDescription: 'Owned PostgreSQL queue schema and WebSocket broadcast worker in a team of 3.',
        },
      },
      evidenceSkills: {
        create: ['db-sql', 'web-rest', 'sys-design', 'git'].map((slug) => ({
          skillId: skillBySlug.get(slug)!.id,
          questionSetVersion: QUESTION_SET_VERSION_V1,
          answers: hackAnswers as any,
        })),
      },
    },
  });

  const evCli = await prisma.evidence.create({
    data: {
      studentProfileId: profileId,
      type: 'PROJECT',
      category: 'PRACTICAL',
      title: 'Algorithmic Task Scheduler CLI',
      description: 'Priority-queue scheduler supporting DAG dependencies, cycle detection, and deterministic replay tests.',
      artifactId: cliArt.id,
      activityDate: new Date('2026-04-05T00:00:00.000Z'),
      sourceUrl: 'https://github.com/mayapatel-dev/task-scheduler-cli',
      verificationStatus: 'PENDING',
      evidenceSkills: {
        create: ['dsa', 'prog-fund', 'testing-qa'].map((slug) => ({
          skillId: skillBySlug.get(slug)!.id,
          questionSetVersion: QUESTION_SET_VERSION_V1,
          answers: cliAnswers as any,
        })),
      },
    },
  });

  const evCert = await prisma.evidence.create({
    data: {
      studentProfileId: profileId,
      type: 'CERTIFICATE',
      category: 'LEARNING',
      title: 'PostgreSQL Internals & Query Tuning',
      description: 'Verified coursework covering indexing, execution plans, transactions, and locking semantics.',
      artifactId: certArt.id,
      corroboratesArtifactId: ledgerArt.id,
      activityDate: new Date('2026-07-10T00:00:00.000Z'),
      sourceUrl: 'https://credentials.example.com/pg-internals-2026',
      verificationStatus: 'VERIFIED',
      certificateDetail: {
        create: {
          issuingOrganization: 'Database Engineering Institute',
          courseName: 'PostgreSQL Internals & Query Tuning',
          completionDate: new Date('2026-07-10T00:00:00.000Z'),
          credentialUrl: 'https://credentials.example.com/pg-internals-2026',
        },
      },
      evidenceSkills: {
        create: [
          {
            skillId: skillBySlug.get('db-sql')!.id,
            questionSetVersion: QUESTION_SET_VERSION_V1,
            answers: certAnswers as any,
          },
        ],
      },
    },
  });

  // Compute and persist two real immutable historical assessments using the pure engine
  const engineConfig: EngineScoringConfig = {
    version: scoringConfig.version,
    description: scoringConfig.description ?? undefined,
    practicalDepthWeight: scoringConfig.practicalDepthWeight,
    qualityWeight: scoringConfig.qualityWeight,
    recencyMin: scoringConfig.recencyMin,
    recencyMax: scoringConfig.recencyMax,
    recencyDecayMonths: scoringConfig.recencyDecayMonths,
    practicalW1: scoringConfig.practicalW1,
    practicalW2: scoringConfig.practicalW2,
    practicalW3: scoringConfig.practicalW3,
    practicalWTail: scoringConfig.practicalWTail,
    practicalSupportThreshold: scoringConfig.practicalSupportThreshold,
    certCapWithPractical: scoringConfig.certCapWithPractical,
    certCapAlone: scoringConfig.certCapAlone,
    certW1Standalone: scoringConfig.certW1Standalone,
    certW2Standalone: scoringConfig.certW2Standalone,
    certWTailStandalone: scoringConfig.certWTailStandalone,
    certW1WithPractical: scoringConfig.certW1WithPractical,
    certWTailWithPractical: scoringConfig.certWTailWithPractical,
    tierNeedsWorkMin: scoringConfig.tierNeedsWorkMin,
    tierCloseMin: scoringConfig.tierCloseMin,
    tierReadyMin: scoringConfig.tierReadyMin,
    coreGateMin: scoringConfig.coreGateMin,
    activeQuestionSetVersion: QUESTION_SET_VERSION_V1,
    compatibleQuestionSetVersions: [QUESTION_SET_VERSION_V1],
  };

  const backendRoleDef = CANONICAL_ROLES_MVP1.find((r) => r.slug === 'backend-intern')!;
  const roleSkillsInput = backendRoleDef.skills.map((s) => ({
    skillId: skillBySlug.get(s.slug)!.id,
    skillName: s.name,
    importance: s.importance,
    weight: s.weight,
    frameworkVersion: FRAMEWORK_VERSION_MVP1,
  }));

  const derive = (category: 'PRACTICAL' | 'LEARNING', answers: any) =>
    deriveScoresFromRubricV1({
      category,
      answers,
      hasVerificationUrl: true,
      questionSetVersion: QUESTION_SET_VERSION_V1,
    });

  const allEngineEvidence = [
    {
      id: evLedger.id,
      title: evLedger.title,
      type: evLedger.type,
      category: 'PRACTICAL' as const,
      activityDate: evLedger.activityDate,
      artifactId: ledgerArt.id,
      skills: ['db-sql', 'web-rest', 'prog-fund', 'git', 'testing-qa'].map((slug) => ({
        skillId: skillBySlug.get(slug)!.id,
        questionSetVersion: QUESTION_SET_VERSION_V1,
        ...derive('PRACTICAL', ledgerAnswers),
      })),
    },
    {
      id: evRepo.id,
      title: evRepo.title,
      type: evRepo.type,
      category: 'PRACTICAL' as const,
      activityDate: evRepo.activityDate,
      artifactId: ledgerArt.id,
      skills: ['db-sql', 'web-rest', 'git'].map((slug) => ({
        skillId: skillBySlug.get(slug)!.id,
        questionSetVersion: QUESTION_SET_VERSION_V1,
        ...derive('PRACTICAL', repoMirrorAnswers),
      })),
    },
    {
      id: evHack.id,
      title: evHack.title,
      type: evHack.type,
      category: 'PRACTICAL' as const,
      activityDate: evHack.activityDate,
      artifactId: hackArt.id,
      skills: ['db-sql', 'web-rest', 'sys-design', 'git'].map((slug) => ({
        skillId: skillBySlug.get(slug)!.id,
        questionSetVersion: QUESTION_SET_VERSION_V1,
        ...derive('PRACTICAL', hackAnswers),
      })),
    },
    {
      id: evCli.id,
      title: evCli.title,
      type: evCli.type,
      category: 'PRACTICAL' as const,
      activityDate: evCli.activityDate,
      artifactId: cliArt.id,
      skills: ['dsa', 'prog-fund', 'testing-qa'].map((slug) => ({
        skillId: skillBySlug.get(slug)!.id,
        questionSetVersion: QUESTION_SET_VERSION_V1,
        ...derive('PRACTICAL', cliAnswers),
      })),
    },
    {
      id: evCert.id,
      title: evCert.title,
      type: evCert.type,
      category: 'LEARNING' as const,
      activityDate: evCert.activityDate,
      artifactId: certArt.id,
      corroboratesArtifactId: ledgerArt.id,
      skills: [
        {
          skillId: skillBySlug.get('db-sql')!.id,
          questionSetVersion: QUESTION_SET_VERSION_V1,
          ...derive('LEARNING', certAnswers),
        },
      ],
    },
  ];

  const keyByArtifactId = new Map([
    [ledgerArt.id, 'github.com/mayapatel-dev/ledgerflow-api'],
    [hackArt.id, 'github.com/mayapatel-dev/campuspulse'],
    [cliArt.id, 'github.com/mayapatel-dev/task-scheduler-cli'],
  ]);

  const runs = [
    { evalDate: '2026-09-10T00:00:00.000Z', evidence: allEngineEvidence.slice(2) },
    { evalDate: '2026-12-01T00:00:00.000Z', evidence: allEngineEvidence },
  ];

  let latestAssessmentId = '';
  let latestGaps: ReturnType<typeof calculateReadiness>['skillGaps'] = [];

  for (const run of runs) {
    const out = calculateReadiness(
      {
        targetRoleId: backendRoleId,
        roleTitle: backendRoleDef.name,
        frameworkVersion: FRAMEWORK_VERSION_MVP1,
        roleSkills: roleSkillsInput,
        evidence: run.evidence,
        evaluationDate: run.evalDate,
        scoringConfig: engineConfig,
      },
      engineConfig
    );

    const saved = await prisma.readinessAssessment.create({
      data: {
        studentProfileId: profileId,
        roleId: backendRoleId,
        evaluationDate: new Date(out.evaluationDate),
        scoringConfigId: scoringConfig.id,
        scoringConfigVersion: scoringConfig.version,
        frameworkVersion: FRAMEWORK_VERSION_MVP1,
        overallScore: out.overall.overallScore,
        readinessTier: out.overall.readinessTier,
        coreGateTriggered: out.overall.coreGateTriggered,
        coreGateSkillIds: out.overall.coreGateSkillIds as any,
      },
    });
    latestAssessmentId = saved.id;
    latestGaps = out.skillGaps;

    for (const sk of out.skills) {
      await prisma.skillAssessment.create({
        data: {
          readinessAssessmentId: saved.id,
          skillId: sk.skillId,
          importance: sk.importance,
          weight: sk.weight,
          confidence: sk.confidence,
          skillScore: sk.skillScore,
          practicalArtifactCount: sk.practicalArtifactCount,
          certificateCount: sk.certificateCount,
          skillAssessmentEvidences: {
            create: sk.contributingEvidence.map((ce, idx) => ({
              evidenceIdSnapshot: ce.evidenceId,
              artifactIdSnapshot: ce.category === 'PRACTICAL' ? ce.artifactId : null,
              artifactCanonicalKeySnapshot:
                ce.category === 'PRACTICAL'
                  ? keyByArtifactId.get(ce.artifactId) ?? `artifact:${ce.artifactId}`
                  : null,
              evidenceType: ce.type,
              evidenceCategory: ce.category,
              evidenceTitle: ce.title,
              activityDate: ce.activityDate,
              questionSetVersion: ce.questionSetVersion,
              practicalDepth: ce.practicalDepth,
              quality: ce.quality,
              recencyMultiplier: ce.recencyMultiplier,
              evidenceScore: Math.round(ce.evidenceScore * 100) / 100,
              isPrimaryPractical: idx === 0 && ce.category === 'PRACTICAL',
            })),
          },
        },
      });
    }
  }

  // Create demo action plan
  const gapItems = latestGaps.filter((g) => g.gap > 0).slice(0, 5);
  const plan = await prisma.actionPlan.create({
    data: {
      studentProfileId: profileId,
      readinessAssessmentId: latestAssessmentId,
      actionItems: {
        create: gapItems.map((g, idx) => ({
          skillId: g.skillId,
          title:
            idx === 0
              ? `Add a second qualifying artifact for ${g.skillName}`
              : `Raise verification quality for ${g.skillName}`,
          description: g.recommendation,
          priority: Math.round(g.priorityScore),
        })),
      },
    },
    include: { actionItems: { orderBy: { priority: 'desc' } } },
  });

  if (plan.actionItems[3]) {
    await prisma.taskCompletion.create({
      data: {
        actionItemId: plan.actionItems[3].id,
        completedAt: new Date('2026-11-20T00:00:00.000Z'),
        notes: 'Added unit tests for topological sort edge cases.',
      },
    });
  }

  console.log(`  Seeded demo account (${demoEmail}) with 5 evidence items, 2 assessments, and action plan`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
