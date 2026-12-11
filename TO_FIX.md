# Server review: to fix

Temporary file. A review of `server/` against `docs/`, the root README, `.env.example` and `docker-compose.yml`. Delete it once everything is fixed or moved to issues.

Paths are relative to `server/` unless they start with `docs/` or are root files. In each section, items are ordered by importance.

## 1. Bugs

- [x] **B1. A timed-out reaction keeps running.** `libs/engine/src/workflow-executor.ts:148` (`withTimeout`). The 30 s timeout uses `Promise.race` and never cancels the reaction's `fetch`.
  - Result: a slow Gmail send is marked `failed: Timed out after 30s`, but the email still goes out a few seconds later. The run history says something that didn't happen.
  - Fix: put an `AbortSignal.timeout(ms)` in `ReactionContext` and have connectors pass it to `fetch`. This also replaces `withTimeout` and `formatDuration`.
- [x] **B2. Condition `equals` depends on key order.** `libs/engine/src/condition-evaluator.ts:137`. Objects are compared with `JSON.stringify`.
  - Result: `{a:1,b:2}` does not equal `{b:2,a:1}`, while api.md says objects are "compared by value".
  - Fix: `isDeepStrictEqual` from `node:util` (already used in `workflows.repository.ts`).
- [x] **B3. The OAuth callback can answer a raw 500.** `apps/api/src/services/services.service.ts:208-211` only catches `OAuthProviderError`. A network failure (`fetch` throws `TypeError: fetch failed`), a DB error or a decrypt error becomes a `500` JSON.
  - Result: the user's browser lands on the API URL with a raw problem+json instead of `<web>/services?error=provider_error`.
  - Same gap in `libs/oauth/src/connection-tokens.ts:69`: oauth.md says "any other Google failure → `ProviderUnavailableError`", but a network error escapes as-is.
- [x] **B4. The callback query has no schema.** `apps/api/src/services/services.controller.ts:83`: `@Query() query: CallbackQuery`.
  - Result: `?state=a&state=b` makes `query.state` an array, `hashToken(array)` throws, and the API returns a `500`.
  - Fix: give it a Zod schema like every other input.
- [x] **B5. An OAuth flow is not bound to its service.** `services.service.ts:161-172` and the `oauth_flows` schema. The flow is checked against the **provider** only. api.md §7 says "check `purpose='connect'` **and the service**", but `oauth_flows` has no `service_id`.
  - Result: once a second Google service exists, a flow started for one can be completed on the other's callback.
- [x] **B6. `connectedAt` keeps the first connection date.** `libs/oauth/src/connections.repository.ts:44-52`. Reconnecting upserts the row but leaves `createdAt` unchanged, and `GET /services` returns it as `connectedAt`.
- [x] **B7. Sessions die after 15 minutes.** `auth.controller.ts`, `auth.service.ts:139-150`. Login creates refresh tokens, but `/auth/refresh` and `/auth/logout` don't exist, even though both are marked MVP in api.md.
  - Result: every client is signed out after 15 minutes. `refresh_tokens` rows pile up and are never used or cleaned.
- [x] **B8. No rate limiting.** api.md §1 promises per-IP and per-email limits on `/auth`. None exist.
  - Result: `/auth/register` sends an email to any address on every call (verification or "account exists"), so it can be used to mail-bomb people. `/auth/login` can be brute-forced.
  - Fix: `@nestjs/throttler` covers both.
- [x] **B9. Shutdown keeps claiming runs.** `apps/worker/src/runs/run-executor.ts:68`. `beforeApplicationShutdown` waits for runs in flight, but `@Interval` keeps claiming new ones until `onApplicationShutdown`.
  - Result: shutdown can drag on while the worker keeps picking up runs.
  - Fix: a `stopping` flag checked in `claimAvailable`.
- [x] **B10. Unmapped 4xx statuses get the wrong code.** `apps/api/src/common/filters/problem-details.filter.ts:62`. Any 4xx status not in the table (409, 406, 410…) falls back to `CODE_BY_STATUS[400]`.
  - Result: `status: 409, code: "bad_request", title: "Request is not valid"`. The status and the code disagree.
- [x] **B11. Rare race between a refresh and a reconnect.** `libs/oauth/src/connection-tokens.ts:72`. A run refreshing with the old refresh token gets `invalid_grant` and calls `markNeedsReauth(connection.id)` just after the user reconnected (the upsert keeps the same `id`).
  - Result: a connection the user just fixed is flagged `needs_reauth` again.
  - Fix: match on the refresh token, or on an `updated_at`, in the `WHERE`.

