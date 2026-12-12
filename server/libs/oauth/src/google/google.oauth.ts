export const GOOGLE_OAUTH = {
  /** Page where the user signs in and accepts the scopes. */
  authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  /** Exchanges an authorization code, or a refresh token, for an access token. */
  tokenUrl: 'https://oauth2.googleapis.com/token',
  /** Forgets a grant: either of its tokens works. */
  revokeUrl: 'https://oauth2.googleapis.com/revoke',
  userInfoUrl: 'https://openidconnect.googleapis.com/v1/userinfo',
  /** How long a call to Google may take before it counts as a failure. */
  timeoutMs: 10_000,
  /** Asked for with every service, to read the account's email. */
  identityScopes: ['openid', 'https://www.googleapis.com/auth/userinfo.email'],
} as const;
