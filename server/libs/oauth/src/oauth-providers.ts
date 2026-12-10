import { Injectable } from '@nestjs/common';
import { GoogleOAuthClient } from './google/google-oauth.client.js';
import type { OAuthProvider } from './oauth-provider.js';

/** Every OAuth provider, by id: the `auth.provider` of a connector points here. */
@Injectable()
export class OAuthProviders {
  private readonly providers: Map<string, OAuthProvider>;

  constructor(google: GoogleOAuthClient) {
    this.providers = new Map([[google.id, google]]);
  }

  get(id: string): OAuthProvider {
    const provider = this.providers.get(id);
    if (!provider) throw new Error(`No OAuth provider ${id}`);
    return provider;
  }
}
