import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateToken, hashToken } from '../common/cipher/tokens.js';
import { ApiError } from '../common/errors/api-error.js';
import { decrypt, encrypt, TOKEN_KEY_ID } from '../common/token-cipher.js';
import type { Env } from '../config/env.validation.js';
import { ConnectionsRepository } from './connections.repository.js';
import { GoogleOAuthClient, GoogleOAuthError } from './google/google-oauth.client.js';
import { GOOGLE_OAUTH } from './google/google.oauth.js';
import { OAuthFlowsRepository } from './oauth-flows.repository.js';

/** How long the user has to accept at the provider. */
const FLOW_TTL_MS = 10 * 60 * 1000;

export type OAuthClient = 'web' | 'mobile';

/** Scopes Gmail cannot work without: the user may untick them on Google's page. */
const REQUIRED_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
];

/** What Google adds to the callback URL. */
export interface CallbackQuery {
  code?: string;
  state?: string;
  error?: string;
}

/** Codes sent back to the client in the redirect, see docs/api.md. */
type CallbackError =
  'access_denied' | 'flow_expired' | 'missing_scopes' | 'provider_error';

@Injectable()
export class ServicesService {
  private readonly clientId: string;
  private readonly encryptionKey: Buffer;
  private readonly apiUrl: string;
  private readonly webUrl: string;

  constructor(
    private readonly flows: OAuthFlowsRepository,
    private readonly connections: ConnectionsRepository,
    private readonly google: GoogleOAuthClient,
    config: ConfigService<Env, true>,
  ) {
    this.clientId = config.get('GOOGLE_CLIENT_ID', { infer: true });
    this.encryptionKey = config.get('TOKEN_ENCRYPTION_KEY', { infer: true });
    this.apiUrl = config.get('API_URL', { infer: true });
    this.webUrl = config.get('WEB_URL', { infer: true });
  }

  /**
   * Starts connecting a service for the user: stores an OAuth flow and returns the URL of
   * the provider's consent page.
   */
  async authorize(
    serviceId: string,
    userId: string,
    client: OAuthClient,
  ): Promise<string> {
    if (serviceId !== 'gmail') throw ApiError.notFound();

    // 1. Two random secrets: the state (our ticket) and the PKCE code verifier.
    const state = generateToken();
    const codeVerifier = generateToken();

    // 2. What Google receives instead of the verifier: its SHA-256, in base64url.
    const codeChallenge = createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    // 3. Remember who is connecting what, until the provider sends the user back.
    await this.flows.create({
      stateHash: hashToken(state),
      purpose: 'connect',
      provider: 'google',
      userId,
      client,
      codeVerifierEnc: encrypt(codeVerifier, this.encryptionKey),
      expiresAt: new Date(Date.now() + FLOW_TTL_MS),
    });

    // 4. The consent page of Google, with everything it needs.
    const url = new URL(GOOGLE_OAUTH.authorizationUrl);
    url.searchParams.set('client_id', this.clientId);
    url.searchParams.set('redirect_uri', this.redirectUri(serviceId));
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', GOOGLE_OAUTH.scopes.join(' '));
    url.searchParams.set('state', state);
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('prompt', 'consent');

    // 5. The client opens this page.
    return url.toString();
  }

  /**
   * Finishes connecting the service when Google sends the user back, and returns where to
   * redirect the user: the services page of the client that started, with the result.
   */
  async callback(serviceId: string, query: CallbackQuery): Promise<string> {
    // 1. Find the flow by its state, and delete it: a state works only once.
    const flow = query.state
      ? await this.flows.consume(hashToken(query.state))
      : undefined;
    const client: OAuthClient = flow?.client === 'mobile' ? 'mobile' : 'web';
    const fail = (error: CallbackError) =>
      this.clientRedirect(client, serviceId, { error });

    if (
      !flow ||
      flow.purpose !== 'connect' ||
      flow.provider !== 'google' ||
      serviceId !== 'gmail' ||
      !flow.userId ||
      !flow.codeVerifierEnc ||
      flow.expiresAt.getTime() < Date.now()
    ) {
      return fail('flow_expired');
    }
    // 2. The user refused on Google's page.
    if (query.error || !query.code) return fail('access_denied');

    try {
      // 3. Trade the code and the PKCE verifier for tokens, server to server.
      const codeVerifier = decrypt(flow.codeVerifierEnc, this.encryptionKey);
      const tokens = await this.google.exchangeCode(
        query.code,
        codeVerifier,
        this.redirectUri(serviceId),
      );

      // 4. The user may have unticked some permissions.
      if (!REQUIRED_SCOPES.every((scope) => tokens.scopes.includes(scope))) {
        return fail('missing_scopes');
      }

      // 5. A label to show which account is connected.
      const email = await this.google.fetchEmail(tokens.accessToken);

      // 6. Encrypt the tokens, then save the connection for this user.
      await this.connections.save({
        userId: flow.userId,
        serviceId,
        accountLabel: email,
        accessTokenEnc: encrypt(tokens.accessToken, this.encryptionKey),
        refreshTokenEnc: tokens.refreshToken
          ? encrypt(tokens.refreshToken, this.encryptionKey)
          : undefined,
        keyId: TOKEN_KEY_ID,
        accessExpiresAt: tokens.expiresAt,
      });
    } catch (error) {
      if (error instanceof GoogleOAuthError) return fail('provider_error');
      throw error;
    }

    return this.clientRedirect(client, serviceId, { status: 'connected' });
  }

  /** The services page of the web or mobile client, with the result in the query. */
  private clientRedirect(
    client: OAuthClient,
    serviceId: string,
    result: { status: 'connected' } | { error: CallbackError },
  ): string {
    const base =
      client === 'mobile' ? 'area://services' : `${this.webUrl}/services`;
    const params = new URLSearchParams({ service: serviceId, ...result });
    return `${base}?${params.toString()}`;
  }

  /** Where the provider sends the user back: must match the URI declared at the provider. */
  private redirectUri(serviceId: string): string {
    return `${this.apiUrl}/api/v1/services/${serviceId}/connection/callback`;
  }
}
