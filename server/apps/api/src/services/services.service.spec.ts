import { hashToken } from '../common/cipher/tokens.js';
import { decrypt } from '../common/token-cipher.js';
import type { Env } from '../config/env.validation.js';
import type { ConnectionsRepository } from './connections.repository.js';
import {
  type GoogleOAuthClient,
  GoogleOAuthError,
} from './google/google-oauth.client.js';
import type {
  OAuthFlow,
  OAuthFlowsRepository,
} from './oauth-flows.repository.js';
import { ServicesService } from './services.service.js';
import { testConfig } from './testing-config.js';

const GMAIL_SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
];

describe('ServicesService', () => {
  const config = testConfig();
  const key = config.get('TOKEN_ENCRYPTION_KEY' as keyof Env) as Buffer;

  let stored: OAuthFlow[];
  let flows: {
    create: ReturnType<typeof vi.fn>;
    consume: ReturnType<typeof vi.fn>;
  };
  let connections: { save: ReturnType<typeof vi.fn> };
  let google: {
    exchangeCode: ReturnType<typeof vi.fn>;
    fetchEmail: ReturnType<typeof vi.fn>;
  };
  let services: ServicesService;

  beforeEach(() => {
    stored = [];
    flows = {
      create: vi.fn(async (flow: OAuthFlow) => {
        stored.push(flow);
      }),
      consume: vi.fn(async (stateHash: string) => {
        const index = stored.findIndex((f) => f.stateHash === stateHash);
        return index === -1 ? undefined : stored.splice(index, 1)[0];
      }),
    };
    connections = { save: vi.fn(async () => undefined) };
    google = {
      exchangeCode: vi.fn(async () => ({
        accessToken: 'access',
        refreshToken: 'refresh',
        expiresAt: new Date(Date.now() + 3600 * 1000),
        scopes: GMAIL_SCOPES,
      })),
      fetchEmail: vi.fn(async () => 'me@example.com'),
    };
    services = new ServicesService(
      flows as unknown as OAuthFlowsRepository,
      connections as unknown as ConnectionsRepository,
      google as unknown as GoogleOAuthClient,
      config,
    );
  });

  /** Starts a flow and returns the state Google would send back. */
  async function start(client: 'web' | 'mobile' = 'web'): Promise<string> {
    const url = new URL(await services.authorize('gmail', 'user-1', client));
    return url.searchParams.get('state') ?? '';
  }

  describe('authorize', () => {
    it('stores a flow for the user and builds the consent URL', async () => {
      const url = new URL(await services.authorize('gmail', 'user-1', 'web'));

      expect(url.origin + url.pathname).toBe(
        'https://accounts.google.com/o/oauth2/v2/auth',
      );
      expect(url.searchParams.get('access_type')).toBe('offline');
      expect(url.searchParams.get('code_challenge_method')).toBe('S256');
      const state = url.searchParams.get('state') ?? '';
      expect(stored).toHaveLength(1);
      expect(stored[0]).toMatchObject({
        stateHash: hashToken(state),
        purpose: 'connect',
        userId: 'user-1',
        client: 'web',
      });
    });

    it('refuses an unknown service', async () => {
      await expect(
        services.authorize('spotify', 'user-1', 'web'),
      ).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('callback', () => {
    it('saves the encrypted tokens for the user who started the flow', async () => {
      const state = await start();

      const redirect = await services.callback('gmail', { code: 'c', state });

      expect(redirect).toBe(
        'http://web.test/services?service=gmail&status=connected',
      );
      const [verifierSent] = google.exchangeCode.mock.calls[0] as [
        string,
        string,
      ];
      expect(verifierSent).toBe('c');
      const saved = connections.save.mock.calls[0]?.[0] as {
        userId: string;
        accountLabel: string;
        accessTokenEnc: string;
        refreshTokenEnc: string;
        keyId: string;
      };
      expect(saved.userId).toBe('user-1');
      expect(saved.accountLabel).toBe('me@example.com');
      expect(saved.keyId).toBe('k1');
      expect(saved.accessTokenEnc).not.toContain('access');
      expect(decrypt(saved.accessTokenEnc, key)).toBe('access');
      expect(decrypt(saved.refreshTokenEnc, key)).toBe('refresh');
    });

    it('sends the PKCE verifier matching the challenge', async () => {
      const url = new URL(await services.authorize('gmail', 'user-1', 'web'));
      const state = url.searchParams.get('state') ?? '';

      await services.callback('gmail', { code: 'c', state });

      const verifier = (google.exchangeCode.mock.calls[0] as string[])[1] ?? '';
      const { createHash } = await import('node:crypto');
      expect(createHash('sha256').update(verifier).digest('base64url')).toBe(
        url.searchParams.get('code_challenge'),
      );
    });

    it('redirects the mobile client to the app', async () => {
      const state = await start('mobile');
      await expect(
        services.callback('gmail', { code: 'c', state }),
      ).resolves.toBe('area://services?service=gmail&status=connected');
    });

    it('answers flow_expired for an unknown state, and for a state used twice', async () => {
      await expect(
        services.callback('gmail', { code: 'c', state: 'made-up' }),
      ).resolves.toContain('error=flow_expired');

      const state = await start();
      await services.callback('gmail', { code: 'c', state });
      await expect(
        services.callback('gmail', { code: 'c', state }),
      ).resolves.toContain('error=flow_expired');
      expect(connections.save).toHaveBeenCalledTimes(1);
    });

    it('answers flow_expired after 10 minutes', async () => {
      const state = await start();
      const flow = stored[0];
      if (flow) flow.expiresAt = new Date(Date.now() - 1000);

      await expect(
        services.callback('gmail', { code: 'c', state }),
      ).resolves.toContain('error=flow_expired');
      expect(google.exchangeCode).not.toHaveBeenCalled();
    });

    it('answers access_denied when the user refuses at Google', async () => {
      const state = await start();
      await expect(
        services.callback('gmail', { error: 'access_denied', state }),
      ).resolves.toContain('error=access_denied');
      expect(connections.save).not.toHaveBeenCalled();
    });

    it('answers missing_scopes when a Gmail permission was unticked', async () => {
      google.exchangeCode.mockResolvedValueOnce({
        accessToken: 'access',
        expiresAt: new Date(),
        scopes: ['openid', 'https://www.googleapis.com/auth/gmail.readonly'],
      });
      const state = await start();

      await expect(
        services.callback('gmail', { code: 'c', state }),
      ).resolves.toContain('error=missing_scopes');
      expect(connections.save).not.toHaveBeenCalled();
    });

    it('answers provider_error when Google refuses the code', async () => {
      google.exchangeCode.mockRejectedValueOnce(
        new GoogleOAuthError('invalid_grant'),
      );
      const state = await start();

      await expect(
        services.callback('gmail', { code: 'c', state }),
      ).resolves.toContain('error=provider_error');
      expect(connections.save).not.toHaveBeenCalled();
    });
  });
});
