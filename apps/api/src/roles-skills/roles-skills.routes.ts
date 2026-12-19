import { Router } from 'express';
import { CANONICAL_SCORING_CONFIG_V1 } from '@internship-os/config';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../lib/async-handler';
import { notFound } from '../lib/errors';

export const rolesSkillsRouter = Router();

rolesSkillsRouter.get(
  '/roles',
  asyncHandler(async (_req, res) => {
    const roles = await prisma.role.findMany({
      orderBy: { name: 'asc' },
      include: {
        roleSkills: {
          include: { skill: true },
          orderBy: [{ weight: 'desc' }, { skill: { name: 'asc' } }],
        },
      },
    });

    res.json(
      roles.map((role) => ({
        id: role.id,
        name: role.name,
        slug: role.slug,
        description: role.description,
        currentFrameworkVersion: role.currentFrameworkVersion,
        skills: role.roleSkills
          .filter((rs) => rs.frameworkVersion === role.currentFrameworkVersion)
          .map((rs) => ({
            skillId: rs.skillId,
            skillSlug: rs.skill.slug,
            skillName: rs.skill.name,
            importance: rs.importance,
            weight: rs.weight,
            frameworkVersion: rs.frameworkVersion,
          })),
      }))
    );
  })
);

rolesSkillsRouter.get(
  '/roles/:roleIdOrSlug',
  asyncHandler(async (req, res) => {
    const roleIdOrSlug = String(req.params.roleIdOrSlug);
    const role = await prisma.role.findFirst({
      where: {
        OR: [{ id: roleIdOrSlug }, { slug: roleIdOrSlug }],
      },
      include: {
        roleSkills: {
          include: { skill: true },
          orderBy: [{ weight: 'desc' }, { skill: { name: 'asc' } }],
        },
      },
    });

    if (!role) throw notFound('Role');

    res.json({
      id: role.id,
      name: role.name,
      slug: role.slug,
      description: role.description,
      currentFrameworkVersion: role.currentFrameworkVersion,
      skills: role.roleSkills
        .filter((rs) => rs.frameworkVersion === role.currentFrameworkVersion)
        .map((rs) => ({
          skillId: rs.skillId,
          skillSlug: rs.skill.slug,
          skillName: rs.skill.name,
          importance: rs.importance,
          weight: rs.weight,
          frameworkVersion: rs.frameworkVersion,
        })),
    });
  })
);

rolesSkillsRouter.get(
  '/skills',
  asyncHandler(async (_req, res) => {
    const skills = await prisma.skill.findMany({
      orderBy: { name: 'asc' },
    });

    res.json(
      skills.map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        description: s.description,
      }))
    );
  })
);

rolesSkillsRouter.get(
  '/scoring-config',
  asyncHandler(async (_req, res) => {
    const active = await prisma.scoringConfig.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!active) {
      res.json(CANONICAL_SCORING_CONFIG_V1);
      return;
    }

    res.json({
      version: active.version,
      description: active.description,
      practicalDepthWeight: active.practicalDepthWeight,
      qualityWeight: active.qualityWeight,
      recencyMin: active.recencyMin,
      recencyMax: active.recencyMax,
      recencyDecayMonths: active.recencyDecayMonths,
      practicalW1: active.practicalW1,
      practicalW2: active.practicalW2,
      practicalW3: active.practicalW3,
      practicalWTail: active.practicalWTail,
      practicalSupportThreshold: active.practicalSupportThreshold,
      certCapWithPractical: active.certCapWithPractical,
      certCapAlone: active.certCapAlone,
      tierNeedsWorkMin: active.tierNeedsWorkMin,
      tierCloseMin: active.tierCloseMin,
      tierReadyMin: active.tierReadyMin,
      coreGateMin: active.coreGateMin,
      activeQuestionSetVersion: CANONICAL_SCORING_CONFIG_V1.activeQuestionSetVersion,
    });
  })
);
