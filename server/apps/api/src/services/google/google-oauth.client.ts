import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.validation.js';
import { GOOGLE_OAUTH } from './google.oauth.js';

/** Tokens given by Google, with the absolute time the access token stops working. */
export interface GoogleTokens {
  accessToken: string;
  /** Only given on the first consent, or with `prompt=consent`. */
  refreshToken?: string;
  expiresAt: Date;
  scopes: string[];
}

/** Google refused or failed. `code` is Google's error code, like `invalid_grant`. */
export class GoogleOAuthError extends Error {
  constructor(readonly code: string) {
    super(`Google answered: ${code}`);
    this.name = 'GoogleOAuthError';
  }
}

/** Server-to-server calls to Google's OAuth2 endpoints. Touches no database. */
@Injectable()
export class GoogleOAuthClient {
  private readonly clientId: string;
  private readonly clientSecret: string;

  constructor(config: ConfigService<Env, true>) {
    this.clientId = config.get('GOOGLE_CLIENT_ID', { infer: true });
    this.clientSecret = config.get('GOOGLE_CLIENT_SECRET', { infer: true });
  }

  /** Trades the code of the callback, and the PKCE verifier, for tokens. */
  exchangeCode(
    code: string,
    codeVerifier: string,
    redirectUri: string,
  ): Promise<GoogleTokens> {
    return this.requestTokens({
      grant_type: 'authorization_code',
      code,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri,
    });
  }

  /** Gets a new access token with the refresh token. `invalid_grant` means access was lost. */
  refresh(refreshToken: string): Promise<GoogleTokens> {
    return this.requestTokens({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });
  }

  /** The email address of the account the access token belongs to. */
  async fetchEmail(accessToken: string): Promise<string> {
    const response = await fetch(GOOGLE_OAUTH.userInfoUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new GoogleOAuthError(`http_${response.status}`);
    const body = (await response.json()) as { email?: unknown };
    if (typeof body.email !== 'string') {
      throw new GoogleOAuthError('no_email');
    }
    return body.email;
  }

  private async requestTokens(
    params: Record<string, string>,
  ): Promise<GoogleTokens> {
    const response = await fetch(GOOGLE_OAUTH.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        ...params,
        client_id: this.clientId,
        client_secret: this.clientSecret,
      }),
    });
    const body = (await response.json().catch(() => ({}))) as {
      access_token?: unknown;
      refresh_token?: unknown;
      expires_in?: unknown;
      scope?: unknown;
      error?: unknown;
    };
    if (!response.ok || typeof body.access_token !== 'string') {
      throw new GoogleOAuthError(
        typeof body.error === 'string' ? body.error : `http_${response.status}`,
      );
    }
    const expiresIn = typeof body.expires_in === 'number' ? body.expires_in : 0;
    return {
      accessToken: body.access_token,
      refreshToken:
        typeof body.refresh_token === 'string' ? body.refresh_token : undefined,
      expiresAt: new Date(Date.now() + expiresIn * 1000),
      scopes: typeof body.scope === 'string' ? body.scope.split(' ') : [],
    };
  }
}
