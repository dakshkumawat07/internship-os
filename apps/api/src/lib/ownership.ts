import { prisma } from '../db/prisma';
import { notFound } from './errors';

/**
 * Shared owner-scoping helpers (ARCHITECTURE.md §10, ADR-022).
 * All queries enforce studentProfileId ownership and return 404 on mismatch
 * so callers cannot probe another student's resource IDs.
 */

export async function getOwnedArtifactOrThrow(artifactId: string, studentProfileId: string) {
  const artifact = await prisma.artifact.findFirst({
    where: {
      id: artifactId,
      studentProfileId,
    },
    include: {
      artifactKeys: true,
    },
  });
  if (!artifact) {
    throw notFound('Artifact');
  }
  return artifact;
}

export async function getOwnedEvidenceOrThrow(evidenceId: string, studentProfileId: string) {
  const evidence = await prisma.evidence.findFirst({
    where: {
      id: evidenceId,
      studentProfileId,
      deletedAt: null,
    },
    include: {
      evidenceSkills: { include: { skill: true } },
      certificateDetail: true,
      gitHubRepositoryLink: true,
      hackathonDetail: true,
      artifact: { include: { artifactKeys: true } },
    },
  });
  if (!evidence) {
    throw notFound('Evidence');
  }
  return evidence;
}

export async function getOwnedAssessmentOrThrow(assessmentId: string, studentProfileId: string) {
  const assessment = await prisma.readinessAssessment.findFirst({
    where: {
      id: assessmentId,
      studentProfileId,
    },
    include: {
      role: true,
      skillAssessments: {
        include: {
          skill: true,
          skillAssessmentEvidences: true,
        },
        orderBy: [{ weight: 'desc' }, { skill: { name: 'asc' } }],
      },
    },
  });
  if (!assessment) {
    throw notFound('Assessment');
  }
  return assessment;
}

export async function getOwnedActionPlanOrThrow(actionPlanId: string, studentProfileId: string) {
  const plan = await prisma.actionPlan.findFirst({
    where: {
      id: actionPlanId,
      studentProfileId,
    },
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
  });
  if (!plan) {
    throw notFound('Action plan');
  }
  return plan;
}
