import { TARGET_SCORES_BY_IMPORTANCE } from '@internship-os/config';
import {
  ActionItemDto,
  ActionItemStatus,
  ActionPlanDto,
  SkillImportance,
} from '@internship-os/shared-types';
import { prisma } from '../db/prisma';
import { badRequest } from '../lib/errors';
import { getOwnedActionPlanOrThrow, getOwnedAssessmentOrThrow } from '../lib/ownership';

function buildActionItemCopy(params: {
  skillName: string;
  importance: SkillImportance;
  skillScore: number;
  practicalArtifactCount: number;
  certificateCount: number;
}): { title: string; description: string } {
  const isCoreGate = params.importance === 'CORE' && params.skillScore < 40;
  if (isCoreGate) {
    return {
      title: `Build a core practical project for ${params.skillName}`,
      description: `${params.skillName} is a CORE requirement currently below 40. Ship a runnable project with automated tests, documentation, and a public repository URL to clear the readiness gate.`,
    };
  }
  if (params.skillScore === 0) {
    return {
      title: `Create initial evidence for ${params.skillName}`,
      description: `No demonstrated evidence is linked to ${params.skillName} yet. Start with a scoped, working module or project and attach its repository URL.`,
    };
  }
  if (params.practicalArtifactCount === 0 && params.certificateCount > 0) {
    return {
      title: `Convert ${params.skillName} coursework into practical work`,
      description: `Certificate evidence alone is capped at 40. Build an independent hands-on project demonstrating ${params.skillName} to unlock full readiness credit.`,
    };
  }
  if (params.skillScore < 70) {
    return {
      title: `Add a second qualifying artifact for ${params.skillName}`,
      description: `Your strongest evidence establishes initial depth. Add a second independent artifact scoring at least 50% of your peak to reinforce repeatability.`,
    };
  }
  return {
    title: `Raise verification quality for ${params.skillName}`,
    description: `Add automated test coverage, CI checks, error handling, or a live demo URL to strengthen ${params.skillName} toward Ready status.`,
  };
}

function parseCompletionStatus(notes: string | null, completedAt: Date | null): ActionItemStatus {
  if (completedAt) return 'COMPLETED';
  if (notes?.startsWith('[DISMISSED]')) return 'DISMISSED';
  return 'OPEN';
}

export function mapActionPlanToDto(
  plan: Awaited<ReturnType<typeof getOwnedActionPlanOrThrow>>,
  importanceBySkillId?: Map<string, SkillImportance>
): ActionPlanDto {
  const items: ActionItemDto[] = plan.actionItems.map((item) => {
    const latest = item.taskCompletions[0] ?? null;
    const status = parseCompletionStatus(latest?.notes ?? null, latest?.completedAt ?? null);
    const displayNotes = latest?.notes?.startsWith('[DISMISSED]')
      ? latest.notes.replace(/^\[DISMISSED\]\s*/, '') || null
      : latest?.notes ?? null;

    return {
      id: item.id,
      actionPlanId: item.actionPlanId,
      skillId: item.skillId,
      skillSlug: item.skill.slug,
      skillName: item.skill.name,
      importance: importanceBySkillId?.get(item.skillId),
      title: item.title,
      description: item.description,
      priority: item.priority,
      status,
      completedAt: latest?.completedAt?.toISOString() ?? null,
      notes: displayNotes,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  });

  return {
    id: plan.id,
    readinessAssessmentId: plan.readinessAssessmentId,
    roleName: plan.readinessAssessment?.role.name ?? null,
    createdAt: plan.createdAt.toISOString(),
    updatedAt: plan.updatedAt.toISOString(),
    totalItems: items.length,
    completedItems: items.filter((i) => i.status === 'COMPLETED').length,
    dismissedItems: items.filter((i) => i.status === 'DISMISSED').length,
    items,
  };
}

export async function generateActionPlanFromAssessment(params: {
  studentProfileId: string;
  assessmentId?: string;
}): Promise<ActionPlanDto> {
  const assessment = params.assessmentId
    ? await getOwnedAssessmentOrThrow(params.assessmentId, params.studentProfileId)
    : await prisma.readinessAssessment.findFirst({
        where: { studentProfileId: params.studentProfileId },
        include: {
          role: true,
          skillAssessments: {
            include: { skill: true, skillAssessmentEvidences: true },
          },
        },
        orderBy: [{ evaluationDate: 'desc' }, { createdAt: 'desc' }],
      });

  if (!assessment) {
    throw badRequest(
      'ASSESSMENT_REQUIRED',
      'Run a readiness assessment before generating an action plan.'
    );
  }

  const importanceMap = new Map<string, SkillImportance>();
  const candidates = assessment.skillAssessments
    .map((sa) => {
      const importance = sa.importance as SkillImportance;
      importanceMap.set(sa.skillId, importance);
      const target = TARGET_SCORES_BY_IMPORTANCE[importance];
      const gap = Math.max(0, target - sa.skillScore);
      const isCoreGate = importance === 'CORE' && sa.skillScore < 40;
      const priority = Math.round(gap * sa.weight + (isCoreGate ? 200 : 0));
      return { sa, importance, gap, priority };
    })
    .filter((c) => c.gap > 0)
    .sort((a, b) => b.priority - a.priority);

  const createdPlan = await prisma.actionPlan.create({
    data: {
      studentProfileId: params.studentProfileId,
      readinessAssessmentId: assessment.id,
      actionItems: {
        create: candidates.map((c) => {
          const copy = buildActionItemCopy({
            skillName: c.sa.skill.name,
            importance: c.importance,
            skillScore: c.sa.skillScore,
            practicalArtifactCount: c.sa.practicalArtifactCount,
            certificateCount: c.sa.certificateCount,
          });
          return {
            skillId: c.sa.skillId,
            title: copy.title,
            description: copy.description,
            priority: c.priority,
          };
        }),
      },
    },
  });

  const full = await getOwnedActionPlanOrThrow(createdPlan.id, params.studentProfileId);
  return mapActionPlanToDto(full, importanceMap);
}
