import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../lib/async-handler';
import { badRequest, notFound } from '../lib/errors';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';

export const profileRouter = Router();

const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(1).max(120).nullable().optional(),
    graduationYear: z.number().int().min(2020).max(2040).nullable().optional(),
    institution: z.string().trim().min(1).max(160).nullable().optional(),
    bio: z.string().trim().max(500).nullable().optional(),
    targetRoleId: z.string().trim().min(1).nullable().optional(),
  })
  .strict();

profileRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const profile = await prisma.studentProfile.findUnique({
      where: { id: req.auth!.studentProfileId },
      include: { user: { select: { email: true } }, targetRole: true },
    });
    if (!profile) throw notFound('Student profile');

    res.json({
      id: profile.id,
      userId: profile.userId,
      email: profile.user.email,
      fullName: profile.fullName,
      graduationYear: profile.graduationYear,
      institution: profile.institution,
      bio: profile.bio,
      targetRoleId: profile.targetRoleId,
      targetRole: profile.targetRole
        ? {
            id: profile.targetRole.id,
            name: profile.targetRole.name,
            slug: profile.targetRole.slug,
            description: profile.targetRole.description,
            currentFrameworkVersion: profile.targetRole.currentFrameworkVersion,
          }
        : null,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    });
  })
);

profileRouter.patch(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = updateProfileSchema.parse(req.body);

    if (body.targetRoleId) {
      const role = await prisma.role.findFirst({
        where: {
          OR: [{ id: body.targetRoleId }, { slug: body.targetRoleId }],
        },
      });
      if (!role) {
        throw badRequest('INVALID_ROLE', 'Selected target role does not exist.', {
          targetRoleId: ['Unknown role identifier.'],
        });
      }
      body.targetRoleId = role.id;
    }

    const updated = await prisma.studentProfile.update({
      where: { id: req.auth!.studentProfileId },
      data: body,
      include: { user: { select: { email: true } }, targetRole: true },
    });

    res.json({
      id: updated.id,
      userId: updated.userId,
      email: updated.user.email,
      fullName: updated.fullName,
      graduationYear: updated.graduationYear,
      institution: updated.institution,
      bio: updated.bio,
      targetRoleId: updated.targetRoleId,
      targetRole: updated.targetRole
        ? {
            id: updated.targetRole.id,
            name: updated.targetRole.name,
            slug: updated.targetRole.slug,
            description: updated.targetRole.description,
            currentFrameworkVersion: updated.targetRole.currentFrameworkVersion,
          }
        : null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  })
);
