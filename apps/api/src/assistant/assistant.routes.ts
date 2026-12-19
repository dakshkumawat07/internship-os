import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env';
import { asyncHandler } from '../lib/async-handler';
import { aiAssistant } from './assistant.service';

export const assistantRouter = Router();

const assistantRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many AI assistant requests. Please pause briefly and try again.',
    },
  },
});

const chatRequestSchema = z
  .object({
    messages: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            content: z.string().trim().min(1).max(2000),
          })
          .strict()
      )
      .min(1)
      .max(20),
    context: z
      .object({
        pagePath: z.string().trim().max(120).optional(),
        targetRole: z.string().trim().max(120).optional(),
        overallScore: z.number().min(0).max(100).optional(),
        readinessTier: z.string().trim().max(40).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

assistantRouter.get('/status', (_req, res) => {
  res.json({
    provider: 'freeai',
    model: env.FREEAI_MODEL,
    configured: aiAssistant.isConfigured(),
  });
});

assistantRouter.post(
  '/chat',
  assistantRateLimiter,
  asyncHandler(async (req, res) => {
    const body = chatRequestSchema.parse(req.body);
    const result = await aiAssistant.chat(body.messages, body.context);
    res.json(result);
  })
);
