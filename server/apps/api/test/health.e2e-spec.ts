import request from 'supertest';
import { createTestApp, type TestApp } from './test-app.js';

describe('Health checks (e2e)', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(async () => {
    await t.close();
  });

  it('answers /api/health/live without a token, outside /api/v1', async () => {
    await http().get('/api/health/live').expect(200).expect({ status: 'ok' });
    await http().get('/api/v1/api/health/live').expect(404);
  });

  it('keeps the other routes under /api/v1', async () => {
    await http().get('/api/v1/catalog').expect(200);
    await http().get('/catalog').expect(404);
  });
});
