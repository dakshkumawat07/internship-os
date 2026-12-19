import { Router } from 'express';
import { Prisma } from '@prisma/client';
import {
  EVIDENCE_TYPE_CATEGORY,
  EvidenceCategory,
  EvidenceType,
  QUESTION_SET_VERSION_V1,
} from '@internship-os/shared-types';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../lib/async-handler';
import { badRequest, notFound } from '../lib/errors';
import { getOwnedArtifactOrThrow, getOwnedEvidenceOrThrow } from '../lib/ownership';
import { parseRubricAnswersV1 } from '../lib/rubric';
import {
  isLikelyRepositoryUrl,
  normalizeDemoUrl,
  normalizeRepositoryUrl,
  parseSafeHttpUrl,
} from '../lib/url-normalizer';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { mapEvidenceToDto } from './evidence.mapper';

export const evidenceRouter = Router();
evidenceRouter.use(requireAuth);

const skillAttachmentSchema = z
  .object({
    skillId: z.string().trim().min(1),
    answers: z.record(z.unknown()),
  })
  .strict();

const certificateDetailSchema = z
  .object({
    issuingOrganization: z.string().trim().max(160).nullable().optional(),
    courseName: z.string().trim().max(200).nullable().optional(),
    completionDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).nullable().optional(),
    credentialUrl: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

const hackathonDetailSchema = z
  .object({
    eventName: z.string().trim().max(160).nullable().optional(),
    organizer: z.string().trim().max(160).nullable().optional(),
    eventDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).nullable().optional(),
    teamSize: z.number().int().min(1).max(50).nullable().optional(),
    placement: z.string().trim().max(100).nullable().optional(),
    contributionDescription: z.string().trim().max(600).nullable().optional(),
  })
  .strict();

const dateStringSchema = z
  .string()
  .datetime({ offset: true })
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/));

const createEvidenceSchema = z
  .object({
    type: z.enum([
      'PROJECT',
      'GITHUB_REPOSITORY',
      'HACKATHON',
      'CERTIFICATE',
      'COURSEWORK',
    ]),
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().max(1500).nullable().optional(),
    activityDate: dateStringSchema,
    sourceUrl: z.string().trim().max(500).nullable().optional(),
    demoUrl: z.string().trim().max(500).nullable().optional(),
    declaredArtifactId: z.string().trim().min(1).nullable().optional(),
    corroboratesArtifactId: z.string().trim().min(1).nullable().optional(),
    certificateDetail: certificateDetailSchema.nullable().optional(),
    hackathonDetail: hackathonDetailSchema.nullable().optional(),
    skills: z.array(skillAttachmentSchema).min(1, 'Attach at least one skill to this evidence.').max(15),
  })
  .strict();

const updateEvidenceSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(1500).nullable().optional(),
    activityDate: dateStringSchema.optional(),
    sourceUrl: z.string().trim().max(500).nullable().optional(),
    demoUrl: z.string().trim().max(500).nullable().optional(),
    corroboratesArtifactId: z.string().trim().min(1).nullable().optional(),
    certificateDetail: certificateDetailSchema.nullable().optional(),
    hackathonDetail: hackathonDetailSchema.nullable().optional(),
  })
  .strict();

function parseDateValue(input: string): Date {
  const date = input.length === 10 ? new Date(`${input}T00:00:00.000Z`) : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw badRequest('VALIDATION_ERROR', 'Invalid date format.', {
      date: ['Provide a valid ISO date (YYYY-MM-DD).'],
    });
  }
  return date;
}

async function resolveSkillIds(rawSkillIds: string[]): Promise<Map<string, string>> {
  const unique = Array.from(new Set(rawSkillIds));
  const found = await prisma.skill.findMany({
    where: {
      OR: [{ id: { in: unique } }, { slug: { in: unique } }],
    },
  });

  const map = new Map<string, string>();
  for (const s of found) {
    map.set(s.id, s.id);
    map.set(s.slug, s.id);
  }

  for (const raw of unique) {
    if (!map.has(raw)) {
      throw badRequest('INVALID_SKILL', `Unknown skill identifier "${raw}".`, {
        skills: [`Skill "${raw}" does not exist.`],
      });
    }
  }
  return map;
}

