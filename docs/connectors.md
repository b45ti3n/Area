# Connectors

A connector is the code behind one service of the [catalogue](api.md#6-catalogue). The catalogue describes what a service offers; the connector does it. The code is in `server/libs/connectors/`, shared by the API and the worker (`import { ConnectorRegistry } from '@app/connectors'`).

## Contract

Every connector has the same shape (`connector.types.ts`), so the worker can run any of them without knowing the service:

```ts
type ReactionHandler = (params: Record<string, unknown>) => Promise<Record<string, unknown>>;

type ActionPoller = (
  params: Record<string, unknown>,
  cursor: unknown,
  now: Date,
) => Promise<{ events: { key: string; payload: Record<string, unknown> }[]; cursor: unknown }>;

type Connector = {
  serviceId: string;                          // the service's id in the catalogue: 'discord'
  actions?: Record<string, ActionPoller>;     // one poller per polled Action id: { schedule: ... }
  reactions: Record<string, ReactionHandler>; // one handler per REAction id: { send_message: ... }
};
```

| Part | Meaning |
|---|---|
| `serviceId` | Must match the `id` of a service in the catalogue |
| `reactions` | One handler per REAction of the service, under the REAction's `id` |
| Handler input | The node's `params`, as saved in the workflow and validated against the catalogue's JSON Schema, with every `{{ … }}` replaced by its value ([api.md, section 8](api.md#8-workflows)) |
| Handler output | The REAction's `outputs`, with the keys declared in the catalogue. Later nodes reference them: `{{ n2.messageId }}` |
| Handler failure | The handler throws. The node is marked as failed |
| `actions` | One poller per Action detected by polling, under the Action's `id` |
| Poller input | The trigger's `params`, the `cursor` the poller returned last time (`null` on the first poll after the workflow was enabled or its trigger changed), and the current time |
| Poller output | The new events and the cursor to keep. Each event has a `key`, unique for the workflow (the same key never starts two runs), and a `payload` with the Action's `outputs`, which becomes `trigger` in the run |
| Poller failure | The poller throws. Nothing is recorded, and the worker polls again on its next round |

The catalogue and the connectors must agree: every Action and REAction of the catalogue has its code, and every poller and handler has its catalogue entry. `catalog-connectors.spec.ts` (in `server/apps/api/src/modules/catalog/`) fails when they don't.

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
  Worker->>Connector: 3. Run: handler(node.params)
  Connector->>Service: HTTP request
  Service-->>Connector: response
  Connector-->>Worker: outputs, or an error
```

1. **Registration.** When the app starts, `ConnectorRegistry` lists every connector once. Two connectors for the same service stop the app with an error.
2. **Lookup.** To run a REAction node, the worker asks the registry for the handler with the node's `service` and `reaction`. An unknown service or REAction is an error, not a silent skip.
3. **Run.** The worker renders the node's `params` (`renderParams` from `@app/templating`) and calls the handler with the result. A missing value fails the node before the handler is called. It saves the outputs in the node's run (`node_runs`), or marks the node as failed when the handler throws.

## Rules

- **A connector never reads or writes the database.** It gets everything as arguments and returns a result. The worker owns the database (runs, hook state, events). This keeps connectors small and testable without a database.
- **A connector checks its inputs before calling anything.** Params come from users.
- **A connector only calls its own service.** When a URL comes from the user, it is checked against the service's hosts. This blocks server-side request forgery (SSRF): a user cannot make the server call an internal address.
- **No token or secret in errors or outputs.** Errors and outputs are stored in `node_runs` and shown to the user.

## Connectors

| Service | Auth | Actions | REActions | File |
|---|---|---|---|---|
| Timer | None | `schedule`, `every_n_minutes` | | `timer/timer.connector.ts` |
| Discord | None: the user gives a channel webhook URL | | `send_message`, `edit_message` | `discord/discord.connector.ts` |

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

## Adding a connector

1. Write `<service>/<service>.connector.ts` in `server/libs/connectors/src/`, one folder per service: a `Connector` whose `serviceId` and REAction ids match the catalogue.
2. Add it to the `CONNECTORS` list in `connector.registry.ts`.
3. Describe the service in the catalogue (`server/apps/api/src/modules/catalog/catalog.data.ts`) if it is not there yet.
4. Write `<service>/<service>.connector.spec.ts` beside it. Replace `fetch` with a mock (`vi.stubGlobal('fetch', ...)`): tests never call the real service.

## Not covered yet

- **Actions detected by webhooks.** Only polling exists: `POST /webhooks/{serviceId}` ([api.md, section 10](api.md#10-infrastructure)) will extend the contract.
- **OAuth.** Connectors that need the user's tokens will receive them as an argument, still without reading the database. The caller gets a working token from `ConnectionTokens.getAccessToken` (see [oauth.md](oauth.md#refreshing-the-access-token)). Until then, the catalogue has no OAuth service: Gmail comes back with its connector.