## 2. Docs that don't match the code

- [ ] **`server/README.md`** is still the Nest starter, with Mau and Observe ads. It lists `pnpm run start`, `start:dev` and `start:prod`, which don't exist; the scripts are `dev:api`, `dev:worker`, `start:api` and `start:worker`.
- [ ] **`server/AGENTS.md`** says `npm test` / `npm run test:e2e`, but the project uses pnpm. It also says "each feature is a folder under `src/modules/`", and `src/services/` breaks that rule.
- [x] **api.md, header:** "The OpenAPI description … must match it; when they disagree, a test fails." There is no such test. No route has `@ApiProperty` or DTO classes, so `/api/docs-json` has no request or response schemas.
- [ ] **api.md, features described but not built:**
  - catalogue `Accept-Language` and `ETag` / `304`;
  - `traceId` on 500 errors;
  - rate limits;
  - `/api/health/live` and `/api/health/ready`. The Dockerfile health check uses `/api/docs-json` instead, and the worker's health check hits the "Hello World" controller.
- [ ] **api.md §2 doesn't say which routes are built.** worker.md lists `/runs` as "not covered yet", but refresh and logout aren't listed as missing anywhere. Add a "Status" column to the routes table.
- [ ] **api.md §11 is out of date:**
  - `users.email_verified_at` is already done;
  - the planned table `email_tokens` exists as `email_verification_tokens`;
  - it says data-model.md's "No email confirmation" line "goes away once…". The feature is built and the line is still there.
- [ ] **data-model.md:**
  - "workflows.definition, **nodes in execution order**" is wrong: it's a graph with edges;
  - "Known limits: No email confirmation at registration" is outdated (the same doc describes how confirmation works);
  - the `connections.status` CHECK still allows `'revoked'`, which api.md says to drop.
- [ ] **api.md §9, "Tokens and secrets never appear in `input`":** a Discord webhook URL is a credential (anyone who has it can post), and it is stored in clear in `node_runs.input` and `workflows.definition`.
- [ ] **api.md §9 example** shows `"Discord answered 403: missing access"`. The code only produces `Discord answered 403`.
- [ ] **Root README, "Getting started":** it says to set only `POSTGRES_PASSWORD` and `JWT_SECRET`. Compose also requires `TOKEN_ENCRYPTION_KEY`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (`:?` syntax), so `docker compose up` fails. Also, "Public API: TODO" even though `/api/docs` exists.
- [ ] **`.env.example` vs compose:** `.env.example` has `VITE_API_BASE_URL=…/api/v1`, but the compose default for the `web` build arg has no `/api/v1`.
- [ ] **oauth.md** says `key_id` makes key rotation possible. `decrypt()` never reads `key_id`, so rotation isn't actually possible yet.

## 3. Design issues

- [ ] **Subscriptions are half built.** `PUT` and `DELETE /services/{id}/subscription` don't exist, so `subscribed` can never be `true` for timer or Discord. `blockedBy` ignores subscriptions anyway. Either build the routes or drop the concept and the table. Right now it's a table that only mirrors `connections`.
- [ ] **The trigger poller** (`apps/worker/src/triggers/trigger-poller.ts:72-101`):
  - keeps a DB transaction open while it calls the connector's poller;
  - has no timeout;
  - polls workflows one after another.

  Today only the in-process timer polls, so nothing breaks yet. The first HTTP poller (Gmail `new_email`) that hangs would stop **every** trigger, because rounds are skipped while one is still busy, and it would also hold a pool connection.