async function resolveArtifactTx(
  tx: Prisma.TransactionClient,
  params: {
    studentProfileId: string;
    category: EvidenceCategory;
    repoNormalized: string | null;
    demoNormalized: string | null;
    declaredArtifactId: string | null;
  }
): Promise<string> {
  const candidateKeys: Array<{ keyType: 'REPOSITORY' | 'PROJECT_DEMO'; normalizedValue: string }> =
    [];
  if (params.repoNormalized) {
    candidateKeys.push({ keyType: 'REPOSITORY', normalizedValue: params.repoNormalized });
  }
  if (params.demoNormalized) {
    candidateKeys.push({ keyType: 'PROJECT_DEMO', normalizedValue: params.demoNormalized });
  }

  // 1 & 2. Priority deterministic lookup by canonical ArtifactKey (SCORING_MODEL.md §5.2)
  let resolvedArtifactId: string | null = null;
  for (const candidate of candidateKeys) {
    const existingKey = await tx.artifactKey.findUnique({
      where: {
        studentProfileId_keyType_normalizedValue: {
          studentProfileId: params.studentProfileId,
          keyType: candidate.keyType,
          normalizedValue: candidate.normalizedValue,
        },
      },
    });
    if (existingKey) {
      resolvedArtifactId = existingKey.artifactId;
      break;
    }
  }

  // 3. Explicit declaredArtifactId hint (must belong to the same student)
  if (!resolvedArtifactId && params.declaredArtifactId) {
    const owned = await tx.artifact.findFirst({
      where: {
        id: params.declaredArtifactId,
        studentProfileId: params.studentProfileId,
      },
    });
    if (!owned) {
      throw notFound('Declared artifact');
    }
    resolvedArtifactId = owned.id;
  }

  // 4. Otherwise create a brand new Artifact
  if (!resolvedArtifactId) {
    const created = await tx.artifact.create({
      data: {
        studentProfileId: params.studentProfileId,
      },
    });
    resolvedArtifactId = created.id;
  }

  // Attach any newly discovered canonical keys to the resolved Artifact
  for (const candidate of candidateKeys) {
    const existing = await tx.artifactKey.findUnique({
      where: {
        studentProfileId_keyType_normalizedValue: {
          studentProfileId: params.studentProfileId,
          keyType: candidate.keyType,
          normalizedValue: candidate.normalizedValue,
        },
      },
    });
    if (!existing) {
      await tx.artifactKey.create({
        data: {
          artifactId: resolvedArtifactId,
          studentProfileId: params.studentProfileId,
          keyType: candidate.keyType,
          normalizedValue: candidate.normalizedValue,
        },
      });
    }
  }

  return resolvedArtifactId;
}

evidenceRouter.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const rows = await prisma.evidence.findMany({
      where: {
        studentProfileId: req.auth!.studentProfileId,
        deletedAt: null,
      },
      include: {
        evidenceSkills: { include: { skill: true } },
        certificateDetail: true,
        gitHubRepositoryLink: true,
        hackathonDetail: true,
        artifact: { include: { artifactKeys: true } },
      },
      orderBy: [{ activityDate: 'desc' }, { createdAt: 'desc' }],
    });

    res.json(rows.map(mapEvidenceToDto));
  })
);

evidenceRouter.get(
  '/:evidenceId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const row = await getOwnedEvidenceOrThrow(
      String(req.params.evidenceId),
      req.auth!.studentProfileId
    );
    res.json(mapEvidenceToDto(row));
  })
);

