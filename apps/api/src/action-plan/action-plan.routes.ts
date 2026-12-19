import { Router } from 'express';
import { z } from 'zod';
import { SkillImportance } from '@internship-os/shared-types';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../lib/async-handler';
import { notFound } from '../lib/errors';
import { getOwnedActionPlanOrThrow } from '../lib/ownership';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import {
  generateActionPlanFromAssessment,
  mapActionPlanToDto,
} from './action-plan.service';

export const actionPlanRouter = Router();
actionPlanRouter.use(requireAuth);

const generatePlanSchema = z
  .object({
    assessmentId: z.string().trim().min(1).optional(),
  })
  .strict();

const updateItemStatusSchema = z
  .object({
    status: z.enum(['OPEN', 'COMPLETED', 'DISMISSED']),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

async function getImportanceMapForPlan(readinessAssessmentId: string | null) {
  if (!readinessAssessmentId) return undefined;
  const sa = await prisma.skillAssessment.findMany({
    where: { readinessAssessmentId },
    select: { skillId: true, importance: true },
  });
  return new Map(sa.map((s) => [s.skillId, s.importance as SkillImportance]));
}

actionPlanRouter.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const plans = await prisma.actionPlan.findMany({
      where: { studentProfileId: req.auth!.studentProfileId },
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
    });

    const dtos = await Promise.all(
      plans.map(async (p) =>
        mapActionPlanToDto(p, await getImportanceMapForPlan(p.readinessAssessmentId))
      )
    );
    res.json(dtos);
  })
);

actionPlanRouter.get(
  '/current',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const plan = await prisma.actionPlan.findFirst({
      where: { studentProfileId: req.auth!.studentProfileId },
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
    });

    if (!plan) {
      res.json(null);
      return;
    }

    res.json(
      mapActionPlanToDto(plan, await getImportanceMapForPlan(plan.readinessAssessmentId))
    );
  })
);

actionPlanRouter.post(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = generatePlanSchema.parse(req.body ?? {});
    const plan = await generateActionPlanFromAssessment({
      studentProfileId: req.auth!.studentProfileId,
      assessmentId: body.assessmentId,
    });
    res.status(201).json(plan);
  })
);

actionPlanRouter.patch(
  '/:actionPlanId/items/:itemId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = updateItemStatusSchema.parse(req.body);
    const plan = await getOwnedActionPlanOrThrow(
      String(req.params.actionPlanId),
      req.auth!.studentProfileId
    );
    const item = plan.actionItems.find((i) => i.id === String(req.params.itemId));
    if (!item) throw notFound('Action item');

    const storedNotes =
      body.status === 'DISMISSED'
        ? `[DISMISSED]${body.notes ? ` ${body.notes}` : ''}`
        : body.notes ?? null;

    await prisma.taskCompletion.create({
      data: {
        actionItemId: item.id,
        completedAt: body.status === 'COMPLETED' ? new Date() : null,
        notes: storedNotes,
      },
    });

    const refreshed = await getOwnedActionPlanOrThrow(
      plan.id,
      req.auth!.studentProfileId
    );
    res.json(
      mapActionPlanToDto(
        refreshed,
        await getImportanceMapForPlan(refreshed.readinessAssessmentId)
      )
    );
  })
);
