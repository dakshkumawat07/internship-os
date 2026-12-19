import { Prisma } from '@prisma/client';
import {
  calculateReadiness,
  RoleSkillInput,
  ScoringConfig as EngineScoringConfig,
} from '@internship-os/readiness-engine';
import {
  CANONICAL_SCORING_CONFIG_V1,
  TARGET_SCORES_BY_IMPORTANCE,
} from '@internship-os/config';
import {
  ConfidenceLevel,
  EvidenceCategory,
  EvidenceType,
  ReadinessAssessmentDto,
  ReadinessTier,
  RubricAnswersV1,
  SkillAssessmentDto,
  SkillImportance,
} from '@internship-os/shared-types';
import { prisma } from '../db/prisma';
import { badRequest, notFound } from '../lib/errors';
import { getOwnedAssessmentOrThrow } from '../lib/ownership';
import { deriveScoresFromRubricV1 } from '../lib/rubric';

function toEngineScoringConfig(row: {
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
  certW1Standalone: number;
  certW2Standalone: number;
  certWTailStandalone: number;
  certW1WithPractical: number;
  certWTailWithPractical: number;
  tierNeedsWorkMin: number;
  tierCloseMin: number;
  tierReadyMin: number;
  coreGateMin: number;
}): EngineScoringConfig {
  return {
    version: row.version,
    description: row.description ?? undefined,
    practicalDepthWeight: row.practicalDepthWeight,
    qualityWeight: row.qualityWeight,
    recencyMin: row.recencyMin,
    recencyMax: row.recencyMax,
    recencyDecayMonths: row.recencyDecayMonths,
    practicalW1: row.practicalW1,
    practicalW2: row.practicalW2,
    practicalW3: row.practicalW3,
    practicalWTail: row.practicalWTail,
    practicalSupportThreshold: row.practicalSupportThreshold,
    certCapWithPractical: row.certCapWithPractical,
    certCapAlone: row.certCapAlone,
    certW1Standalone: row.certW1Standalone,
    certW2Standalone: row.certW2Standalone,
    certWTailStandalone: row.certWTailStandalone,
    certW1WithPractical: row.certW1WithPractical,
    certWTailWithPractical: row.certWTailWithPractical,
    tierNeedsWorkMin: row.tierNeedsWorkMin,
    tierCloseMin: row.tierCloseMin,
    tierReadyMin: row.tierReadyMin,
    coreGateMin: row.coreGateMin,
    activeQuestionSetVersion: CANONICAL_SCORING_CONFIG_V1.activeQuestionSetVersion,
    compatibleQuestionSetVersions: [CANONICAL_SCORING_CONFIG_V1.activeQuestionSetVersion],
  };
}

function buildCanonicalKeySnapshot(
  artifactId: string | null,
  keys: Array<{ keyType: string; normalizedValue: string }>
): string | null {
  if (!artifactId) return null;
  const repoKey = keys.find((k) => k.keyType === 'REPOSITORY');
  if (repoKey && repoKey.normalizedValue.trim()) return repoKey.normalizedValue.trim();
  const demoKey = keys.find((k) => k.keyType === 'PROJECT_DEMO');
  if (demoKey && demoKey.normalizedValue.trim()) return demoKey.normalizedValue.trim();
  return `artifact:${artifactId}`;
}

