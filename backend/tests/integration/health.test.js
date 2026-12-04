import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

import { getDatabaseStatus } from '../../src/config/db.js';
import { app } from '../../src/app.js';

// Only the database-status reader is mocked, so both readiness branches can be
// asserted deterministically without requiring a running MongoDB instance.
vi.mock('../../src/config/db.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, getDatabaseStatus: vi.fn() };
});

describe('GET /api/health - ready (MongoDB connected)', () => {
  beforeEach(() => {
    getDatabaseStatus.mockReturnValue({
      status: 'connected',
      name: 'urban_bites',
      host: '127.0.0.1',
    });
  });

  it('returns HTTP 200 with the standard response envelope', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Urban Bites API is healthy');
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.service).toBe('urban-bites-backend');
  });

  it('reports the MongoDB connection status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.body.data.database).toEqual({
      status: 'connected',
      name: 'urban_bites',
      host: '127.0.0.1',
    });
  });
});

describe('GET /api/health - not ready (MongoDB disconnected)', () => {
  beforeEach(() => {
    getDatabaseStatus.mockReturnValue({
      status: 'disconnected',
      name: null,
      host: null,
    });
  });

  it('returns HTTP 503 with the same response structure', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body.statusCode).toBe(503);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Urban Bites API is not ready');
    expect(response.body.data.status).toBe('degraded');
    expect(response.body.data.service).toBe('urban-bites-backend');
  });

  it('still reports the MongoDB connection status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.body.data.database.status).toBe('disconnected');
  });
});

describe('legacy /health path', () => {
  it('is not exposed, so there is a single health route', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(404);
  });
});

describe('unknown routes', () => {
  it('returns HTTP 404 through the centralised error handler', async () => {
    const response = await request(app).get('/not-a-real-route');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('Route not found');
  });
});
