export const DISCORD_OAUTH = {
  /** Page where the user signs in, accepts the scopes and picks a server for the bot. */
  authorizationUrl: 'https://discord.com/oauth2/authorize',
  /** Exchanges an authorization code, or a refresh token, for an access token. */
  tokenUrl: 'https://discord.com/api/oauth2/token',
  /** Forgets a grant: revoking one token revokes every token of the authorization. */
  revokeUrl: 'https://discord.com/api/oauth2/token/revoke',
  userUrl: 'https://discord.com/api/v10/users/@me',
  /** How long a call to Discord may take before it counts as a failure. */
  timeoutMs: 10_000,
  /** Asked for with every service, to read the account's name. */
  identityScopes: ['identify'],
  /**
   * Add the bot to a server, with its slash commands. Asked for on the consent page, but
   * never part of the token's `scope`: Discord leaves them out of the answer.
   */
  installScopes: ['bot', 'applications.commands'],
} as const;
