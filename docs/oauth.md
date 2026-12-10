# Connecting services with OAuth2

How a user connects a service that needs their account, how the server stores the tokens, and how it keeps them working. Gmail (Google) is the first service connected this way. The HTTP contract is in [api.md, section 7](api.md#7-services-of-the-user).

Code: `server/apps/api/src/services/` and `server/apps/api/src/common/token-cipher.ts`.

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
    API->>DB: oauth_flows: hash(state), user, client, encrypted code_verifier, expires in 10 min
    API-->>Client: {authorizationUrl}
    Client->>Google: open authorizationUrl
    User->>Google: sign in and accept
    Google->>API: GET /services/gmail/connection/callback?code&state
    API->>DB: find and delete the flow by hash(state)
    API->>Google: exchange code + code_verifier for tokens
    API->>Google: read the account email
    API->>DB: connections: encrypted tokens, key_id, expiry, status active; subscriptions
    API-->>Client: 302 to <web>/services?service=gmail&status=connected (or area://…)
```

1. **Authorize** (`POST`, authenticated). The connection belongs to the user of the access token: their id is stored in the `oauth_flows` row.
2. **Consent** at Google. The URL asks for `access_type=offline` (to get a refresh token) and `prompt=consent` (so a new one comes on every consent).
3. **Callback** (`GET`, public: the browser comes from Google without a Bearer token). The `state` finds the flow, and so the user.
   - The flow is deleted in the same query that reads it, so a `state` works once.
   - The granted scopes must include `gmail.readonly` and `gmail.send`: the user can untick them.
   - The redirect only goes to the services page of the client that started (`WEB_URL` or `area://`), never to a URL taken from the request.

| Redirect `error` | When |
|---|---|
| `flow_expired` | Unknown or already used `state`, or more than 10 minutes since authorize |
| `access_denied` | The user refused at Google |
| `missing_scopes` | A required permission was unticked |
| `provider_error` | Google refused the code or failed |

## Security

| Mechanism | Protects against |
|---|---|
| `state`, random, stored as a SHA-256 hash, single use, 10 minutes | A forged callback, and linking a Google account to the wrong user |
| PKCE (`S256`): Google gets the SHA-256 of a random `code_verifier`, the server proves it knows the verifier when it exchanges the code | A stolen authorization code: it is useless without the verifier |
| `code_verifier` encrypted in `oauth_flows.code_verifier_enc` | Reading it from a copy of the database |
| Access and refresh tokens encrypted in `connections` | Using the tokens from a copy of the database |

### Token encryption

`encrypt` and `decrypt` in `common/token-cipher.ts` use **AES-256-GCM** from `node:crypto`.

- The stored value is `iv.tag.ciphertext`, each part in base64.
- The IV is 12 random bytes, new for each value: the same token never gives the same text twice.
- The GCM tag authenticates the value: a modified value, or the wrong key, makes `decrypt` throw instead of returning a wrong token.
- The key is `TOKEN_ENCRYPTION_KEY`, outside the code and the database. The server refuses to start unless it decodes to exactly 32 bytes.
- `key_id` (`k1` today, `TOKEN_KEY_ID`) names the key used for each row, so a new key can be introduced later and old rows re-encrypted.

Tokens are encrypted, not hashed like passwords, because the server must use them again to call Google.

## Refreshing the access token

A Google access token lasts one hour. `ConnectionTokens.getAccessToken(userId, serviceId)` returns a working token, in clear text, for one call. `ServicesModule` exports it for the code that calls the provider.

| Case | Result |
|---|---|
| No connection, or `status` is not `active` | `409 connection_required` |
| Token valid for more than one more minute | The stored token, without calling Google |
| Token expired, or expiring within a minute | Refreshed with the refresh token; the new token is encrypted and stored with its expiry |
| Google answers `invalid_grant` (access revoked by the user, refresh token expired) | Connection set to `needs_reauth`, `409 connection_required` |
| Expired, and no refresh token stored | Connection set to `needs_reauth`, `409 connection_required` |
| Any other Google failure | `502 provider_error`; the connection stays `active`, so a Google outage does not disconnect users |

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

Without these variables the server does not start.

In Testing mode, Google only lets the test users in, shows an "unverified app" warning, and expires refresh tokens after 7 days; the connection then becomes `needs_reauth`. Leaving Testing mode needs Google's verification, because the Gmail scopes are sensitive and restricted.

## Tests

Unit tests replace Google with a fake (`fetch` stub or fake client) and the repositories with fakes, so they need neither network nor database:

- `token-cipher.spec.ts`: round trip, random IV, no clear text, tampered value, wrong key, bad format.
- `google-oauth.client.spec.ts`: refresh and code exchange requests, Google's error code.
- `services.service.spec.ts`: authorize, and every callback outcome above.
- `connection-tokens.spec.ts`: every refresh case above.

## Not covered yet

- Disconnecting (`DELETE /services/{serviceId}/connection`) and listing connections (`GET /services`).
- Other OAuth services: Google is the only provider, and `serviceId` must be `gmail`.
- Deleting expired `oauth_flows` rows that were never used.