- [ ] **`ActionPoller` gets no `accessToken`.** The contract can't support an OAuth trigger such as Gmail `new_email` without a change.
- [ ] **Blocked workflows keep polling** and create a failed run every interval, forever (documented, but noisy). The worker could skip them if the catalogue lived in a lib it can import (see §6).
- [x] **Nothing ever cleans up** `hook_events` (there's even a `created_at` index ready for it), expired `oauth_flows`, `refresh_tokens`, or used email tokens.
- [ ] **Validation runs twice with two engines.** Params are checked with ajv against the catalogue JSON Schema when a workflow is saved. At run time, each connector checks them again by hand (Discord, Gmail) or with Zod (timer). The rules are written twice and can drift: the `HH:MM` regex is in both `catalog.data.ts:41` and `timer.connector.ts:32`.
- [ ] **One redirect URI per service** (`/services/gmail/connection/callback`). Every new Google service means registering a new URI at Google. A single `/services/connection/callback` route, with the `serviceId` stored in `oauth_flows`, removes that and fixes B5.
- [x] **The Docker health check runs on Swagger generation.** The Dockerfile health check calls `/api/docs-json`. (Swagger builds the document once and caches it, but every check still serializes the whole document, and turning Swagger off would make the API unhealthy.) Now `/api/health/live`, as api.md specifies; `/ready` still to build.
- [x] **Unused dependencies and files:** `nestjs-pino`, `pino` and `pino-http` are never imported. `tsconfig.build.json` points at a `./src` that doesn't exist.

## 4. Code that can be shorter or simpler

| Done | Where | Now | Simpler |
|---|---|---|---|
| [ ] | `apps/api/src/common/schemas/string-length.ts:4-13` | A 10-line surrogate-pair loop | `[...value].length` counts code points |
| [x] | `libs/engine/src/condition-evaluator.ts:137-147` | Hand-written `equals` | `isDeepStrictEqual(a, b)` (also fixes B2) |
| [x] | `libs/engine/src/workflow-executor.ts:200-220` | `withTimeout` and `formatDuration` | Replaced by an `AbortController` with the reason, and `untilAborted` (B1). A timer, not `AbortSignal.timeout()`, so the existing timing tests keep working |
| [ ] | `apps/api/src/modules/workflows/workflows.service.ts:45,126,177,186` | `UUID.test(id)` repeated 3 times | A param pipe (`@Param('workflowId', UuidOr404Pipe)`), so the service never checks it |
| [ ] | `libs/oauth/src/connections.repository.ts:42,55` | `id: randomUUID()` and an `if (!connection) throw` that can't happen | `.defaultRandom()` on `connections.id`, like every other table |
| [ ] | `libs/oauth/src/connections.repository.ts:143` | `refreshTokenEnc ?? sql\`${col}\`` | `...(tokens.refreshTokenEnc && { refreshTokenEnc })` |
| [x] | `apps/api/src/modules/auth/auth.service.ts` `SignedIn.expiresIn` | The service returns it, the controller ignores it and uses the constant again | Return it from the service and use it, or drop it |
| [ ] | `apps/worker/src/worker.controller.ts`, `worker.service.ts` | "Hello World" boilerplate used as a health check | One `HealthController` returning `{ status: 'ok' }` |
| [ ] | `apps/api/src/modules/users/users.repository.ts:57,114` (`as Locale` casts) | `text('locale')` with a cast on read | `text('locale', { enum: ['en','fr'] })` gives a typed column. The same works for every `status` and `client` column |
| [ ] | `libs/oauth/src/oauth.env.ts:21-23` | Builds a schema only to infer a type | Fine as is, or just `z.infer<z.ZodObject<typeof oauthEnvShape>>` |

## 5. What to abstract or turn into a shared helper

- [ ] **The connector declares its own catalogue entry.** Use `defineReaction({ params: zodSchema, outputs: zodSchema, run })` and generate the catalogue JSON Schema with `z.toJSONSchema()`. This removes:
  - most of `catalog.data.ts`;
  - the hand-written `toWebhookUrl`, `toContent`, `toMessageId`, `toHeaderValue` and `toBody` checks;
  - duplicated constants (days, timezone, `MIN/MAX_INTERVAL`);
  - most of `catalog-connectors.spec.ts`.

  All connectors would validate params the same way (today: Zod for the timer, hand-written checks for Discord and Gmail).
- [ ] **The condition operators** are listed in both `catalog.data.ts:229` and `condition-evaluator.ts:11`, kept in sync by a test. Define them once in the engine, with `operands`, and have the catalogue import them.
- [ ] **A `TokenCipher` injectable** that holds the key and `TOKEN_KEY_ID`. Today `encryptionKey` is read from config, then passed to `encrypt`/`decrypt` along with `TOKEN_KEY_ID`, in both `ServicesService` and `ConnectionTokens`.
- [ ] **"serviceId → OAuth provider + scopes" is resolved twice:** `ServicesService.oauthServiceOf` and `ConnectionTokens.providerOf`. Put it in one method, for example `OAuthProviders.forService(serviceId)`.
- [ ] **`CatalogService` should offer lookups** (`service(id)`, `needsConnection(id)`). Today `WorkflowsService` builds its own `Map` and `ServicesService` does a linear `.find()`.
- [ ] **Shared enums and schemas:**
  - `'web' | 'mobile'` is defined 5 times: `login.dto.ts:8`, `services.schemas.ts:5`, `refresh-tokens.repository.ts:4` (`Client`), `services.service.ts:24` (`OAuthClient`), and the DB CHECKs;
  - `Locale` is defined twice (`register.dto.ts:9`, `users.repository.ts:12`).

  Export `clientSchema` and `localeSchema` once.
- [ ] **API errors:** only `unauthenticated()` and `notFound()` are factories. Every other error (`version_conflict`, `connection_required`, `no_auth_needed`, `invalid_token`…) is an inline `new ApiError(409, '…', '…')`. One `ApiErrors` object would keep every code in one place, matching the api.md tables.
- [ ] **Swagger:** `@ApiResponse({ status: 401, … })` and `@ApiBearerAuth()` are repeated on each controller. Set bearer auth globally in `DocumentBuilder`, and write one `@ApiProblem(status, ...codes)` decorator with `applyDecorators`.
- [ ] **Duplicated app setup:** both apps have the same `ConfigModule.forRoot({...})` + `DatabaseModule.forRootAsync(...)` block, and the same `DATABASE_URL` schema. Move a `coreModules(validateEnv)` helper and a `databaseUrlSchema` into `libs/shared`.
- [ ] **Small helpers to move:**
  - `isForeignKeyViolation` (`workflows.service.ts:240`) is generic: put it in `libs/database`;
  - `toFieldErrors` and `toPointer` live in the pipe file, but the workflow validator imports them too: move them to `common/errors/`;
  - `hashToken`, `generateToken` and the PKCE `createHash` used by `services/` belong in `libs/oauth` or `libs/shared`.
- [ ] **Test config helpers:** `testConfig()` (`apps/api/src/services/testing-config.ts`) and `testOAuthConfig()` (`libs/oauth/src/testing-config.ts`) are the same helper. Write one generic `fakeConfig<T>(values)`.
- [ ] **Mail templates:** both have the same `TEXT[locale]` shape. A small `localized(TEXT, locale)` helper, or a base class, would do.

## 6. Folder and file layout

- [ ] **Move `apps/api/src/services/` to `apps/api/src/modules/services/`**, as AGENTS.md says.
- [ ] **DTO naming is different in each module:**
  - `auth/dto/login.dto.ts` (+ `email.schema.ts`);
  - `workflows/dto/*.dto.ts` (+ `workflow-fields.schema.ts`);
  - `services/services.schemas.ts`.

  Pick one, for example `dto/<name>.dto.ts` everywhere.
- [ ] **Repositories are placed three different ways:** in `auth/repositories/`, at the module root (`users`, `workflows`, `oauth-flows`), and in a lib (`libs/oauth/connections.repository.ts`). Pick one.
- [ ] **Test helpers use three conventions:** `auth/repositories/testing/fake-auth-store.ts`, `services/testing-config.ts` (in production source), and `libs/oauth/src/testing-config.ts`. Also, the worker's e2e tests depend on `apps/api/test/global-setup.ts` (through `vitest.config.e2e.ts`). Move the shared e2e setup to `server/test/`, or to a `libs/testing`.
- [ ] **`common/cipher/`** holds a password **hasher** and a token **hash**, neither of which is a cipher. `PasswordHasher` and `jwt-payload.interface.ts` are only used by auth, so they belong in `modules/auth/`. `tokens.ts` belongs in a lib, since the OAuth code uses it too.
- [ ] **Move the catalogue out of `apps/api`,** into `libs/connectors` or a new `libs/catalog`. The connectors that run it are already in a lib, and the worker needs the catalogue too (to skip blocked workflows).
- [ ] **Rename `libs/oauth` to something like `libs/connections`.** It mostly holds the connections and subscriptions repository and `ConnectionTokens`; the OAuth providers are only part of it.
- [ ] **The `libs/connectors/src/index.ts` barrel** exports `gmail` and `timer` but not `discord`. Export all or none.
- [ ] **Formatting:**
  - schema files have lines over 80 characters and `drizzle.config.ts` uses double quotes, so Prettier was apparently never run on them;
  - CI runs `oxlint` but not `prettier --check`.

## 7. What to fix first

1. **B1, B8, B7:** emails sent after a timeout, no rate limiting, sessions that die after 15 minutes.
2. **B3, B4, B5:** the OAuth callback's error handling, and binding the flow to its service (do it together with the single callback route).
3. **Docs (§2):** rewrite `server/README.md`, fix the api.md header, §2 and §11 and data-model.md, and add a "Status" column to the routes table.
4. **Refactor:** connectors that declare their own schema (§5, first item), then the layout moves in §6.
