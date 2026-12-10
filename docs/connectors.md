# Connectors

A connector is the code behind one service of the [catalogue](api.md#6-catalogue). The catalogue describes what a service offers; the connector does it. The code is in `server/libs/connectors/`, shared by the API and the worker (`import { ConnectorRegistry } from '@app/connectors'`).

## Contract

Every connector has the same shape (`connector.types.ts`), so the worker can run any of them without knowing the service:

```ts
type ReactionHandler = (params: Record<string, unknown>) => Promise<Record<string, unknown>>;

type Connector = {
  serviceId: string;                          // the service's id in the catalogue: 'discord'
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

| Service | Auth | REActions | File |
|---|---|---|---|
| Discord | None: the user gives a channel webhook URL | `send_message` | `discord.connector.ts` |

### Discord

- **`send_message`**: posts `content` to the channel of `webhookUrl`.
  - Params: `webhookUrl` (a `https://discord.com/api/webhooks/...` or `discordapp.com` URL, any other URL is refused), `content` (non-empty text).
  - Outputs: `messageId`, the id of the posted message (the request uses `?wait=true` so Discord returns it).
  - Fails when the URL is not a Discord webhook, the content is empty, or Discord answers with an error.
- The user creates the webhook in Discord: channel settings, Integrations, Webhooks. No account to connect, so no OAuth.

## Adding a connector

1. Write `<service>.connector.ts` in `server/libs/connectors/src/`: a `Connector` whose `serviceId` and REAction ids match the catalogue.
2. Add it to the `CONNECTORS` list in `connector.registry.ts`.
3. Describe the service in the catalogue (`server/apps/api/src/modules/catalog/catalog.data.ts`) if it is not there yet.
4. Write `<service>.connector.spec.ts`. Replace `fetch` with a mock (`vi.stubGlobal('fetch', ...)`): tests never call the real service.

## Not covered yet

- **Actions.** The contract only has REActions. Detecting Actions (webhooks and polling, `hook_state`, `hook_events`) will extend it in the hook issues.
- **OAuth.** Connectors that need the user's tokens will receive them as an argument, still without reading the database. The caller gets a working token from `ConnectionTokens.getAccessToken` (see [oauth.md](oauth.md#refreshing-the-access-token)).
- **The catalogue does not list Discord yet.** Until it does, clients cannot offer `send_message`.
