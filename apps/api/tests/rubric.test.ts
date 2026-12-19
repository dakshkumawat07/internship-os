import { deriveScoresFromRubricV1, parseRubricAnswersV1 } from '../src/lib/rubric';
import { AppError } from '../src/lib/errors';

const strongPracticalAnswers = {
  implementationScope: 'FULL_PRODUCTION_SYSTEM' as const,
  contributionRole: 'SOLO' as const,
  usesPersistentData: true,
  implementsAuthOrSecurity: true,
  handlesAsyncOrExternalApis: true,
  includesAlgorithmsOrCoreLogic: true,
  hasAutomatedTests: true,
  hasDocumentation: true,
  isDeployedOrRunnable: true,
  hasErrorHandlingAndValidation: true,
  hasCodeReviewOrCi: true,
};

describe('rubric v1', () => {
  it('derives deterministic PracticalDepth and Quality for strong practical work', () => {
    const derived = deriveScoresFromRubricV1({
      category: 'PRACTICAL',
      answers: strongPracticalAnswers,
      hasVerificationUrl: true,
      questionSetVersion: 'v1',
    });

    expect(derived.practicalDepth).toBe(100);
    expect(derived.quality).toBe(100);
    expect(derived.score).toBeNull();
  });

  it('reduces quality when no verification URL is present', () => {
    const derived = deriveScoresFromRubricV1({
      category: 'PRACTICAL',
      answers: strongPracticalAnswers,
      hasVerificationUrl: false,
      questionSetVersion: 'v1',
    });

    expect(derived.quality).toBe(90);
  });

  it('derives bounded learning score from certificate facts', () => {
    const derived = deriveScoresFromRubricV1({
      category: 'LEARNING',
      answers: {
        completionType: 'CAPSTONE_VERIFIED',
        hasAssessmentsOrAssignments: true,
        includesHandsOnExercises: true,
      },
      hasVerificationUrl: true,
      questionSetVersion: 'v1',
    });

    expect(derived.practicalDepth).toBeNull();
    expect(derived.quality).toBe(100);
    expect(derived.score).toBe(100);
  });

  it('rejects client attempts to smuggle derived score fields via strict Zod schema', () => {
    try {
      parseRubricAnswersV1('PRACTICAL', {
        ...strongPracticalAnswers,
        practicalDepth: 100,
      });
      throw new Error('Expected INVALID_ANSWER error');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe('INVALID_ANSWER');
      expect((err as AppError).statusCode).toBe(400);
    }
  });

  it('rejects unsupported questionSetVersion values', () => {
    expect(() =>
      deriveScoresFromRubricV1({
        category: 'PRACTICAL',
        answers: strongPracticalAnswers,
        hasVerificationUrl: true,
        questionSetVersion: 'v99',
      })
    ).toThrow(AppError);
  });
});
