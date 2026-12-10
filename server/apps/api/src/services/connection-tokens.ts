import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiError } from '../common/errors/api-error.js';
import { decrypt, encrypt, TOKEN_KEY_ID } from '../common/token-cipher.js';
import type { Env } from '../config/env.validation.js';
import { ConnectionsRepository } from './connections.repository.js';
import { GoogleOAuthClient, GoogleOAuthError } from './google/google-oauth.client.js';

/** Refresh a bit before the real expiry, so the token does not expire during the call. */
const EXPIRY_MARGIN_MS = 60 * 1000;

/** Gives a working access token for a connected service, refreshing it when needed. */
@Injectable()
export class ConnectionTokens {
  private readonly encryptionKey: Buffer;

  constructor(
    private readonly connections: ConnectionsRepository,
    private readonly google: GoogleOAuthClient,
    config: ConfigService<Env, true>,
  ) {
    this.encryptionKey = config.get('TOKEN_ENCRYPTION_KEY', { infer: true });
  }

  /**
   * The access token of the user's connection to the service, in clear text, for one call.
   * Throws 409 `connection_required` when the service is not connected or needs a new
   * consent, and 502 `provider_error` when Google fails for another reason.
   */
  async getAccessToken(userId: string, serviceId: string): Promise<string> {
    const connection = await this.connections.find(userId, serviceId);
    if (!connection || connection.status !== 'active') {
      throw connectionRequired();
    }

    // 1. Still valid: no call to Google.
    const expiresAt = connection.accessExpiresAt?.getTime() ?? 0;
    if (expiresAt > Date.now() + EXPIRY_MARGIN_MS) {
      return decrypt(connection.accessTokenEnc, this.encryptionKey);
    }

    // 2. Expired and nothing to refresh it with: the user must connect again.
    if (!connection.refreshTokenEnc) {
      await this.connections.markNeedsReauth(connection.id);
      throw connectionRequired();
    }

    // 3. Ask Google for a new access token.
    try {
      const tokens = await this.google.refresh(
        decrypt(connection.refreshTokenEnc, this.encryptionKey),
      );
      await this.connections.updateTokens(connection.id, {
        accessTokenEnc: encrypt(tokens.accessToken, this.encryptionKey),
        refreshTokenEnc: tokens.refreshToken
          ? encrypt(tokens.refreshToken, this.encryptionKey)
          : undefined,
        keyId: TOKEN_KEY_ID,
        accessExpiresAt: tokens.expiresAt,
      });
      return tokens.accessToken;
    } catch (error) {
      if (!(error instanceof GoogleOAuthError)) throw error;
      // 4. Access revoked or refresh token expired: ask the user to connect again.
      if (error.code === 'invalid_grant') {
        await this.connections.markNeedsReauth(connection.id);
        throw connectionRequired();
      }
      // 5. Google failed for another reason (down, overloaded): try again later.
      throw new ApiError(502, 'provider_error', 'The provider failed');
    }
  }
}

function connectionRequired(): ApiError {
  return new ApiError(
    409,
    'connection_required',
    'The service is not connected, or needs a new consent',
  );
}
