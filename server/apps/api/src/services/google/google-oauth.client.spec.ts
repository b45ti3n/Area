import { GoogleOAuthClient, GoogleOAuthError } from './google-oauth.client.js';
import { testConfig } from '../testing-config.js';

function answer(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('GoogleOAuthClient', () => {
  const google = new GoogleOAuthClient(testConfig());
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('refreshes with the refresh token and the client credentials', async () => {
    fetchMock.mockResolvedValue(
      answer(200, { access_token: 'new', expires_in: 3600, scope: 'a b' }),
    );

    const tokens = await google.refresh('the-refresh');

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://oauth2.googleapis.com/token');
    const sent = init.body as URLSearchParams;
    expect(sent.get('grant_type')).toBe('refresh_token');
    expect(sent.get('refresh_token')).toBe('the-refresh');
    expect(sent.get('client_secret')).toBe('client-secret');
    expect(tokens.accessToken).toBe('new');
    expect(tokens.refreshToken).toBeUndefined();
    expect(tokens.scopes).toEqual(['a', 'b']);
    expect(tokens.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('exchanges a code with the PKCE verifier', async () => {
    fetchMock.mockResolvedValue(
      answer(200, { access_token: 'a', refresh_token: 'r', expires_in: 3600 }),
    );

    const tokens = await google.exchangeCode(
      'the-code',
      'the-verifier',
      'http://cb',
    );

    const sent = (fetchMock.mock.calls[0] as [string, RequestInit])[1]
      .body as URLSearchParams;
    expect(sent.get('grant_type')).toBe('authorization_code');
    expect(sent.get('code_verifier')).toBe('the-verifier');
    expect(sent.get('redirect_uri')).toBe('http://cb');
    expect(tokens.refreshToken).toBe('r');
  });

  it("throws Google's error code when it refuses", async () => {
    fetchMock.mockResolvedValue(answer(400, { error: 'invalid_grant' }));

    const refused = google.refresh('revoked');
    await expect(refused).rejects.toBeInstanceOf(GoogleOAuthError);
    await expect(refused).rejects.toMatchObject({ code: 'invalid_grant' });
  });

  it('throws when Google answers without JSON', async () => {
    fetchMock.mockResolvedValue(
      new Response('Service Unavailable', { status: 503 }),
    );

    await expect(google.refresh('r')).rejects.toMatchObject({
      code: 'http_503',
    });
  });
});
