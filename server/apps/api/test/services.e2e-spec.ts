import { encrypt, TOKEN_KEY_ID } from '@app/oauth';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { createTestApp, type TestApp } from './test-app.js';

describe('Services (e2e)', () => {
  let t: TestApp;
  const fetchMock = vi.fn();
  const jwt = () => new JwtService({ secret: process.env.JWT_SECRET });
  const http = () => request(t.app.getHttpServer());
  const key = () => Buffer.from(process.env.TOKEN_ENCRYPTION_KEY!, 'base64');

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(async () => {
    await t.reset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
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
      delete: (path: string) => http().delete(path).set('Authorization', auth),
    };
  }

  /** What the callback stores: a connection with encrypted tokens, and a subscription. */
  async function connect(userId: string, status = 'active') {
    const { rows } = await t.db.query<{ id: string }>(
      `INSERT INTO connections
         (id, user_id, service_id, account_label, access_token_enc, refresh_token_enc,
          key_id, access_expires_at, status, created_at, connected_at)
       VALUES (gen_random_uuid(), $1, 'gmail', 'ada@gmail.com', $2, $3, $4,
               now() + interval '1 hour', $5, '2026-12-07T13:30:00Z',
               '2026-12-07T13:30:00Z')
       RETURNING id`,
      [
        userId,
        encrypt('the-access', key()),
        encrypt('the-refresh', key()),
        TOKEN_KEY_ID,
        status,
      ],
    );
    await t.db.query(
      `INSERT INTO subscriptions (user_id, service_id, connection_id) VALUES ($1, 'gmail', $2)`,
      [userId, rows[0].id],
    );
  }

  it('needs an access token, except on the callback', async () => {
    await http().get('/api/v1/services').expect(401);
    await http().delete('/api/v1/services/gmail/connection').expect(401);
    await http()
      .post('/api/v1/services/gmail/connection/authorize')
      .send({ client: 'web' })
      .expect(401);
  });

  describe('GET /services', () => {
    it('gives every service of the catalogue, none subscribed for a new user', async () => {
      const ada = await signedIn();
      const response = await ada.get('/api/v1/services').expect(200);
      expect(response.body).toEqual([
        { id: 'timer', subscribed: false, connection: null },
        { id: 'discord', subscribed: false, connection: null },
        { id: 'gmail', subscribed: false, connection: null },
      ]);
    });

    it("shows the user's connection, and not the connections of others", async () => {
      const ada = await signedIn();
      const bob = await signedIn('bob@example.com');
      await connect(ada.id, 'needs_reauth');

      const response = await ada.get('/api/v1/services').expect(200);
      expect(response.body).toContainEqual({
        id: 'gmail',
        subscribed: true,
        connection: {
          status: 'needs_reauth',
          accountLabel: 'ada@gmail.com',
          connectedAt: '2026-12-07T13:30:00.000Z',
        },
      });
      const forBob = await bob.get('/api/v1/services').expect(200);
      expect(forBob.body).toContainEqual({
        id: 'gmail',
        subscribed: false,
        connection: null,
      });
    });
  });

  describe('DELETE /services/{serviceId}/connection', () => {
    it('revokes at Google, deletes the connection and keeps the subscription', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
      const ada = await signedIn();
      await connect(ada.id);

      await ada.delete('/api/v1/services/gmail/connection').expect(204);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('https://oauth2.googleapis.com/revoke');
      expect((init.body as URLSearchParams).get('token')).toBe('the-refresh');
      const { rows } = await t.db.query('SELECT 1 FROM connections');
      expect(rows).toEqual([]);
      const services = await ada.get('/api/v1/services').expect(200);
      expect(services.body).toContainEqual({
        id: 'gmail',
        subscribed: true,
        connection: null,
      });

      await ada.delete('/api/v1/services/gmail/connection').expect(404);
    });

    it('disconnects even when Google fails to revoke', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 503 }));
      const ada = await signedIn();
      await connect(ada.id);

      await ada.delete('/api/v1/services/gmail/connection').expect(204);
      const { rows } = await t.db.query('SELECT 1 FROM connections');
      expect(rows).toEqual([]);
    });

    it('answers 404 for a service that is unknown or needs no connection', async () => {
      const ada = await signedIn();
      await ada.delete('/api/v1/services/nope/connection').expect(404);
      await ada.delete('/api/v1/services/timer/connection').expect(404);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('POST /services/{serviceId}/connection/authorize', () => {
    it("gives Google's consent page, asking for what Gmail needs", async () => {
      const ada = await signedIn();
      const response = await ada
        .post('/api/v1/services/gmail/connection/authorize', { client: 'web' })
        .expect(200);

      const url = new URL(response.body.authorizationUrl as string);
      expect(url.origin).toBe('https://accounts.google.com');
      expect(url.searchParams.get('scope')?.split(' ')).toEqual([
        'openid',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/gmail.send',
      ]);
      expect(url.searchParams.get('access_type')).toBe('offline');
      const { rows } = await t.db.query(
        'SELECT purpose, provider, service_id, user_id FROM oauth_flows',
      );
      expect(rows).toEqual([
        {
          purpose: 'connect',
          provider: 'google',
          service_id: 'gmail',
          user_id: ada.id,
        },
      ]);
    });

    it('answers 409 for a service that needs no connection, 404 for an unknown one', async () => {
      const ada = await signedIn();
      const refused = await ada
        .post('/api/v1/services/timer/connection/authorize', { client: 'web' })
        .expect(409);
      expect(refused.body).toMatchObject({ code: 'no_auth_needed' });
      await ada
        .post('/api/v1/services/nope/connection/authorize', { client: 'web' })
        .expect(404);
    });
  });

  describe('GET /services/{serviceId}/connection/callback', () => {
    const callback = '/api/v1/services/gmail/connection/callback';

    /** Starts a flow and returns the state Google sends back. */
    async function start(
      client: 'web' | 'mobile',
      user?: Awaited<ReturnType<typeof signedIn>>,
    ) {
      const ada = user ?? (await signedIn());
      const response = await ada
        .post('/api/v1/services/gmail/connection/authorize', { client })
        .expect(200);
      const url = new URL(response.body.authorizationUrl as string);
      return url.searchParams.get('state') ?? '';
    }

    /** Google accepts the code, with every scope Gmail needs. */
    function googleAccepts() {
      fetchMock.mockImplementation(async (url: string) =>
        url === 'https://oauth2.googleapis.com/token'
          ? Response.json({
              access_token: 'the-access',
              refresh_token: 'the-refresh',
              expires_in: 3600,
              scope:
                'openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send',
            })
          : Response.json({ email: 'ada@gmail.com' }),
      );
    }

    it('takes the extra parameters Google adds, and connects', async () => {
      googleAccepts();
      const state = await start('mobile');

      const response = await http()
        .get(callback)
        .query({ code: 'c', state, scope: 'openid', authuser: '0' })
        .expect(302);

      expect(response.headers.location).toBe(
        'area://services?service=gmail&status=connected',
      );
    });

    it('gives the date of the new consent when reconnecting', async () => {
      const ada = await signedIn();
      await connect(ada.id, 'needs_reauth'); // Connected on 2026-12-07.
      googleAccepts();
      const state = await start('web', ada);
      const before = Date.now();

      await http().get(callback).query({ code: 'c', state }).expect(302);

      const response = await ada.get('/api/v1/services').expect(200);
      const gmail = (
        response.body as { id: string; connection: Record<string, string> }[]
      ).find((service) => service.id === 'gmail');
      expect(gmail?.connection.status).toBe('active');
      // The database's clock: a few seconds of margin.
      expect(
        new Date(gmail?.connection.connectedAt ?? 0).getTime(),
      ).toBeGreaterThan(before - 5_000);
    });

    it('redirects instead of failing when a parameter is repeated', async () => {
      const response = await http()
        .get(`${callback}?state=a&state=b&code=c`)
        .expect(302);

      expect(response.headers.location).toBe(
        `${process.env.WEB_URL}/services?service=gmail&error=flow_expired`,
      );
    });

    it('takes a repeated code for no code at all', async () => {
      const state = await start('mobile');

      const response = await http()
        .get(`${callback}?state=${state}&code=a&code=b`)
        .expect(302);

      expect(response.headers.location).toBe(
        'area://services?service=gmail&error=access_denied',
      );
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
});