evidenceRouter.post(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = createEvidenceSchema.parse(req.body);
    const studentProfileId = req.auth!.studentProfileId;
    const type = body.type as EvidenceType;
    const category = EVIDENCE_TYPE_CATEGORY[type];
    const activityDate = parseDateValue(body.activityDate);

    // Validate corroboratesArtifactId rules (ADR-024 + DB CHECK constraint)
    if (body.corroboratesArtifactId) {
      if (category !== 'LEARNING') {
        throw badRequest(
          'VALIDATION_ERROR',
          'Only learning evidence (certificate or coursework) may corroborate an existing artifact.',
          { corroboratesArtifactId: ['Allowed only for CERTIFICATE or COURSEWORK evidence.'] }
        );
      }
      await getOwnedArtifactOrThrow(body.corroboratesArtifactId, studentProfileId);
    }

    // Validate & normalize URLs
    let repoInfo: ReturnType<typeof normalizeRepositoryUrl> | null = null;
    let cleanSourceUrl: string | null = null;
    if (body.sourceUrl && body.sourceUrl.trim()) {
      if (
        type === 'GITHUB_REPOSITORY' ||
        (category === 'PRACTICAL' && isLikelyRepositoryUrl(body.sourceUrl))
      ) {
        repoInfo = normalizeRepositoryUrl(body.sourceUrl);
        cleanSourceUrl = repoInfo.cleanUrl;
      } else {
        cleanSourceUrl = parseSafeHttpUrl(body.sourceUrl, 'sourceUrl').toString();
      }
    }

    let demoNormalized: string | null = null;
    let cleanDemoUrl: string | null = null;
    if (body.demoUrl && body.demoUrl.trim()) {
      cleanDemoUrl = parseSafeHttpUrl(body.demoUrl, 'demoUrl').toString();
      if (category === 'PRACTICAL') {
        demoNormalized = normalizeDemoUrl(body.demoUrl);
      }
    }

    let cleanCredentialUrl: string | null = null;
    if (body.certificateDetail?.credentialUrl?.trim()) {
      cleanCredentialUrl = parseSafeHttpUrl(
        body.certificateDetail.credentialUrl,
        'certificateDetail.credentialUrl'
      ).toString();
    }

    // Validate skill IDs and structured rubric answers strictly
    const skillMap = await resolveSkillIds(body.skills.map((s) => s.skillId));
    const validatedSkills = body.skills.map((s) => ({
      skillId: skillMap.get(s.skillId)!,
      answers: parseRubricAnswersV1(category, s.answers),
    }));

    // Prevent duplicate skills in the same request
    const seen = new Set<string>();
    for (const s of validatedSkills) {
      if (seen.has(s.skillId)) {
        throw badRequest('DUPLICATE_SKILL', 'Each skill may only be attached once per evidence item.');
      }
      seen.add(s.skillId);
    }

    const verificationStatus =
      cleanSourceUrl || cleanDemoUrl || cleanCredentialUrl ? 'PENDING' : 'UNVERIFIED';

    const createdId = await prisma.$transaction(async (tx) => {
      const artifactId = await resolveArtifactTx(tx, {
        studentProfileId,
        category,
        repoNormalized: repoInfo?.normalizedValue ?? null,
        demoNormalized,
        declaredArtifactId: body.declaredArtifactId ?? null,
      });

      if (body.corroboratesArtifactId && body.corroboratesArtifactId === artifactId) {
        throw badRequest(
          'VALIDATION_ERROR',
          'Evidence cannot corroborate the same artifact it represents.'
        );
      }

      const created = await tx.evidence.create({
        data: {
          studentProfileId,
          type,
          category,
          title: body.title,
          description: body.description ?? null,
          artifactId,
          corroboratesArtifactId: body.corroboratesArtifactId ?? null,
          declaredArtifactId: body.declaredArtifactId ?? null,
          activityDate,
          sourceUrl: cleanSourceUrl,
          demoUrl: cleanDemoUrl,
          verificationStatus,
          evidenceSkills: {
            create: validatedSkills.map((sk) => ({
              skillId: sk.skillId,
              questionSetVersion: QUESTION_SET_VERSION_V1,
              answers: sk.answers as unknown as Prisma.InputJsonValue,
            })),
          },
          ...(category === 'LEARNING' && body.certificateDetail
            ? {
                certificateDetail: {
                  create: {
                    issuingOrganization: body.certificateDetail.issuingOrganization ?? null,
                    courseName: body.certificateDetail.courseName ?? null,
                    completionDate: body.certificateDetail.completionDate
                      ? parseDateValue(body.certificateDetail.completionDate)
                      : null,
                    credentialUrl: cleanCredentialUrl,
                  },
                },
              }
            : {}),
          ...(repoInfo
            ? {
                gitHubRepositoryLink: {
                  create: {
                    repoOwner: repoInfo.repoOwner,
                    repoName: repoInfo.repoName,
                    description: body.description ?? null,
                    repoUrl: repoInfo.cleanUrl,
                  },
                },
              }
            : {}),
          ...(type === 'HACKATHON' && body.hackathonDetail
            ? {
                hackathonDetail: {
                  create: {
                    eventName: body.hackathonDetail.eventName ?? null,
                    organizer: body.hackathonDetail.organizer ?? null,
                    eventDate: body.hackathonDetail.eventDate
                      ? parseDateValue(body.hackathonDetail.eventDate)
                      : null,
                    teamSize: body.hackathonDetail.teamSize ?? null,
                    placement: body.hackathonDetail.placement ?? null,
                    contributionDescription: body.hackathonDetail.contributionDescription ?? null,
                  },
                },
              }
            : {}),
        },
      });

      return created.id;
    });

    const full = await getOwnedEvidenceOrThrow(createdId, studentProfileId);
    res.status(201).json(mapEvidenceToDto(full));
  })
);

