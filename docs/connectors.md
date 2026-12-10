# Connectors

A connector is the code behind one service of the [catalogue](api.md#6-catalogue). The catalogue describes what a service offers; the connector does it. The code is in `server/libs/connectors/`, shared by the API and the worker (`import { ConnectorRegistry } from '@app/connectors'`).

## Contract

Every connector has the same shape (`connector.types.ts`), so the worker can run any of them without knowing the service:

```ts
type ReactionHandler = (
  params: Record<string, unknown>,
  context: { accessToken(): Promise<string>; signal: AbortSignal },
) => Promise<Record<string, unknown>>;

type ActionPoller = (
  params: Record<string, unknown>,
  cursor: unknown,
  now: Date,
) => Promise<{ events: { key: string; payload: Record<string, unknown> }[]; cursor: unknown }>;

type Connector = {
  serviceId: string;                          // the service's id in the catalogue: 'discord'
  auth?: { provider: 'google'; scopes: string[] }; // only for services connected with OAuth
  actions?: Record<string, ActionPoller>;     // one poller per polled Action id: { schedule: ... }
  reactions: Record<string, ReactionHandler>; // one handler per REAction id: { send_message: ... }
};
```

| Part | Meaning |
|---|---|
| `serviceId` | Must match the `id` of a service in the catalogue |
| `auth` | Present when the user connects the service with OAuth 2.0 (catalogue `auth.type = oauth2`): the provider that issues the tokens, and the scopes the Actions and REActions need. The connection asks for these scopes and is refused when the user unticks one ([oauth.md](oauth.md)) |
| `reactions` | One handler per REAction of the service, under the REAction's `id` |
| Handler input | The node's `params`, as saved in the workflow and validated against the catalogue's JSON Schema, with every `{{ … }}` replaced by its value ([api.md, section 8](api.md#8-workflows)) |
| Handler context | `accessToken()`: a working access token of the workflow owner's connection to the node's service, refreshed when needed. Only connectors with `auth` call it. It throws `The service gmail is not connected, or needs a new consent` when the owner has no active connection, which fails the node |
| Handler signal | `signal`: aborted when the node times out (30 seconds). The handler passes it to every request (`fetch(url, { signal })`), so a request still waiting is cancelled and the REAction never acts in the service after its node failed |
| Handler output | The REAction's `outputs`, with the keys declared in the catalogue. Later nodes reference them: `{{ n2.messageId }}` |
| Handler failure | The handler throws. The node is marked as failed |
| `actions` | One poller per Action detected by polling, under the Action's `id` |
| Poller input | The trigger's `params`, the `cursor` the poller returned last time (`null` on the first poll after the workflow was enabled or its trigger changed), and the current time |
| Poller output | The new events and the cursor to keep. Each event has a `key`, unique for the workflow (the same key never starts two runs), and a `payload` with the Action's `outputs`, which becomes `trigger` in the run |
| Poller failure | The poller throws. Nothing is recorded, and the worker polls again on its next round |
| Event age | Keys are kept 7 days (see [worker.md](worker.md#cleanup)): a poller never returns an event older than that, or it would start a second run. Moving its `cursor` forward is enough |

The catalogue and the connectors must agree: every Action and REAction of the catalogue has its code, and every poller and handler has its catalogue entry, and a service has `auth` exactly when the catalogue says `oauth2`, with the same provider. `catalog-connectors.spec.ts` (in `server/apps/api/src/modules/catalog/`) fails when they don't.

## Lifecycle

```mermaid
sequenceDiagram
  participant App as API / worker start
  participant Registry as ConnectorRegistry
  participant Worker
  participant Connector
  participant Service as Third-party service

  App->>Registry: 1. Registration: every connector, once
  Worker->>Registry: 2. Lookup: getReaction(node.service, node.reaction)
  Registry-->>Worker: the handler
  Worker->>Connector: 3. Run: handler(node.params, { accessToken })
  Connector->>Service: HTTP request
  Service-->>Connector: response
  Connector-->>Worker: outputs, or an error
```

1. **Registration.** When the app starts, `ConnectorRegistry` lists every connector once. Two connectors for the same service stop the app with an error.
2. **Lookup.** To run a REAction node, the worker asks the registry for the handler with the node's `service` and `reaction`. An unknown service or REAction is an error, not a silent skip.
3. **Run.** The worker renders the node's `params` (`renderParams` from `@app/templating`) and calls the handler with the result, and with `accessToken()` bound to the workflow's owner and the node's service (`ConnectionTokens.getAccessToken` from `@app/oauth`). A missing value fails the node before the handler is called. It saves the outputs in the node's run (`node_runs`), or marks the node as failed when the handler throws.

## Rules

- **A connector never reads or writes the database.** It gets everything as arguments, tokens included, and returns a result. The worker owns the database (runs, hook state, events). This keeps connectors small and testable without a database.
- **A connector checks its inputs before calling anything.** Params come from users.
- **Every request gets `context.signal`.** Without it, a request that outlives the timeout still goes through: the node says `failed` while the email was sent.
- **A connector only calls its own service.** When a URL comes from the user, it is checked against the service's hosts. This blocks server-side request forgery (SSRF): a user cannot make the server call an internal address.
- **No line break in a value that goes into a header.** A templated value such as `{{ trigger.subject }}` comes from outside; a line break in an email header would start another header (`Bcc: …`). The connector refuses it.
- **No token or secret in errors or outputs.** Errors and outputs are stored in `node_runs` and shown to the user.

## Connectors

| Service | Auth | Actions | REActions | File |
|---|---|---|---|---|
| Timer | None | `schedule`, `every_n_minutes` | | `timer/timer.connector.ts` |
| Discord | None: the user gives a channel webhook URL | | `send_message`, `edit_message` | `discord/discord.connector.ts` |
| Gmail | OAuth 2.0 with Google: `gmail.readonly`, `gmail.send` | | `send_email`, `reply_to_email` | `gmail/gmail.connector.ts` |

### Timer

Built in: no third party. The worker polls both Actions every 10 seconds (see [worker.md](worker.md)); they decide from their cursor whether their time has come.

- **`schedule`**: starts at `time` on each of `days`, in `timezone`.
  - Params: `days` (one or more of `monday` … `sunday`), `time` (`HH:MM`), `timezone` (an IANA zone such as `Europe/Paris`, or `UTC`; the catalogue lists them all).
  - Outputs: `firedAt` (the scheduled time, ISO, UTC), and as read on a clock in `timezone`: `date` (`YYYY-MM-DD`), `time` (`HH:MM`), `weekday` (`monday` … `sunday`).
  - The first poll after the workflow is enabled only records the time: a time already past doesn't fire. When polls were missed (the worker was down), only the latest missed time fires, once. Daylight saving time follows the zone (computed with `croner`).
  - The event key is `firedAt`.
- **`every_n_minutes`**: starts every `minutes` (5 to 1440), counted from the first poll, then from the last start.
  - Outputs: `firedAt`, the time it started. Missed intervals start it once.

### Discord

- **`send_message`**: posts `content` to the channel of `webhookUrl`.
  - Params: `webhookUrl` (a `https://discord.com/api/webhooks/...` or `discordapp.com` URL, any other URL is refused), `content` (non-empty text).
  - Outputs: `messageId`, the id of the posted message (the request uses `?wait=true` so Discord returns it).
  - Fails when the URL is not a Discord webhook, the content is empty, or Discord answers with an error.
- **`edit_message`**: replaces the text of a message the same webhook posted (`PATCH …/messages/{messageId}`).
  - Params: `webhookUrl` (as above), `messageId` (digits only, usually `{{ node.messageId }}` of an earlier `send_message`), `content` (non-empty text).
  - Outputs: `messageId`.
  - Fails like `send_message`, and when `messageId` is not a Discord id.
- The user creates the webhook in Discord: channel settings, Integrations, Webhooks. No account to connect, so no OAuth.

### Gmail

Acts in the workflow owner's Gmail account through the [Gmail API](https://developers.google.com/workspace/gmail/api/reference/rest), with their access token. The owner connects Gmail first (`POST /services/gmail/connection/authorize`); until then the workflow is blocked (`blockedBy`), and a run fails at the Gmail node.

- **`send_email`**: sends a plain text email from the connected account.
  - Params: `to` (one address, or several separated by commas), `subject`, `body`. `to` and `subject` must be one line.
  - Outputs: `messageId`, `threadId`.
  - The email is built as RFC 2822 text (`text/plain; charset=UTF-8`, body in base64, subject RFC 2047-encoded when not ASCII) and sent with `POST /users/me/messages/send`.
- **`reply_to_email`**: answers an email of the account, in its conversation.
  - Params: `messageId` (a Gmail message id, letters and digits), `body`.
  - Outputs: `messageId`, `threadId` of the reply.
  - Reads the original's headers first (`GET /users/me/messages/{id}?format=metadata`). Sends to its `Reply-To`, or its `From`. The subject becomes `Re: <subject>` unless it already starts with `Re:`. `In-Reply-To` and `References` point to the original, and the reply goes into the same `threadId`.
- Fails with `Gmail refused the access token` (401), `Gmail has no email with id …` (404 on the read), or `Gmail answered <status>`.

## Adding a connector

1. Write `<service>/<service>.connector.ts` in `server/libs/connectors/src/`, one folder per service: a `Connector` whose `serviceId` and REAction ids match the catalogue.
2. Add it to the `CONNECTORS` list in `connector.registry.ts`.
3. Describe the service in the catalogue (`server/apps/api/src/modules/catalog/catalog.data.ts`) if it is not there yet.
4. For an OAuth service, set `auth` with its provider and scopes, and call `context.accessToken()` in the handlers. A new provider is added to `@app/oauth` (`OAuthProviders`).
5. Write `<service>/<service>.connector.spec.ts` beside it. Replace `fetch` with a mock (`vi.stubGlobal('fetch', ...)`): tests never call the real service.

## Not covered yet

- **Actions detected by webhooks.** Only polling exists: `POST /webhooks/{serviceId}` ([api.md, section 10](api.md#10-infrastructure)) will extend the contract.
- **Gmail's `new_email` Action.** Gmail only has REActions: a Gmail trigger needs a poller on the account's history.
