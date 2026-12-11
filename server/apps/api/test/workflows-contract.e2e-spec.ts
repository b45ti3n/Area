import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { expectToMatchContract } from './contract.js';
import { createTestApp, type TestApp } from './test-app.js';

/** Every few minutes, send an email: Gmail needs a connection, the timer doesn't. */
const definition = () => ({
  nodes: [
    {
      id: 'trigger',
      type: 'trigger',
      service: 'timer',
      action: 'every_n_minutes',
      params: { minutes: 10 },
      ui: { x: 0, y: 0 },
    },
    {
      id: 'node_1',
      type: 'reaction',
      service: 'gmail',
      reaction: 'send_email',
      params: { to: 'boss@example.com', subject: 'Alive', body: 'Got it' },
    },
  ],
  edges: [{ from: 'trigger', to: 'node_1' }],
});

const WORKFLOWS = '/api/v1/workflows';
const WORKFLOW = '/api/v1/workflows/{workflowId}';
const VALIDATE = '/api/v1/workflows/validate';

/**
 * The answers of the workflow routes, success and errors, against the committed
 * openapi.json. The behaviour itself is tested in workflows.e2e-spec.ts.
 */
describe('Workflows contract (e2e)', () => {
  let t: TestApp;
  let auth: string;
  let userId: string;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(async () => {
    await t.reset();
    const { rows } = await t.db.query<{ id: string }>(
      "INSERT INTO users (email) VALUES ('ada@example.com') RETURNING id",
    );
    userId = rows[0].id;
    auth = `Bearer ${new JwtService({ secret: process.env.JWT_SECRET }).sign({ sub: userId })}`;
  });
  afterAll(async () => {
    await t.close();
  });

  const create = () =>
    http()
      .post(WORKFLOWS)
      .set('Authorization', auth)
      .send({ name: 'Answer the boss', definition: definition() });

  it('creates, reads, replaces and deletes a workflow as documented', async () => {
    const created = await create().expect(201);
    expectToMatchContract(created, 'post', WORKFLOWS);
    const path = `${WORKFLOWS}/${created.body.id}`;

    const read = await http().get(path).set('Authorization', auth).expect(200);
    expectToMatchContract(read, 'get', WORKFLOW);

    const replaced = await http()
      .put(path)
      .set('Authorization', auth)
      .send({ name: 'Renamed', version: 1, definition: definition() })
      .expect(200);
    expectToMatchContract(replaced, 'put', WORKFLOW);

    const deleted = await http()
      .delete(path)
      .set('Authorization', auth)
      .expect(204);
    expectToMatchContract(deleted, 'delete', WORKFLOW);
  });

  it('lists workflows with their last run as documented', async () => {
    const { body } = await create().expect(201);
    await create().expect(201);
    await t.db.query(
      `INSERT INTO runs (workflow_id, status, trigger_payload, finished_at)
       VALUES ($1, 'succeeded', '{}', now())`,
      [body.id],
    );

    const list = await http()
      .get(WORKFLOWS)
      .set('Authorization', auth)
      .expect(200);
    expect(
      list.body.map((w: { lastRun: unknown }) => w.lastRun),
    ).toContainEqual(null);
    expectToMatchContract(list, 'get', WORKFLOWS);
  });

  it('validates a definition as documented', async () => {
    const valid = await http()
      .post(VALIDATE)
      .set('Authorization', auth)
      .send({ definition: definition() })
      .expect(200);
    expectToMatchContract(valid, 'post', VALIDATE);
  });

  it('enables a workflow, or answers connection_required, as documented', async () => {
    const { body } = await create().expect(201);
    const path = `${WORKFLOWS}/${body.id}`;

    const refused = await http()
      .patch(path)
      .set('Authorization', auth)
      .send({ enabled: true })
      .expect(409);
    expect(refused.body.code).toBe('connection_required');
    expectToMatchContract(refused, 'patch', WORKFLOW);

    await t.db.query(
      `INSERT INTO connections (id, user_id, service_id, access_token_enc, key_id, account_label)
       VALUES (gen_random_uuid(), $1, 'gmail', 'enc', 'k1', 'ada@gmail.com')`,
      [userId],
    );
    const enabled = await http()
      .patch(path)
      .set('Authorization', auth)
      .send({ enabled: true })
      .expect(200);
    expectToMatchContract(enabled, 'patch', WORKFLOW);
  });

  it('answers errors as documented problems', async () => {
    const broken = definition();
    broken.edges = [];
    const invalid = await http()
      .post(WORKFLOWS)
      .set('Authorization', auth)
      .send({ name: 'Broken', definition: broken })
      .expect(422);
    expect(invalid.body.code).toBe('workflow_invalid');
    expectToMatchContract(invalid, 'post', WORKFLOWS);

    const malformed = await http()
      .post(WORKFLOWS)
      .set('Authorization', auth)
      .send({ name: '', definition: definition(), extra: true })
      .expect(422);
    expect(malformed.body.code).toBe('validation_failed');
    expectToMatchContract(malformed, 'post', WORKFLOWS);

    const unknown = await http()
      .get(`${WORKFLOWS}/00000000-0000-4000-8000-000000000000`)
      .set('Authorization', auth)
      .expect(404);
    expectToMatchContract(unknown, 'get', WORKFLOW);

    const anonymous = await http().get(WORKFLOWS).expect(401);
    expectToMatchContract(anonymous, 'get', WORKFLOWS);
  });
});