evidenceRouter.patch(
  '/:evidenceId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = updateEvidenceSchema.parse(req.body);
    const studentProfileId = req.auth!.studentProfileId;
    const existing = await getOwnedEvidenceOrThrow(String(req.params.evidenceId), studentProfileId);

    const category = existing.category as EvidenceCategory;

    if (body.corroboratesArtifactId) {
      if (category !== 'LEARNING') {
        throw badRequest(
          'VALIDATION_ERROR',
          'Only learning evidence may corroborate an existing artifact.'
        );
      }
      if (body.corroboratesArtifactId === existing.artifactId) {
        throw badRequest(
          'VALIDATION_ERROR',
          'Evidence cannot corroborate the same artifact it represents.'
        );
      }
      await getOwnedArtifactOrThrow(body.corroboratesArtifactId, studentProfileId);
    }

    let cleanSourceUrl = existing.sourceUrl;
    if (body.sourceUrl !== undefined) {
      if (!body.sourceUrl) {
        cleanSourceUrl = null;
      } else if (
        existing.type === 'GITHUB_REPOSITORY' ||
        (category === 'PRACTICAL' && isLikelyRepositoryUrl(body.sourceUrl))
      ) {
        cleanSourceUrl = normalizeRepositoryUrl(body.sourceUrl).cleanUrl;
      } else {
        cleanSourceUrl = parseSafeHttpUrl(body.sourceUrl, 'sourceUrl').toString();
      }
    }

    let cleanDemoUrl = existing.demoUrl;
    if (body.demoUrl !== undefined) {
      cleanDemoUrl = body.demoUrl ? parseSafeHttpUrl(body.demoUrl, 'demoUrl').toString() : null;
    }

    await prisma.evidence.update({
      where: { id: existing.id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.activityDate !== undefined
          ? { activityDate: parseDateValue(body.activityDate) }
          : {}),
        ...(body.sourceUrl !== undefined ? { sourceUrl: cleanSourceUrl } : {}),
        ...(body.demoUrl !== undefined ? { demoUrl: cleanDemoUrl } : {}),
        ...(body.corroboratesArtifactId !== undefined
          ? { corroboratesArtifactId: body.corroboratesArtifactId }
          : {}),
        verificationStatus:
          cleanSourceUrl || cleanDemoUrl || existing.certificateDetail?.credentialUrl
            ? 'PENDING'
            : 'UNVERIFIED',
      },
    });

    const updated = await getOwnedEvidenceOrThrow(existing.id, studentProfileId);
    res.json(mapEvidenceToDto(updated));
  })
);

evidenceRouter.delete(
  '/:evidenceId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const existing = await getOwnedEvidenceOrThrow(
      String(req.params.evidenceId),
      req.auth!.studentProfileId
    );
    await prisma.evidence.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
    res.json({ success: true });
  })
);

evidenceRouter.post(
  '/:evidenceId/skills',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = skillAttachmentSchema.parse(req.body);
    const studentProfileId = req.auth!.studentProfileId;
    const evidence = await getOwnedEvidenceOrThrow(String(req.params.evidenceId), studentProfileId);
    const category = evidence.category as EvidenceCategory;

    const skillMap = await resolveSkillIds([body.skillId]);
    const resolvedSkillId = skillMap.get(body.skillId)!;
    const validatedAnswers = parseRubricAnswersV1(category, body.answers);

    await prisma.evidenceSkill.upsert({
      where: {
        evidenceId_skillId: {
          evidenceId: evidence.id,
          skillId: resolvedSkillId,
        },
      },
      create: {
        evidenceId: evidence.id,
        skillId: resolvedSkillId,
        questionSetVersion: QUESTION_SET_VERSION_V1,
        answers: validatedAnswers as unknown as Prisma.InputJsonValue,
      },
      update: {
        questionSetVersion: QUESTION_SET_VERSION_V1,
        answers: validatedAnswers as unknown as Prisma.InputJsonValue,
      },
    });

    const updated = await getOwnedEvidenceOrThrow(evidence.id, studentProfileId);
    res.status(201).json(mapEvidenceToDto(updated));
  })
);

evidenceRouter.delete(
  '/:evidenceId/skills/:skillId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const studentProfileId = req.auth!.studentProfileId;
    const evidence = await getOwnedEvidenceOrThrow(String(req.params.evidenceId), studentProfileId);

    const skillRow = await prisma.skill.findFirst({
      where: {
        OR: [
          { id: String(req.params.skillId) },
          { slug: String(req.params.skillId) },
        ],
      },
    });
    if (!skillRow) throw notFound('Skill');

    const link = await prisma.evidenceSkill.findUnique({
      where: {
        evidenceId_skillId: {
          evidenceId: evidence.id,
          skillId: skillRow.id,
        },
      },
    });
    if (!link) throw notFound('Evidence skill link');

    await prisma.evidenceSkill.delete({ where: { id: link.id } });
    res.json({ success: true });
  })
);
