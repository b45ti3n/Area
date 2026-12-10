import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateToken, hashToken } from '../auth/crypto/tokens.js';
import { ApiError } from '../common/api-error.js';
import { encrypt } from '../common/token-cipher.js';
import type { Env } from '../config/env.js';
import { GOOGLE_OAUTH } from './google.oauth.js';
import { OAuthFlowsRepository } from './oauth-flows.repository.js';

/** How long the user has to accept at the provider. */
const FLOW_TTL_MS = 10 * 60 * 1000;

export type OAuthClient = 'web' | 'mobile';

@Injectable()
export class ServicesService {
  private readonly clientId: string;
  private readonly encryptionKey: Buffer;
  private readonly apiUrl: string;

  constructor(
    private readonly flows: OAuthFlowsRepository,
    config: ConfigService<Env, true>,
  ) {
    this.clientId = config.get('GOOGLE_CLIENT_ID', { infer: true });
    this.encryptionKey = config.get('TOKEN_ENCRYPTION_KEY', { infer: true });
    this.apiUrl = config.get('API_URL', { infer: true });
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

  /** Where the provider sends the user back: must match the URI declared at the provider. */
  private redirectUri(serviceId: string): string {
    return `${this.apiUrl}/api/v1/services/${serviceId}/connection/callback`;
  }
}
