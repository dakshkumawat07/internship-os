import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('InternshipOS API', () => {
  it('GET /health returns ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      service: 'internship-os-api',
    });
  });

  it('GET /api/v1/demo returns complete deterministic recruiter demo payload', async () => {
    const res = await request(app).get('/api/v1/demo');
    expect(res.status).toBe(200);
    expect(res.body.profile.fullName).toBeTruthy();
    expect(res.body.scoringConfigVersion).toBe('v1');
    expect(res.body.frameworkVersion).toBe('mvp-1');
    expect(res.body.latestAssessment.overallScore).toBeGreaterThanOrEqual(0);
    expect(res.body.latestAssessment.overallScore).toBeLessThanOrEqual(100);
    expect(Array.isArray(res.body.latestAssessment.skills)).toBe(true);
    expect(res.body.latestAssessment.skills.length).toBeGreaterThan(0);
    expect(Array.isArray(res.body.evidence)).toBe(true);
    expect(Array.isArray(res.body.actionPlan.items)).toBe(true);
    expect(res.body.progress.history.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects unauthenticated access to protected student routes', async () => {
    const endpoints = [
      '/api/v1/profile',
      '/api/v1/evidence',
      '/api/v1/artifacts',
      '/api/v1/assessments',
      '/api/v1/action-plans/current',
      '/api/v1/progress',
      '/api/v1/auth/me',
    ];

    for (const path of endpoints) {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    }
  });

  it('rejects unknown/derived fields on auth signup via strict Zod', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send({
      email: 'student@example.com',
      password: 'StrongPassword123!',
      role: 'ADMIN',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns consistent 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns INVALID_JSON on malformed JSON payload', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad-json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('GET /api/v1/assistant/status reports provider and model without leaking secrets', async () => {
    const res = await request(app).get('/api/v1/assistant/status');
    expect(res.status).toBe(200);
    expect(res.body.provider).toBe('freeai');
    expect(res.body.model).toBe('auto/coding:free');
    expect(typeof res.body.configured).toBe('boolean');
    expect(res.body.apiKey).toBeUndefined();
  });

  it('POST /api/v1/assistant/chat returns structured reply and rejects invalid payloads', async () => {
    const ok = await request(app)
      .post('/api/v1/assistant/chat')
      .send({
        messages: [{ role: 'user', content: 'How is my EvidenceScore calculated?' }],
        context: { pagePath: '/app' },
      });
    expect(ok.status).toBe(200);
    expect(typeof ok.body.reply).toBe('string');
    expect(ok.body.reply.length).toBeGreaterThan(10);
    expect(['live', 'fallback']).toContain(ok.body.mode);

    const bad = await request(app)
      .post('/api/v1/assistant/chat')
      .send({
        messages: [{ role: 'user', content: 'hi', scoreOverride: 100 }],
      });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/v1/auth/google/config returns safe public config', async () => {
    const res = await request(app).get('/api/v1/auth/google/config');
    expect(res.status).toBe(200);
    expect(typeof res.body.enabled).toBe('boolean');
  });
});
