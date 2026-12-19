import {
  RUBRIC_V1_LEARNING_POINTS,
  RUBRIC_V1_PRACTICAL_POINTS,
} from '@internship-os/config';
import {
  EvidenceCategory,
  LearningRubricAnswersV1,
  PracticalRubricAnswersV1,
  QUESTION_SET_VERSION_V1,
  RubricAnswersV1,
} from '@internship-os/shared-types';
import { z } from 'zod';
import { badRequest } from './errors';

export const practicalRubricAnswersV1Schema = z
  .object({
    implementationScope: z.enum([
      'SNIPPET',
      'SCRIPT_OR_MODULE',
      'FEATURE_COMPLETE_APP',
      'FULL_PRODUCTION_SYSTEM',
    ]),
    contributionRole: z.enum([
      'SOLO',
      'LEAD_OR_PRIMARY',
      'MAJOR_CONTRIBUTOR',
      'MINOR_CONTRIBUTOR',
    ]),
    contributionSummary: z.string().trim().max(500).optional(),
    usesPersistentData: z.boolean(),
    implementsAuthOrSecurity: z.boolean(),
    handlesAsyncOrExternalApis: z.boolean(),
    includesAlgorithmsOrCoreLogic: z.boolean(),
    hasAutomatedTests: z.boolean(),
    hasDocumentation: z.boolean(),
    isDeployedOrRunnable: z.boolean(),
    hasErrorHandlingAndValidation: z.boolean(),
    hasCodeReviewOrCi: z.boolean(),
  })
  .strict();

export const learningRubricAnswersV1Schema = z
  .object({
    completionType: z.enum([
      'READING_ONLY',
      'GRADED_COURSEWORK',
      'EXAM_PASSED',
      'CAPSTONE_VERIFIED',
    ]),
    hasAssessmentsOrAssignments: z.boolean(),
    includesHandsOnExercises: z.boolean(),
  })
  .strict();

export function parseRubricAnswersV1(
  category: EvidenceCategory,
  rawAnswers: unknown
): RubricAnswersV1 {
  const schema =
    category === 'PRACTICAL' ? practicalRubricAnswersV1Schema : learningRubricAnswersV1Schema;
  const result = schema.safeParse(rawAnswers);
  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'answers';
      if (!fieldErrors[path]) fieldErrors[path] = [];
      fieldErrors[path].push(issue.message);
    }
    throw badRequest(
      'INVALID_ANSWER',
      `Submitted answers do not match the ${category.toLowerCase()} rubric schema (${QUESTION_SET_VERSION_V1}).`,
      fieldErrors
    );
  }
  return result.data;
}

export interface DerivedRubricScores {
  practicalDepth: number | null;
  quality: number;
  score: number | null;
}

function clamp100(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Deterministically derives PracticalDepth and Quality from factual rubric answers.
 * Server-only authority (ADR-001). Never accepts client-authored score values.
 */
export function deriveScoresFromRubricV1(params: {
  category: EvidenceCategory;
  answers: RubricAnswersV1;
  hasVerificationUrl: boolean;
  questionSetVersion: string;
}): DerivedRubricScores {
  if (params.questionSetVersion !== QUESTION_SET_VERSION_V1) {
    throw badRequest(
      'INVALID_ANSWER',
      `Unsupported question-set version "${params.questionSetVersion}".`
    );
  }

  if (params.category === 'PRACTICAL') {
    const a = params.answers as PracticalRubricAnswersV1;
    const pts = RUBRIC_V1_PRACTICAL_POINTS;

    const depth =
      pts.implementationScope[a.implementationScope] +
      pts.contributionRole[a.contributionRole] +
      (a.usesPersistentData ? pts.complexity.usesPersistentData : 0) +
      (a.implementsAuthOrSecurity ? pts.complexity.implementsAuthOrSecurity : 0) +
      (a.handlesAsyncOrExternalApis ? pts.complexity.handlesAsyncOrExternalApis : 0) +
      (a.includesAlgorithmsOrCoreLogic ? pts.complexity.includesAlgorithmsOrCoreLogic : 0);

    const quality =
      (a.hasAutomatedTests ? pts.quality.hasAutomatedTests : 0) +
      (a.hasDocumentation ? pts.quality.hasDocumentation : 0) +
      (a.isDeployedOrRunnable ? pts.quality.isDeployedOrRunnable : 0) +
      (a.hasErrorHandlingAndValidation ? pts.quality.hasErrorHandlingAndValidation : 0) +
      (a.hasCodeReviewOrCi ? pts.quality.hasCodeReviewOrCi : 0) +
      (params.hasVerificationUrl ? pts.quality.hasVerificationUrl : 0);

    return {
      practicalDepth: clamp100(depth),
      quality: clamp100(quality),
      score: null,
    };
  }

  const a = params.answers as LearningRubricAnswersV1;
  const pts = RUBRIC_V1_LEARNING_POINTS;
  const learningQuality =
    pts.completionType[a.completionType] +
    (a.hasAssessmentsOrAssignments ? pts.hasAssessmentsOrAssignments : 0) +
    (a.includesHandsOnExercises ? pts.includesHandsOnExercises : 0);

  const clamped = clamp100(learningQuality);
  return {
    practicalDepth: null,
    quality: clamped,
    score: clamped,
  };
}
