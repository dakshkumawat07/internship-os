import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../lib/async-handler';
import {
  constantTimeEquals,
  hashPassword,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
  verifyRefreshToken,
} from '../lib/auth-crypto';
import { badRequest, conflict, unauthorized } from '../lib/errors';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rate-limit';

export const authRouter = Router();

const signupSchema = z
  .object({
    email: z.string().trim().email().max(255).transform((v) => v.toLowerCase()),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128, 'Password must be at most 128 characters.'),
    fullName: z.string().trim().min(1).max(120).optional(),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().email().max(255).transform((v) => v.toLowerCase()),
    password: z.string().min(1).max(128),
  })
  .strict();

const refreshSchema = z
  .object({
    refreshToken: z.string().min(10),
  })
  .strict();

const googleAuthSchema = z
  .object({
    credential: z.string().min(20, 'Missing Google ID token credential.').max(4096),
  })
  .strict();

interface GoogleTokenInfo {
  aud?: string;
  iss?: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
  exp?: string;
}

authRouter.get('/google/config', (_req, res) => {
  const clientId = env.GOOGLE_CLIENT_ID?.trim() || null;
  res.json({
    enabled: Boolean(clientId),
    clientId,
  });
});

authRouter.post(
  '/google',
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const clientId = env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId) {
      throw badRequest(
        'GOOGLE_AUTH_NOT_CONFIGURED',
        'Google sign-in is not configured on this server yet.'
      );
    }

    const body = googleAuthSchema.parse(req.body);

    let info: GoogleTokenInfo;
    try {
      const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(body.credential)}`;
      const response = await fetch(verifyUrl);
      if (!response.ok) {
        throw unauthorized('Invalid Google sign-in token.');
      }
      info = (await response.json()) as GoogleTokenInfo;
    } catch (err) {
      if (err instanceof Error && err.name === 'AppError') throw err;
      throw unauthorized('Could not verify Google sign-in token.');
    }

    const validIssuer =
      info.iss === 'https://accounts.google.com' || info.iss === 'accounts.google.com';
    const emailVerified = info.email_verified === true || info.email_verified === 'true';
    const expiresAt = info.exp ? Number(info.exp) * 1000 : 0;

    if (
      !validIssuer ||
      info.aud !== clientId ||
      !info.email ||
      !emailVerified ||
      expiresAt < Date.now()
    ) {
      throw unauthorized('Google sign-in token failed security verification.');
    }

    const normalizedEmail = info.email.trim().toLowerCase();

    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        studentProfile: {
          include: { targetRole: true },
        },
      },
    });

    if (!user) {
      // Unusable random password hash for OAuth-provisioned accounts
      const randomPasswordHash = await hashPassword(crypto.randomBytes(32).toString('base64url'));
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          passwordHash: randomPasswordHash,
          studentProfile: {
            create: {
              fullName: info.name?.trim().slice(0, 120) || null,
            },
          },
        },
        include: {
          studentProfile: {
            include: { targetRole: true },
          },
        },
      });
    }

    const profile = user.studentProfile!;
    const accessToken = signAccessToken({
      sub: user.id,
      studentProfileId: profile.id,
      email: user.email,
    });
    const { token: refreshToken } = signRefreshToken({
      sub: user.id,
      studentProfileId: profile.id,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: hashToken(refreshToken) },
    });

    res.json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt.toISOString(),
      },
      profile: {
        id: profile.id,
        userId: user.id,
        email: user.email,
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
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      },
    });
  })
);

authRouter.post(
  '/signup',
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const body = signupSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      throw conflict('EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const passwordHash = await hashPassword(body.password);

    const created = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash,
        studentProfile: {
          create: {
            fullName: body.fullName ?? null,
          },
        },
      },
      include: { studentProfile: true },
    });

    const profile = created.studentProfile!;
    const accessToken = signAccessToken({
      sub: created.id,
      studentProfileId: profile.id,
      email: created.email,
    });
    const { token: refreshToken } = signRefreshToken({
      sub: created.id,
      studentProfileId: profile.id,
    });

    await prisma.user.update({
      where: { id: created.id },
      data: { refreshTokenHash: hashToken(refreshToken) },
    });

    res.status(201).json({
      user: {
        id: created.id,
        email: created.email,
        createdAt: created.createdAt.toISOString(),
      },
      profile: {
        id: profile.id,
        userId: created.id,
        email: created.email,
        fullName: profile.fullName,
        graduationYear: profile.graduationYear,
        institution: profile.institution,
        bio: profile.bio,
        targetRoleId: profile.targetRoleId,
        targetRole: null,
        createdAt: profile.createdAt.toISOString(),
        updatedAt: profile.updatedAt.toISOString(),
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      },
    });
  })
);

authRouter.post(
  '/login',
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: body.email },
      include: {
        studentProfile: {
          include: { targetRole: true },
        },
      },
    });

    if (!user || !user.studentProfile) {
      throw unauthorized('Invalid email or password.');
    }

    const valid = await verifyPassword(user.passwordHash, body.password);
    if (!valid) {
      throw unauthorized('Invalid email or password.');
    }

    const profile = user.studentProfile;
    const accessToken = signAccessToken({
      sub: user.id,
      studentProfileId: profile.id,
      email: user.email,
    });
    const { token: refreshToken } = signRefreshToken({
      sub: user.id,
      studentProfileId: profile.id,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: hashToken(refreshToken) },
    });

    res.json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt.toISOString(),
      },
      profile: {
        id: profile.id,
        userId: user.id,
        email: user.email,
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
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      },
    });
  })
);

authRouter.post(
  '/refresh',
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const body = refreshSchema.parse(req.body);

    let payload;
    try {
      payload = verifyRefreshToken(body.refreshToken);
    } catch {
      throw unauthorized('Invalid or expired refresh token.');
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { studentProfile: true },
    });

    if (!user || !user.studentProfile || !user.refreshTokenHash) {
      throw unauthorized('Refresh session is no longer valid.');
    }

    const presentedHash = hashToken(body.refreshToken);
    if (!constantTimeEquals(user.refreshTokenHash, presentedHash)) {
      // Token reuse detected — revoke active session
      await prisma.user.update({
        where: { id: user.id },
        data: { refreshTokenHash: null },
      });
      throw unauthorized('Refresh token has been revoked.');
    }

    const accessToken = signAccessToken({
      sub: user.id,
      studentProfileId: user.studentProfile.id,
      email: user.email,
    });
    const { token: newRefreshToken } = signRefreshToken({
      sub: user.id,
      studentProfileId: user.studentProfile.id,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: hashToken(newRefreshToken) },
    });

    res.json({
      tokens: {
        accessToken,
        refreshToken: newRefreshToken,
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      },
    });
  })
);

authRouter.post(
  '/logout',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    await prisma.user.update({
      where: { id: req.auth!.userId },
      data: { refreshTokenHash: null },
    });
    res.json({ success: true });
  })
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.userId },
      include: {
        studentProfile: {
          include: { targetRole: true },
        },
      },
    });

    if (!user || !user.studentProfile) {
      throw unauthorized('Account not found.');
    }

    const profile = user.studentProfile;
    res.json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt.toISOString(),
      },
      profile: {
        id: profile.id,
        userId: user.id,
        email: user.email,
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
      },
    });
  })
);
