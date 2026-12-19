import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { z } from 'zod';
import { env } from './config/env';
import { authRouter } from './auth/auth.routes';
import { profileRouter } from './profile/profile.routes';
import { rolesSkillsRouter } from './roles-skills/roles-skills.routes';
import { evidenceRouter } from './evidence/evidence.routes';
import { artifactsRouter } from './artifacts/artifacts.routes';
import { assessmentsRouter } from './readiness-engine/readiness.routes';
import { runAndPersistReadinessAssessment } from './readiness-engine/readiness.service';
import { actionPlanRouter } from './action-plan/action-plan.routes';
import { progressRouter } from './progress/progress.routes';
import { demoRouter } from './demo/demo.routes';
import { assistantRouter } from './assistant/assistant.routes';
import { asyncHandler } from './lib/async-handler';
import { AuthenticatedRequest, requireAuth } from './middleware/auth';
import { errorHandler } from './middleware/error-handler';
import { assessmentRateLimiter } from './middleware/rate-limit';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS policy.'));
      },
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false,
    })
  );
  app.use(express.json({ limit: '512kb' }));

  // Liveness & readiness probe
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'internship-os-api',
      version: '1.0.0',
    });
  });

  const api = express.Router();
  api.use('/auth', authRouter);
  api.use('/profile', profileRouter);
  api.use('/', rolesSkillsRouter);
  api.use('/evidence', evidenceRouter);
  api.use('/artifacts', artifactsRouter);
  api.use('/assessments', assessmentsRouter);
  api.use('/action-plans', actionPlanRouter);
  api.use('/progress', progressRouter);
  api.use('/demo', demoRouter);
  api.use('/assistant', assistantRouter);

  // Alias matching ARCHITECTURE.md §10 rate-limiting note
  const calcSchema = z
    .object({
      roleId: z.string().trim().min(1).optional(),
      evaluationDate: z
        .string()
        .datetime({ offset: true })
        .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
        .optional(),
    })
    .strict();

  api.post(
    '/readiness/calculate',
    requireAuth,
    assessmentRateLimiter,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const body = calcSchema.parse(req.body ?? {});
      const evaluationDate = body.evaluationDate
        ? body.evaluationDate.length === 10
          ? new Date(`${body.evaluationDate}T00:00:00.000Z`)
          : new Date(body.evaluationDate)
        : new Date();
      const result = await runAndPersistReadinessAssessment({
        studentProfileId: req.auth!.studentProfileId,
        roleIdOrSlug: body.roleId ?? null,
        evaluationDate,
      });
      res.status(201).json(result);
    })
  );

  app.use('/api/v1', api);

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Endpoint not found.',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
