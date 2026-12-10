# Connecting services with OAuth2

How a user connects a service that needs their account, how the server stores the tokens, and how it keeps them working. Gmail (Google) is the first service connected this way. The HTTP contract is in [api.md, section 7](api.md#7-services-of-the-user).

Code:
- `server/apps/api/src/services/`: the routes (`GET /services`, authorize, callback, disconnect) and the `oauth_flows`.
- `server/libs/oauth/` (`@app/oauth`), shared by the API and the worker: the providers, the stored connections, `ConnectionTokens`, and the token cipher.

## Which provider, which scopes

Nothing in the routes names a service. For `{serviceId}`:

1. The **catalogue** says whether the service needs a connection (`auth.type = oauth2`). An unknown service is `404`; one with `auth.type = none` is `409 no_auth_needed`.
2. The service's **connector** says who issues the tokens and which scopes its REActions need (`auth: { provider: 'google', scopes: [...] }`, see [connectors.md](connectors.md#contract)).
3. The **provider** (`OAuthProviders.get(provider)`, `GoogleOAuthClient` today) builds the consent URL, exchanges the code, refreshes, reads an account label and revokes. It adds its own identity scopes (`openid`, `userinfo.email` for Google) to read the label.

So connecting another Google service is a connector with `auth`, and a catalogue entry. Another provider (GitHub…) is a class implementing `OAuthProvider`, added to `OAuthProviders`.

## Flow

```mermaid
sequenceDiagram
    actor User
    participant Client as Web or mobile client
    participant API
    participant DB as PostgreSQL
    participant Google

    User->>Client: Connect Gmail
    Client->>API: POST /services/gmail/connection/authorize {client} (Bearer)
    API->>DB: oauth_flows: hash(state), service, user, client, encrypted code_verifier, expires in 10 min
    API-->>Client: {authorizationUrl}
    Client->>Google: open authorizationUrl
    User->>Google: sign in and accept
    Google->>API: GET /services/gmail/connection/callback?code&state
    API->>DB: find and delete the flow by hash(state)
    API->>Google: exchange code + code_verifier for tokens
    API->>Google: read the account email
    API->>DB: connections: encrypted tokens, key_id, expiry, status active, connected_at now; subscriptions
    API-->>Client: 302 to <web>/services?service=gmail&status=connected (or area://…)
```

1. **Authorize** (`POST`, authenticated). The connection belongs to the user of the access token: their id is stored in the `oauth_flows` row.
2. **Consent** at Google. The URL asks for `access_type=offline` (to get a refresh token) and `prompt=consent` (so a new one comes on every consent).
3. **Callback** (`GET`, public: the browser comes from Google without a Bearer token). The `state` finds the flow, and so the user.
   - The flow is deleted in the same query that reads it, so a `state` works once.
   - The flow must have been started for this service (`oauth_flows.service_id`), at its provider. Another service of the same provider gets `flow_expired`: its consent doesn't cover this one.
   - The granted scopes must include the connector's scopes (`gmail.readonly` and `gmail.send` for Gmail): the user can untick them.
   - The redirect only goes to the services page of the client that started (`WEB_URL` or `area://`), never to a URL taken from the request.

| Redirect `error` | When |
|---|---|
| `flow_expired` | Unknown or already used `state`, or more than 10 minutes since authorize |
| `access_denied` | The user refused at Google |
| `missing_scopes` | A required permission was unticked |
| `provider_error` | Google refused the code, failed, could not be reached, or didn't answer within 10 seconds |
| `internal_error` | Anything else (the database, a bug): the error is logged, the user still lands back on the client |

## Security

| Mechanism | Protects against |
|---|---|
| `state`, random, stored as a SHA-256 hash, single use, 10 minutes | A forged callback, and linking a Google account to the wrong user |
| PKCE (`S256`): Google gets the SHA-256 of a random `code_verifier`, the server proves it knows the verifier when it exchanges the code | A stolen authorization code: it is useless without the verifier |
| `code_verifier` encrypted in `oauth_flows.code_verifier_enc` | Reading it from a copy of the database |
| Access and refresh tokens encrypted in `connections` | Using the tokens from a copy of the database |

### Token encryption

`encrypt` and `decrypt` in `libs/oauth/src/token-cipher.ts` use **AES-256-GCM** from `node:crypto`.

- The stored value is `iv.tag.ciphertext`, each part in base64.
- The IV is 12 random bytes, new for each value: the same token never gives the same text twice.
- The GCM tag authenticates the value: a modified value, or the wrong key, makes `decrypt` throw instead of returning a wrong token.
- The key is `TOKEN_ENCRYPTION_KEY`, outside the code and the database. The server refuses to start unless it decodes to exactly 32 bytes.
- `key_id` (`k1` today, `TOKEN_KEY_ID`) names the key used for each row, so a new key can be introduced later and old rows re-encrypted.

Tokens are encrypted, not hashed like passwords, because the server must use them again to call Google.

## Refreshing the access token

A Google access token lasts one hour. `ConnectionTokens.getAccessToken(userId, serviceId)` returns a working token, in clear text, for one call. `OAuthModule` exports it; the worker gives it to the connectors of OAuth services when it runs their nodes. It throws plain errors, with no HTTP status: a route that uses it maps them.

| Case | Result |
|---|---|
| No connection, or `status` is not `active` | `ConnectionRequiredError` (`409 connection_required` in a route) |
| Token valid for more than one more minute | The stored token, without calling Google |
| Token expired, or expiring within a minute | Refreshed with the refresh token; the new token is encrypted and stored with its expiry |
| Google answers `invalid_grant` (access revoked by the user, refresh token expired) | Connection set to `needs_reauth`, `ConnectionRequiredError` |
| Expired, and no refresh token stored | Connection set to `needs_reauth`, `ConnectionRequiredError` |
| Any other Google failure, including Google unreachable or not answering within 10 seconds | `ProviderUnavailableError` (`502 provider_error` in a route); the connection stays `active`, so a Google outage does not disconnect users |

Storing a refreshed token and setting `needs_reauth` only happen if the connection still holds the access token that was read. If the user connected again while Google was answering, the new consent stays as it is. The refreshed token is still used for that one call, but it isn't stored, and the old refresh token's `invalid_grant` doesn't disconnect the new consent. The stored `access_token_enc` serves as the version: AES-GCM with a random IV never gives the same value twice, so every consent and every refresh changes it.

## Disconnecting

`DELETE /services/{serviceId}/connection` deletes the connection, then asks the provider to revoke the grant (the refresh token, or the access token when there is none; for Google, `POST https://oauth2.googleapis.com/revoke`). Revoking is best effort: when the provider fails, the failure is logged and the user is still disconnected, since AREA no longer has the tokens. The subscription stays, with no connection, and the workflows that use the service are blocked until it is connected again.

## Setting up Google

One Google Cloud project serves the whole team. To create it:

1. In [Google Cloud Console](https://console.cloud.google.com), create a project and enable the **Gmail API** (the account needs two-step verification).
2. In **Google Auth Platform**:
   - **Branding / Audience**: external app, in **Testing**; add every tester's Gmail address in **Test users**.
   - **Data access**: `openid`, `.../auth/userinfo.email`, `.../auth/gmail.readonly`, `.../auth/gmail.send`.
   - **Clients**: create a **Web application** client with the redirect URI `http://localhost:8080/api/v1/services/gmail/connection/callback`.
3. Fill the `.env` at the root of the repository:

| Variable | Value |
|---|---|
| `TOKEN_ENCRYPTION_KEY` | `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the client created in step 2. Share them privately, never in the repository |
| `API_URL` | Public origin of the API, `http://localhost:${API_PORT}` in `.env.example` (`http://localhost:8080`). The redirect URI declared at Google must be `<API_URL>/api/v1/services/gmail/connection/callback` |

Without these variables neither the API nor the worker starts: the worker needs them to decrypt and refresh the tokens.

In Testing mode, Google only lets the test users in, shows an "unverified app" warning, and expires refresh tokens after 7 days; the connection then becomes `needs_reauth`. Leaving Testing mode needs Google's verification, because the Gmail scopes are sensitive and restricted.

## Tests

Unit tests replace Google with a fake (`fetch` stub or fake client) and the repositories with fakes, so they need neither network nor database:

- `token-cipher.spec.ts`: round trip, random IV, no clear text, tampered value, wrong key, bad format.
- `google-oauth.client.spec.ts`: consent URL, refresh and code exchange requests, account email, revoke, Google's error code.
- `services.service.spec.ts`: authorize, every callback outcome above, the services list, and disconnecting.
- `apps/api/test/services.e2e-spec.ts`: the routes on the test database, with Google's revoke endpoint replaced.
- `connection-tokens.spec.ts`: every refresh case above.

## Not covered yet

- Other providers: Google is the only one.
- Deleting expired `oauth_flows` rows that were never used.
