import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../lib/async-handler';
import { getOwnedAssessmentOrThrow } from '../lib/ownership';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { assessmentRateLimiter } from '../middleware/rate-limit';
import { mapAssessmentToDto, runAndPersistReadinessAssessment } from './readiness.service';

export const assessmentsRouter = Router();
assessmentsRouter.use(requireAuth);

const createAssessmentSchema = z
  .object({
    roleId: z.string().trim().min(1).optional(),
    evaluationDate: z
      .string()
      .datetime({ offset: true })
      .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
      .optional(),
  })
  .strict();

assessmentsRouter.post(
  '/',
  assessmentRateLimiter,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = createAssessmentSchema.parse(req.body ?? {});
    const evaluationDate = body.evaluationDate
      ? body.evaluationDate.length === 10
        ? new Date(`${body.evaluationDate}T00:00:00.000Z`)
        : new Date(body.evaluationDate)
      : new Date();

    const assessment = await runAndPersistReadinessAssessment({
      studentProfileId: req.auth!.studentProfileId,
      roleIdOrSlug: body.roleId ?? null,
      evaluationDate,
    });

    res.status(201).json(assessment);
  })
);

assessmentsRouter.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const rows = await prisma.readinessAssessment.findMany({
      where: { studentProfileId: req.auth!.studentProfileId },
      include: {
        role: true,
        skillAssessments: {
          include: {
            skill: true,
            skillAssessmentEvidences: true,
          },
        },
      },
      orderBy: [{ evaluationDate: 'desc' }, { createdAt: 'desc' }],
    });

    res.json(rows.map((r) => mapAssessmentToDto(r)));
  })
);

assessmentsRouter.get(
  '/:assessmentId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const row = await getOwnedAssessmentOrThrow(
      String(req.params.assessmentId),
      req.auth!.studentProfileId
    );
    res.json(mapAssessmentToDto(row));
  })
);
