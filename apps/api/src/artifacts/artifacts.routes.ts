import { Router } from 'express';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../lib/async-handler';
import { getOwnedArtifactOrThrow } from '../lib/ownership';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';

export const artifactsRouter = Router();

artifactsRouter.use(requireAuth);

artifactsRouter.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const artifacts = await prisma.artifact.findMany({
      where: { studentProfileId: req.auth!.studentProfileId },
      include: {
        artifactKeys: true,
        evidence: {
          where: { deletedAt: null },
          select: {
            id: true,
            title: true,
            type: true,
            category: true,
            activityDate: true,
          },
          orderBy: { activityDate: 'desc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(
      artifacts.map((a) => ({
        id: a.id,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
        keys: a.artifactKeys.map((k) => ({
          id: k.id,
          artifactId: k.artifactId,
          keyType: k.keyType,
          normalizedValue: k.normalizedValue,
          createdAt: k.createdAt.toISOString(),
        })),
        evidence: a.evidence.map((e) => ({
          ...e,
          activityDate: e.activityDate.toISOString(),
        })),
      }))
    );
  })
);

artifactsRouter.get(
  '/:artifactId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const owned = await getOwnedArtifactOrThrow(
      String(req.params.artifactId),
      req.auth!.studentProfileId
    );

    const details = await prisma.artifact.findUniqueOrThrow({
      where: { id: owned.id },
      include: {
        artifactKeys: true,
        evidence: {
          where: { deletedAt: null },
          orderBy: { activityDate: 'desc' },
        },
        corroboratingEvidence: {
          where: { deletedAt: null },
          orderBy: { activityDate: 'desc' },
        },
      },
    });

    res.json({
      id: details.id,
      createdAt: details.createdAt.toISOString(),
      updatedAt: details.updatedAt.toISOString(),
      keys: details.artifactKeys.map((k) => ({
        id: k.id,
        artifactId: k.artifactId,
        keyType: k.keyType,
        normalizedValue: k.normalizedValue,
        createdAt: k.createdAt.toISOString(),
      })),
      evidence: details.evidence.map((e) => ({
        id: e.id,
        type: e.type,
        category: e.category,
        title: e.title,
        activityDate: e.activityDate.toISOString(),
        sourceUrl: e.sourceUrl,
        demoUrl: e.demoUrl,
      })),
      corroboratingEvidence: details.corroboratingEvidence.map((e) => ({
        id: e.id,
        type: e.type,
        category: e.category,
        title: e.title,
        activityDate: e.activityDate.toISOString(),
        sourceUrl: e.sourceUrl,
      })),
    });
  })
);

artifactsRouter.get(
  '/:artifactId/keys',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const artifact = await getOwnedArtifactOrThrow(
      String(req.params.artifactId),
      req.auth!.studentProfileId
    );

    res.json(
      artifact.artifactKeys.map((k) => ({
        id: k.id,
        artifactId: k.artifactId,
        keyType: k.keyType,
        normalizedValue: k.normalizedValue,
        createdAt: k.createdAt.toISOString(),
      }))
    );
  })
);