export async function runAndPersistReadinessAssessment(params: {
  studentProfileId: string;
  roleIdOrSlug?: string | null;
  evaluationDate?: Date;
}): Promise<ReadinessAssessmentDto> {
  const profile = await prisma.studentProfile.findUnique({
    where: { id: params.studentProfileId },
  });
  if (!profile) throw notFound('Student profile');

  const roleIdentifier = params.roleIdOrSlug ?? profile.targetRoleId;
  if (!roleIdentifier) {
    throw badRequest('TARGET_ROLE_REQUIRED', 'Select a target internship role before running an assessment.');
  }

  const role = await prisma.role.findFirst({
    where: {
      OR: [{ id: roleIdentifier }, { slug: roleIdentifier }],
    },
    include: {
      roleSkills: {
        include: { skill: true },
      },
    },
  });
  if (!role) throw notFound('Role');

  const activeRoleSkills = role.roleSkills.filter(
    (rs) => rs.frameworkVersion === role.currentFrameworkVersion
  );
  if (activeRoleSkills.length === 0) {
    throw badRequest('FRAMEWORK_EMPTY', `No skills configured for role "${role.name}" (${role.currentFrameworkVersion}).`);
  }

  const scoringConfigRow = await prisma.scoringConfig.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  });
  if (!scoringConfigRow) {
    throw badRequest('CONFIG_MISSING', 'No active ScoringConfig is present in the database.');
  }

  const engineConfig = toEngineScoringConfig(scoringConfigRow);
  const evaluationDate = params.evaluationDate ?? new Date();

  const evidenceRows = await prisma.evidence.findMany({
    where: {
      studentProfileId: params.studentProfileId,
      deletedAt: null,
    },
    include: {
      evidenceSkills: { include: { skill: true } },
      artifact: { include: { artifactKeys: true } },
      certificateDetail: true,
      hackathonDetail: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  // Lookup map for snapshot denormalization
  const evidenceById = new Map(evidenceRows.map((e) => [e.id, e]));

  const roleSkillInputs: RoleSkillInput[] = activeRoleSkills.map((rs) => ({
    skillId: rs.skillId,
    skillName: rs.skill.name,
    importance: rs.importance as SkillImportance,
    weight: rs.weight,
    frameworkVersion: rs.frameworkVersion,
  }));

  const engineEvidence = evidenceRows.map((ev) => {
    const category = ev.category as EvidenceCategory;
    const hasVerificationUrl = Boolean(
      ev.sourceUrl || ev.demoUrl || ev.certificateDetail?.credentialUrl
    );

    return {
      id: ev.id,
      title: ev.title,
      type: ev.type,
      category,
      activityDate: ev.activityDate,
      artifactId: ev.artifactId ?? `learning:${ev.id}`,
      corroboratesArtifactId: ev.corroboratesArtifactId,
      skills: ev.evidenceSkills.map((es) => {
        // Incompatible questionSetVersion items are forwarded untouched so the engine
        // emits REQUIRES_REANSWERING cleanly without silently reinterpreting answers.
        if (es.questionSetVersion !== engineConfig.activeQuestionSetVersion) {
          return {
            skillId: es.skillId,
            questionSetVersion: es.questionSetVersion,
            answers: es.answers as Record<string, unknown>,
          };
        }

        const derived = deriveScoresFromRubricV1({
          category,
          answers: es.answers as unknown as RubricAnswersV1,
          hasVerificationUrl,
          questionSetVersion: es.questionSetVersion,
        });

        return {
          skillId: es.skillId,
          questionSetVersion: es.questionSetVersion,
          practicalDepth: derived.practicalDepth,
          quality: derived.quality,
          score: derived.score,
          answers: es.answers as Record<string, unknown>,
        };
      }),
    };
  });

  // Execute pure deterministic readiness engine
  const result = calculateReadiness(
    {
      targetRoleId: role.id,
      roleTitle: role.name,
      frameworkVersion: role.currentFrameworkVersion,
      roleSkills: roleSkillInputs,
      evidence: engineEvidence,
      evaluationDate,
      scoringConfig: engineConfig,
    },
    engineConfig
  );

  // Persist immutable snapshot hierarchy in one transaction
  const savedId = await prisma.$transaction(async (tx) => {
    const assessment = await tx.readinessAssessment.create({
      data: {
        studentProfileId: params.studentProfileId,
        roleId: role.id,
        evaluationDate: new Date(result.evaluationDate),
        scoringConfigId: scoringConfigRow.id,
        scoringConfigVersion: scoringConfigRow.version,
        frameworkVersion: role.currentFrameworkVersion,
        overallScore: result.overall.overallScore,
        readinessTier: result.overall.readinessTier,
        coreGateTriggered: result.overall.coreGateTriggered,
        coreGateSkillIds: result.overall.coreGateSkillIds as Prisma.InputJsonValue,
      },
    });

    for (const sk of result.skills) {
      const primaryId = sk.contributingEvidence.reduce<string | null>((bestId, cur) => {
        if (cur.category !== 'PRACTICAL') return bestId;
        if (!bestId) return cur.evidenceId;
        const best = sk.contributingEvidence.find((e) => e.evidenceId === bestId);
        return best && cur.evidenceScore > best.evidenceScore ? cur.evidenceId : bestId;
      }, null);

      await tx.skillAssessment.create({
        data: {
          readinessAssessmentId: assessment.id,
          skillId: sk.skillId,
          importance: sk.importance,
          weight: sk.weight,
          confidence: sk.confidence,
          skillScore: sk.skillScore,
          practicalArtifactCount: sk.practicalArtifactCount,
          certificateCount: sk.certificateCount,
          skillAssessmentEvidences: {
            create: sk.contributingEvidence.map((ce) => {
              const source = evidenceById.get(ce.evidenceId);
              const artifactIdSnapshot =
                source?.artifactId ??
                (ce.category === 'PRACTICAL' ? ce.artifactId : null);
              const canonicalKey =
                ce.category === 'PRACTICAL'
                  ? buildCanonicalKeySnapshot(
                      artifactIdSnapshot,
                      source?.artifact?.artifactKeys ?? []
                    )
                  : null;

              const esRow = source?.evidenceSkills.find((s) => s.skillId === sk.skillId);
              const answersObj = (esRow?.answers ?? {}) as Record<string, unknown>;
              const contributionDescription =
                source?.hackathonDetail?.contributionDescription ??
                (typeof answersObj.contributionSummary === 'string'
                  ? answersObj.contributionSummary
                  : null);

              return {
                evidenceIdSnapshot: ce.evidenceId,
                artifactIdSnapshot,
                artifactCanonicalKeySnapshot: canonicalKey,
                evidenceType: ce.type,
                evidenceCategory: ce.category,
                evidenceTitle: ce.title,
                activityDate: ce.activityDate,
                questionSetVersion: ce.questionSetVersion,
                practicalDepth: ce.practicalDepth,
                quality: ce.quality,
                recencyMultiplier: ce.recencyMultiplier,
                evidenceScore: Math.round(ce.evidenceScore * 100) / 100,
                isPrimaryPractical: ce.evidenceId === primaryId,
                contributionDescription,
              };
            }),
          },
        },
      });
    }

    return assessment.id;
  });

  const saved = await getOwnedAssessmentOrThrow(savedId, params.studentProfileId);
  const gapMap = new Map(result.skillGaps.map((g) => [g.skillId, g]));
  const explanationMap = new Map(result.skills.map((s) => [s.skillId, s.breakdown.explanation]));

  return mapAssessmentToDto(saved, {
    rawTierBeforeCoreGate: result.overall.rawTierBeforeCoreGate,
    gapMap,
    explanationMap,
    excludedEvidence: result.excludedEvidence,
  });
}

export function mapAssessmentToDto(
  row: Awaited<ReturnType<typeof getOwnedAssessmentOrThrow>>,
  extras?: {
    rawTierBeforeCoreGate?: ReadinessTier;
    gapMap?: Map<string, { targetScore: number; gap: number; priorityScore: number; isCoreGateTrigger: boolean; recommendation: string }>;
    explanationMap?: Map<string, string>;
    excludedEvidence?: Array<{
      evidenceId: string;
      title: string;
      skillId: string;
      reason: 'REQUIRES_REANSWERING' | 'INVALID_INPUT' | 'INCOMPATIBLE_VERSION';
      questionSetVersion: string;
      details?: string;
    }>;
  }
): ReadinessAssessmentDto {
  const coreGateIds = Array.isArray(row.coreGateSkillIds)
    ? (row.coreGateSkillIds as string[])
    : [];
  const skillNameById = new Map(row.skillAssessments.map((sa) => [sa.skillId, sa.skill.name]));

  const skills: SkillAssessmentDto[] = row.skillAssessments.map((sa) => {
    const importance = sa.importance as SkillImportance;
    const computedGap = extras?.gapMap?.get(sa.skillId);
    const targetScore = computedGap?.targetScore ?? TARGET_SCORES_BY_IMPORTANCE[importance];
    const gap = computedGap?.gap ?? Math.max(0, targetScore - sa.skillScore);
    const isCoreGateTrigger =
      computedGap?.isCoreGateTrigger ?? (importance === 'CORE' && sa.skillScore < 40);
    const priorityScore =
      computedGap?.priorityScore ?? gap * sa.weight + (isCoreGateTrigger ? 200 : 0);

    return {
      id: sa.id,
      skillId: sa.skillId,
      skillSlug: sa.skill.slug,
      skillName: sa.skill.name,
      importance,
      weight: sa.weight,
      confidence: sa.confidence as ConfidenceLevel,
      skillScore: sa.skillScore,
      practicalArtifactCount: sa.practicalArtifactCount,
      certificateCount: sa.certificateCount,
      targetScore,
      gap,
      priorityScore,
      isCoreGateTrigger,
      explanation: extras?.explanationMap?.get(sa.skillId),
      recommendation: computedGap?.recommendation,
      evidence: sa.skillAssessmentEvidences.map((ev) => ({
        id: ev.id,
        evidenceIdSnapshot: ev.evidenceIdSnapshot,
        artifactIdSnapshot: ev.artifactIdSnapshot,
        artifactCanonicalKeySnapshot: ev.artifactCanonicalKeySnapshot,
        evidenceType: ev.evidenceType as EvidenceType,
        evidenceCategory: ev.evidenceCategory as EvidenceCategory,
        evidenceTitle: ev.evidenceTitle,
        activityDate: ev.activityDate.toISOString(),
        questionSetVersion: ev.questionSetVersion,
        practicalDepth: ev.practicalDepth,
        quality: ev.quality,
        recencyMultiplier: ev.recencyMultiplier,
        evidenceScore: ev.evidenceScore,
        isPrimaryPractical: ev.isPrimaryPractical,
        contributionDescription: ev.contributionDescription,
      })),
    };
  });

  // Sort skills by priority score descending for clear gap visibility
  skills.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    return a.skillName.localeCompare(b.skillName);
  });

  return {
    id: row.id,
    roleId: row.roleId,
    roleSlug: row.role.slug,
    roleName: row.role.name,
    evaluationDate: row.evaluationDate.toISOString(),
    scoringConfigVersion: row.scoringConfigVersion,
    frameworkVersion: row.frameworkVersion,
    overallScore: row.overallScore,
    readinessTier: row.readinessTier as ReadinessTier,
    rawTierBeforeCoreGate: extras?.rawTierBeforeCoreGate,
    coreGateTriggered: row.coreGateTriggered,
    coreGateSkillIds: coreGateIds,
    coreGateSkillNames: coreGateIds.map((id) => skillNameById.get(id) ?? id),
    createdAt: row.createdAt.toISOString(),
    skills,
    excludedEvidence: extras?.excludedEvidence ?? [],
  };
}
