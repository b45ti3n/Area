export const GOOGLE_OAUTH = {
  /** Page where the user signs in and accepts the scopes. */
  authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  /** Exchanges an authorization code, or a refresh token, for an access token. */
  tokenUrl: 'https://oauth2.googleapis.com/token',
  userInfoUrl: 'https://openidconnect.googleapis.com/v1/userinfo',
  scopes: [
    'openid',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/gmail.send',
  ],
} as const;
