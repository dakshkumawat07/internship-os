import { Router } from 'express';
import { ReadinessTier } from '@internship-os/shared-types';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../lib/async-handler';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';

export const progressRouter = Router();
progressRouter.use(requireAuth);

progressRouter.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const studentProfileId = req.auth!.studentProfileId;

    const [assessments, evidenceCount, artifactCount, latestPlan] = await Promise.all([
      prisma.readinessAssessment.findMany({
        where: { studentProfileId },
        include: { role: true },
        orderBy: [{ evaluationDate: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.evidence.count({
        where: { studentProfileId, deletedAt: null },
      }),
      prisma.artifact.count({
        where: { studentProfileId },
      }),
      prisma.actionPlan.findFirst({
        where: { studentProfileId },
        include: {
          actionItems: {
            include: {
              taskCompletions: { orderBy: { createdAt: 'desc' }, take: 1 },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const latest = assessments.length > 0 ? assessments[assessments.length - 1] : null;
    const previous = assessments.length > 1 ? assessments[assessments.length - 2] : null;
    const scoreDelta =
      latest && previous
        ? Math.round((latest.overallScore - previous.overallScore) * 10) / 10
        : null;

    const activePlanTotal = latestPlan?.actionItems.length ?? 0;
    const activePlanCompleted =
      latestPlan?.actionItems.filter((item) => Boolean(item.taskCompletions[0]?.completedAt))
        .length ?? 0;

    res.json({
      totalAssessments: assessments.length,
      totalEvidence: evidenceCount,
      totalArtifacts: artifactCount,
      latestScore: latest ? latest.overallScore : null,
      latestTier: latest ? (latest.readinessTier as ReadinessTier) : null,
      scoreDelta,
      activePlanTotal,
      activePlanCompleted,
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
    });
  })
);
