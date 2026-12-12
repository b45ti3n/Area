import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { createTestApp, type TestApp } from './test-app.js';

/** Every few minutes, send an email: Gmail needs a connection, the timer doesn't. */
const definition = (params: object = { minutes: 10 }) => ({
  nodes: [
    {
      id: 'trigger',
      type: 'trigger',
      service: 'timer',
      action: 'every_n_minutes',
      params,
      ui: { x: 0, y: 0 },
    },
    {
      id: 'node_1',
      type: 'reaction',
      service: 'gmail',
      reaction: 'send_email',
      params: {
        to: 'boss@example.com',
        subject: 'Still alive at {{ trigger.firedAt }}',
        body: 'Got it',
      },
    },
  ],
  edges: [{ from: 'trigger', to: 'node_1' }],
});

describe('Workflows (e2e)', () => {
  let t: TestApp;
  const jwt = () => new JwtService({ secret: process.env.JWT_SECRET });
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(async () => {
    await t.reset();
  });
  afterAll(async () => {
    await t.close();
  });

  /** A user stored directly, and an access token for them. */
  async function signedIn(email = 'ada@example.com') {
    const { rows } = await t.db.query<{ id: string }>(
      'INSERT INTO users (email) VALUES ($1) RETURNING id',
      [email],
    );
    const id = rows[0].id;
    const auth = `Bearer ${jwt().sign({ sub: id })}`;
    return {
      id,
      get: (path: string) => http().get(path).set('Authorization', auth),
      post: (path: string, body: object) =>
        http().post(path).set('Authorization', auth).send(body),
      put: (path: string, body: object) =>
        http().put(path).set('Authorization', auth).send(body),
      patch: (path: string, body: object) =>
        http().patch(path).set('Authorization', auth).send(body),
      delete: (path: string) => http().delete(path).set('Authorization', auth),
    };
  }
  type User = Awaited<ReturnType<typeof signedIn>>;

  async function created(user: User, name = 'Answer the boss') {
    const response = await user
      .post('/api/v1/workflows', { name, definition: definition() })
      .expect(201);
    return response.body as { id: string; version: number };
  }

  async function connect(userId: string, serviceId: string, status = 'active') {
    await t.db.query(
      `INSERT INTO connections (id, user_id, service_id, access_token_enc, key_id, status)
       VALUES (gen_random_uuid(), $1, $2, 'enc', 'k1', $3)`,
      [userId, serviceId, status],
    );
  }

  it('needs an access token on every route', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    for (const [method, path] of [
      ['get', '/api/v1/workflows'],
      ['post', '/api/v1/workflows'],
      ['post', '/api/v1/workflows/validate'],
      ['get', `/api/v1/workflows/${id}`],
      ['put', `/api/v1/workflows/${id}`],
      ['patch', `/api/v1/workflows/${id}`],
      ['delete', `/api/v1/workflows/${id}`],
    ] as const) {
      await http()[method](path).expect(401);
    }
  });

  it('creates a disabled workflow with its trigger, then reads and lists it', async () => {
    const ada = await signedIn();
    const response = await ada
      .post('/api/v1/workflows', {
        name: '  Answer the boss ',
        definition: definition({ minutes: 15 }),
      })
      .expect(201);

    const id = response.body.id as string;
    expect(response.headers.location).toBe(`/api/v1/workflows/${id}`);
    expect(response.body).toEqual({
      id: expect.any(String),
      name: 'Answer the boss',
      enabled: false,
      version: 1,
      definition: definition({ minutes: 15 }),
      blockedBy: ['gmail'],
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });

    const { rows } = await t.db.query(
      'SELECT service_id, action_id, params FROM workflow_triggers WHERE workflow_id = $1',
      [id],
    );
    expect(rows).toEqual([
      {
        service_id: 'timer',
        action_id: 'every_n_minutes',
        params: { minutes: 15 },
      },
    ]);

    await ada.get(`/api/v1/workflows/${id}`).expect(200).expect(response.body);
    const list = await ada.get('/api/v1/workflows').expect(200);
    expect(list.body).toEqual([
      {
        id,
        name: 'Answer the boss',
        enabled: false,
        trigger: { service: 'timer', action: 'every_n_minutes' },
        services: ['timer', 'gmail'],
        blockedBy: ['gmail'],
        lastRun: null,
        createdAt: response.body.createdAt,
        updatedAt: response.body.updatedAt,
      },
    ]);
  });

  it('lists the latest run of each workflow, and no workflow of other users', async () => {
    const ada = await signedIn();
    const bob = await signedIn('bob@example.com');
    const { id } = await created(ada);
    await created(bob);
    await t.db.query(
      `INSERT INTO runs (workflow_id, status, trigger_payload, queued_at, finished_at) VALUES
        ($1, 'failed', '{}', now() - interval '2 hours', now() - interval '2 hours'),
        ($1, 'succeeded', '{}', now() - interval '1 hour', '2026-12-07T13:40:00Z')`,
      [id],
    );

    const list = await ada.get('/api/v1/workflows').expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].lastRun).toEqual({
      id: expect.any(String),
      status: 'succeeded',
      finishedAt: '2026-12-07T13:40:00.000Z',
    });
  });

  it('refuses an invalid definition with one error per problem, and saves nothing', async () => {
    const ada = await signedIn();
    const invalid = definition({ minutes: 1 });
    invalid.nodes[1].params = {
      to: 'me@example.com',
      subject: '{{ node_9.x }}',
      body: 'b',
    };

    const response = await ada
      .post('/api/v1/workflows', { name: 'Broken', definition: invalid })
      .expect(422);
    expect(response.headers['content-type']).toMatch(
      /application\/problem\+json/,
    );
    expect(response.body).toEqual({
      status: 422,
      code: 'workflow_invalid',
      title: 'Workflow is not valid',
      errors: [
        expect.objectContaining({
          path: '/nodes/0/params/minutes',
          nodeId: 'trigger',
          code: 'invalid_params',
        }),
        {
          path: '/nodes/1/params/subject',
          nodeId: 'node_1',
          code: 'unknown_reference',
          params: { reference: 'node_9.x' },
        },
      ],
    });

    const { rows } = await t.db.query(
      'SELECT count(*)::int AS n FROM workflows',
    );
    expect(rows[0].n).toBe(0);
  });

  it('answers validation_failed for a malformed body', async () => {
    const ada = await signedIn();
    const response = await ada
      .post('/api/v1/workflows', { name: ' ', definition: [] })
      .expect(422);
    expect(response.body).toMatchObject({
      code: 'validation_failed',
      errors: [
        { path: '/name', code: 'too_short' },
        { path: '/definition', code: 'invalid_type' },
      ],
    });
  });

  it('validates a definition without saving it', async () => {
    const ada = await signedIn();
    await ada
      .post('/api/v1/workflows/validate', { definition: definition() })
      .expect(200)
      .expect({ valid: true });
    const response = await ada
      .post('/api/v1/workflows/validate', {
        definition: { nodes: [], edges: [] },
      })
      .expect(422);
    expect(response.body.code).toBe('workflow_invalid');
    expect(response.body.errors.map((e: { code: string }) => e.code)).toEqual([
      'trigger_count',
      'no_reaction',
    ]);

    const { rows } = await t.db.query(
      'SELECT count(*)::int AS n FROM workflows',
    );
    expect(rows[0].n).toBe(0);
  });

  describe('PUT', () => {
    it('replaces the name and definition and increases the version', async () => {
      const ada = await signedIn();
      const { id } = await created(ada);
      const next = definition();
      next.nodes[1].params = {
        to: 'me@example.com',
        subject: 'New',
        body: 'Mail',
      };

      const response = await ada
        .put(`/api/v1/workflows/${id}`, {
          name: 'Renamed',
          version: 1,
          definition: next,
        })
        .expect(200);
      expect(response.body).toMatchObject({
        name: 'Renamed',
        version: 2,
        definition: next,
      });
      await ada
        .get(`/api/v1/workflows/${id}`)
        .expect(200)
        .expect(response.body);
    });

    it('refuses to overwrite a save the client has not seen', async () => {
      const ada = await signedIn();
      const { id } = await created(ada);
      const body = { name: 'Tab 1', version: 1, definition: definition() };
      await ada.put(`/api/v1/workflows/${id}`, body).expect(200);

      const response = await ada
        .put(`/api/v1/workflows/${id}`, { ...body, name: 'Tab 2' })
        .expect(409);
      expect(response.body).toMatchObject({
        code: 'version_conflict',
        version: 2,
      });
      const stored = await ada.get(`/api/v1/workflows/${id}`).expect(200);
      expect(stored.body).toMatchObject({ name: 'Tab 1', version: 2 });
    });

    it('keeps the hook cursor while the trigger is unchanged, and resets it otherwise', async () => {
      const ada = await signedIn();
      const { id } = await created(ada);
      await t.db.query(
        `INSERT INTO hook_state (workflow_id, cursor) VALUES ($1, '{"seen": 1}')`,
        [id],
      );
      const hookStates = async () =>
        (
          await t.db.query('SELECT * FROM hook_state WHERE workflow_id = $1', [
            id,
          ])
        ).rowCount;

      await ada
        .put(`/api/v1/workflows/${id}`, {
          name: 'Same trigger',
          version: 1,
          definition: definition(),
        })
        .expect(200);
      expect(await hookStates()).toBe(1);

      await ada
        .put(`/api/v1/workflows/${id}`, {
          name: 'New filter',
          version: 2,
          definition: definition({ minutes: 30 }),
        })
        .expect(200);
      expect(await hookStates()).toBe(0);
      const { rows } = await t.db.query(
        'SELECT params FROM workflow_triggers WHERE workflow_id = $1',
        [id],
      );
      expect(rows).toEqual([{ params: { minutes: 30 } }]);
    });

    it('refuses an invalid definition and keeps the stored one', async () => {
      const ada = await signedIn();
      const { id } = await created(ada);
      await ada
        .put(`/api/v1/workflows/${id}`, {
          name: 'Broken',
          version: 1,
          definition: { nodes: [], edges: [] },
        })
        .expect(422);
      const stored = await ada.get(`/api/v1/workflows/${id}`).expect(200);
      expect(stored.body).toMatchObject({
        name: 'Answer the boss',
        version: 1,
      });
    });
  });

  describe('PATCH', () => {
    it('renames without changing the version', async () => {
      const ada = await signedIn();
      const { id } = await created(ada);
      const response = await ada
        .patch(`/api/v1/workflows/${id}`, { name: 'Renamed' })
        .expect(200);
      expect(response.body).toMatchObject({
        name: 'Renamed',
        version: 1,
        enabled: false,
      });
    });

    it('enables only when every service is usable', async () => {
      const ada = await signedIn();
      const { id } = await created(ada);

      const refused = await ada
        .patch(`/api/v1/workflows/${id}`, { enabled: true })
        .expect(409);
      expect(refused.body).toMatchObject({
        code: 'connection_required',
        services: ['gmail'],
      });

      await connect(ada.id, 'gmail', 'needs_reauth');
      await ada.patch(`/api/v1/workflows/${id}`, { enabled: true }).expect(409);

      await t.db.query(`UPDATE connections SET status = 'active'`);
      const enabled = await ada
        .patch(`/api/v1/workflows/${id}`, { enabled: true })
        .expect(200);
      expect(enabled.body).toMatchObject({ enabled: true, blockedBy: [] });
    });

    it('always lets a workflow be disabled, and reports it blocked', async () => {
      const ada = await signedIn();
      const { id } = await created(ada);
      await t.db.query('UPDATE workflows SET enabled = true WHERE id = $1', [
        id,
      ]);

      const list = await ada.get('/api/v1/workflows').expect(200);
      expect(list.body[0]).toMatchObject({
        enabled: true,
        blockedBy: ['gmail'],
      });
      await ada
        .patch(`/api/v1/workflows/${id}`, { enabled: false })
        .expect(200)
        .expect((response) => expect(response.body.enabled).toBe(false));
    });
  });

  describe('a timer and Discord workflow', () => {
    const timerToDiscord = {
      nodes: [
        {
          id: 'trigger',
          type: 'trigger',
          service: 'timer',
          action: 'schedule',
          params: {
            days: ['monday'],
            time: '08:00',
            timezone: 'Europe/Paris',
          },
        },
        {
          id: 'node_1',
          type: 'reaction',
          service: 'discord',
          reaction: 'send_message',
          params: {
            guildId: '1180000000000000000',
            channelId: '1180000000000000001',
            content: 'Good morning, {{ trigger.date }}',
          },
        },
      ],
      edges: [{ from: 'trigger', to: 'node_1' }],
    };

    it('enables once Discord is connected: the bot acts for the owner', async () => {
      const ada = await signedIn();
      const response = await ada
        .post('/api/v1/workflows', {
          name: 'Morning',
          definition: timerToDiscord,
        })
        .expect(201);
      expect(response.body.blockedBy).toEqual(['discord']);
      await ada
        .patch(`/api/v1/workflows/${response.body.id}`, { enabled: true })
        .expect(409);

      await connect(ada.id, 'discord');
      await ada
        .patch(`/api/v1/workflows/${response.body.id}`, { enabled: true })
        .expect(200)
        .expect((r) => expect(r.body).toMatchObject({ enabled: true }));
    });

    it('drops the hook cursor when the workflow is disabled, and only then', async () => {
      const ada = await signedIn();
      await connect(ada.id, 'discord');
      const { body } = await ada
        .post('/api/v1/workflows', {
          name: 'Morning',
          definition: timerToDiscord,
        })
        .expect(201);
      const id = body.id as string;
      await ada.patch(`/api/v1/workflows/${id}`, { enabled: true }).expect(200);
      await t.db.query(
        `INSERT INTO hook_state (workflow_id, cursor) VALUES ($1, '{"checkedUntil": "x"}')`,
        [id],
      );
      const hookStates = async () =>
        (
          await t.db.query('SELECT 1 FROM hook_state WHERE workflow_id = $1', [
            id,
          ])
        ).rowCount;

      await ada
        .patch(`/api/v1/workflows/${id}`, { name: 'Renamed' })
        .expect(200);
      expect(await hookStates()).toBe(1);
      await ada
        .patch(`/api/v1/workflows/${id}`, { enabled: false })
        .expect(200);
      expect(await hookStates()).toBe(0);
    });
  });

  it('deletes a workflow with its trigger, hook state and runs', async () => {
    const ada = await signedIn();
    const { id } = await created(ada);
    await t.db.query('INSERT INTO hook_state (workflow_id) VALUES ($1)', [id]);
    await t.db.query(
      `INSERT INTO runs (workflow_id, trigger_payload) VALUES ($1, '{}')`,
      [id],
    );

    await ada.delete(`/api/v1/workflows/${id}`).expect(204);
    await ada.get(`/api/v1/workflows/${id}`).expect(404);
    await ada.delete(`/api/v1/workflows/${id}`).expect(404);
    for (const table of ['workflow_triggers', 'hook_state', 'runs']) {
      const { rows } = await t.db.query(
        `SELECT count(*)::int AS n FROM ${table}`,
      );
      expect(rows[0].n).toBe(0);
    }
  });

  it("answers not_found for another user's workflow, and leaves it alone", async () => {
    const ada = await signedIn();
    const bob = await signedIn('bob@example.com');
    const { id } = await created(bob);
    const path = `/api/v1/workflows/${id}`;

    for (const response of [
      await ada.get(path),
      await ada.put(path, {
        name: 'Mine',
        version: 1,
        definition: definition(),
      }),
      await ada.patch(path, { name: 'Mine' }),
      await ada.delete(path),
    ]) {
      expect(response.status).toBe(404);
      expect(response.body.code).toBe('not_found');
    }
    const stored = await bob.get(path).expect(200);
    expect(stored.body).toMatchObject({ name: 'Answer the boss', version: 1 });
  });

  it('answers not_found for an id that is not a UUID', async () => {
    const ada = await signedIn();
    await ada.get('/api/v1/workflows/not-a-uuid').expect(404);
    await ada.delete('/api/v1/workflows/not-a-uuid').expect(404);
  });

  it('answers unauthenticated when the account no longer exists', async () => {
    const ada = await signedIn();
    await t.db.query('DELETE FROM users WHERE id = $1', [ada.id]);
    await ada
      .post('/api/v1/workflows', { name: 'Ghost', definition: definition() })
      .expect(401);
  });
});
