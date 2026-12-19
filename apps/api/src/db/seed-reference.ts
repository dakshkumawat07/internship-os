import {
  CANONICAL_ROLES_MVP1,
  CANONICAL_SCORING_CONFIG_V1,
  CANONICAL_SKILLS,
  FRAMEWORK_VERSION_MVP1,
} from '@internship-os/config';
import { prisma } from './prisma';

/**
 * Idempotently seeds canonical reference data (ScoringConfig v1, Skills, Roles,
 * and mvp-1 RoleSkill weights) on API startup when running against a fresh database.
 * Respects PostgreSQL immutability trigger on scoring_configs (findUnique + create only).
 */
export async function ensureReferenceDataSeeded(): Promise<void> {
  // 1. Immutable ScoringConfig v1
  const existingConfig = await prisma.scoringConfig.findUnique({
    where: { version: CANONICAL_SCORING_CONFIG_V1.version },
  });

  if (!existingConfig) {
    await prisma.scoringConfig.create({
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
    console.log('[seed] Created immutable ScoringConfig v1');
  }

  // 2. Canonical skills
  const skillIdBySlug = new Map<string, string>();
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
    skillIdBySlug.set(sk.slug, row.id);
  }

  // 3. Canonical roles + locked mvp-1 RoleSkill weights (ADR-027)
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

    for (const rs of role.skills) {
      const skillId = skillIdBySlug.get(rs.slug);
      if (!skillId) continue;

      await prisma.roleSkill.upsert({
        where: {
          roleId_skillId_frameworkVersion: {
            roleId: roleRow.id,
            skillId,
            frameworkVersion: FRAMEWORK_VERSION_MVP1,
          },
        },
        create: {
          roleId: roleRow.id,
          skillId,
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

  console.log(
    `[seed] Reference data ready (${skillIdBySlug.size} skills, ${CANONICAL_ROLES_MVP1.length} roles, framework=${FRAMEWORK_VERSION_MVP1})`
  );
}
