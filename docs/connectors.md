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

type PushEvent = { type: string; key: string; scope: string; data: Record<string, unknown> };

type ActionListener = {
  events: string[];                                       // the PushEvent types it listens to
  match(params: Record<string, unknown>, event: PushEvent): { key: string; payload: Record<string, unknown> } | null;
};

type OwnerContext = { accessToken(): Promise<string>; signal: AbortSignal };

type Connector = {
  serviceId: string;                          // the service's id in the catalogue: 'discord'
  auth?: { provider: 'google' | 'discord'; scopes: string[] }; // only for services connected with OAuth
  actions?: Record<string, ActionPoller>;     // one poller per polled Action id: { schedule: ... }
  listeners?: Record<string, ActionListener>; // one listener per pushed Action id: { new_message: ... }
  push?: {                                    // present exactly when `listeners` is
    scopeParam: string;                       // the trigger param an event's `scope` must equal: 'guildId'
    canWatch(scope: string, context: OwnerContext): Promise<boolean>;
  };
  options?: Record<string, (query: Record<string, string>, context: OwnerContext) => Promise<{ value: string; label: string }[]>>;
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
| `listeners` | One listener per Action the service **pushes** (catalogue `detection: 'webhook'`): nothing is polled. Something outside the connector (the worker's Discord Gateway connection) receives the service's events and turns them into `PushEvent`s. `key` is unique for the occurrence and stays the same when the service delivers it again; `scope` routes it |
| Listener input | The trigger's `params` and an event of one of its `events` types, whose `scope` equals `params[push.scopeParam]` |
| Listener output | The trigger event, `key` and `payload` as for a poller, or `null` when the event doesn't pass the trigger's filters |
| `push.canWatch` | Whether the workflow's owner may watch a scope, asked with their connection. Without it, naming someone else's scope (a Discord server id) in a trigger would read its events. The worker keeps the answer 5 minutes |
| `options` | The choices of the catalogue's `x-options` params, read with the owner's connection: `GET /services/{serviceId}/options/{optionsId}` ([api.md, section 7](api.md#get-servicesserviceidoptionsoptionsid)). `query` holds the params named by `x-options-params`. Throws `OptionsQueryError` for a bad query (`422`), `PermissionDeniedError` when the owner lacks a permission (`403`) |
| App secrets | Secrets of AREA itself, not of a user (the Discord bot token), come from the environment through `ConnectorsModule` (`CONNECTOR_SECRETS`) when the registry is built. A connector never reads `process.env` |

The catalogue and the connectors must agree: every Action and REAction of the catalogue has its code, and every poller, listener and handler has its catalogue entry; polled Actions have pollers and pushed ones listeners; every `x-options` has its options provider; a service has `auth` exactly when the catalogue says `oauth2`, with the same provider. `catalog-connectors.spec.ts` (in `server/apps/api/src/modules/catalog/`) fails when they don't.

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
- **An id that goes into a path is checked first.** A Discord id must be digits only: `../../users/@me` would change the request.
- **An app-wide credential only acts where the owner may.** The Discord bot is shared by every user, so every Discord node first checks, with the owner's own token, that they manage the server it acts in.
- **No line break in a value that goes into a header.** A templated value such as `{{ trigger.subject }}` comes from outside; a line break in an email header would start another header (`Bcc: …`). The connector refuses it.
- **No token or secret in errors or outputs.** Errors and outputs are stored in `node_runs` and shown to the user.

## Connectors

| Service | Auth | Actions | REActions | File |
|---|---|---|---|---|
| Timer | None | `schedule`, `every_n_minutes` | | `timer/timer.connector.ts` |
| Discord | OAuth 2.0 with Discord: `identify`, `guilds`, and the AREA bot added to a server | `new_message`, `message_edited`, `message_deleted`, `reaction_added`, `reaction_removed`, `member_joined`, `member_left`, `slash_command`, `button_clicked`, `voice_joined`, `voice_left` (pushed) | `send_message`, `send_dm`, `edit_message`, `delete_message`, `pin_message`, `add_reaction`, `kick_member`, `ban_member`, `timeout_member` | `discord/` |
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

Acts as the **AREA bot**, a single Discord application shared by every user (`DISCORD_BOT_TOKEN`). The user connects Discord with OAuth (`POST /services/discord/connection/authorize`): the consent page also asks for `bot` and `applications.commands` with the bot's permissions, so it adds the bot to a server the user picks ([oauth.md](oauth.md#setting-up-discord)). Connecting again adds it to another server. The connection's own token (`guilds` scope) is used only to know which servers the owner manages.

The code is split by concern in `server/libs/connectors/src/discord/`:

| File | What |
|---|---|
| `discord.connector.ts` | Assembles the connector: `createDiscordConnector({ botToken })` |
| `discord.api.ts` | `discordFetch` (`https://discord.com/api/v10`, as the bot or the owner), and the checks of ids, text, reasons |
| `discord.permissions.ts` | The owner's servers and permissions (`GET /users/@me/guilds` with their token), `assertOwnerCan` |
| `discord.reactions.ts` | The REActions |
| `discord.events.ts` | Gateway dispatches to `PushEvent`s |
| `discord.actions.ts` | The listeners: the filters of each Action |
| `voice-states.ts` | Who is in which voice channel, to tell joining from leaving |
| `discord.options.ts` | The `guilds`, `channels` and `voice_channels` choices |
| `discord.bot.ts` | The Gateway intents, the bot's permissions, answering interactions, declaring slash commands |

**Who may act where.** The bot is in every user's servers, so each node checks first, with the owner's token, that the owner is the server's owner, an administrator, or has **Manage Server** in it. Kicking, banning and timing out also need **Kick Members**, **Ban Members** or **Timeout Members**. The channel-based REActions also read the channel with the bot and refuse one that is not in `guildId`. Pushed Actions get the same check from the worker before an event reaches a workflow (`push.canWatch`). A refusal is a `PermissionDeniedError`: `You must have the Manage Server permission in the Discord server …`.

**Actions**, all pushed by the Gateway (see [worker.md](worker.md#pushed-actions-discord)). Every one takes `guildId` (the server, `x-options: guilds`); an empty filter matches anything:

| Action | Params besides `guildId` | Outputs | Key |
|---|---|---|---|
| `new_message` | `channelId`, `keyword` (contained, case ignored), `authorId`, `ignoreBots` (default true: bots and webhooks left out) | `messageId`, `channelId`, `guildId`, `authorId`, `authorName`, `authorIsBot`, `content`, `createdAt`, `messageUrl` | `message:<id>` |
| `message_edited` | Same | Same, with the new `content`, and `editedAt` | `edit:<id>:<editedAt>` |
| `message_deleted` | `channelId` | `messageId`, `channelId`, `guildId`. The text is gone: Discord doesn't send it | `delete:<id>` |
| `reaction_added`, `reaction_removed` | `channelId`, `emoji` (Unicode, or `name:id`) | `messageId`, `channelId`, `guildId`, `userId`, `emoji` | Gateway session and sequence |
| `member_joined`, `member_left` | | `guildId`, `userId`, `username`, `isBot`, `at` | `join:<user>:<joinedAt>`; session and sequence |
| `slash_command` | `command` (`^[-_a-z0-9]{1,32}$`), `description`, `replyText` | `interactionId`, `guildId`, `channelId`, `userId`, `username`, `command`, `text` | `interaction:<id>` |
| `button_clicked` | `buttonId` | `interactionId`, `guildId`, `channelId`, `userId`, `username`, `messageId`, `buttonId` | `interaction:<id>` |
| `voice_joined`, `voice_left` | `voiceChannelId` (`x-options: voice_channels`) | `guildId`, `userId`, `username`, `channelId` | Session and sequence |

- The bot's own messages, reactions and voice moves start nothing, so a workflow that posts on `new_message` can't loop.
- `message_edited` ignores the updates Discord sends without an edit (a link preview being added).
- A member moving from one voice channel to another gives `voice_left` for the first and `voice_joined` for the second. Muting or deafening gives nothing.
- `slash_command` adds the command to the server (one optional `text` option), as long as an enabled workflow uses it. The member gets `replyText` (or `Workflow started.`) as a message only they see.
- `button_clicked` fires for the buttons `send_message` posts with `buttonLabel` and `buttonId`.

**REActions**, all as the bot. Ids (`guildId`, `channelId`, `messageId`, `userId`) are digits only. Outputs in brackets:

- **`send_message`** {`guildId`, `channelId`, `content`, `embedTitle`, `embedDescription`, `embedColor` (`#RRGGBB`), `embedUrl`, `replyToMessageId`, `buttonLabel` + `buttonId`}: posts text, an embed or both, optionally as a reply and with one button. Content or an embed title or description is required. `allowed_mentions` lets users and roles be pinged, never `@everyone` or `@here`, whatever a template puts in the text. [`messageId`, `channelId`]
- **`send_dm`** {`guildId`, `userId`, `content`, embed}: a private message to a member of the server (`GET /guilds/{g}/members/{u}` first; a non-member is refused). [`messageId`, `channelId`]
- **`edit_message`** {`guildId`, `channelId`, `messageId`, `content`}: replaces the text of a message the bot sent. [`messageId`]
- **`delete_message`**, **`pin_message`** {`guildId`, `channelId`, `messageId`, `reason`}. [`messageId`]
- **`add_reaction`** {`guildId`, `channelId`, `messageId`, `emoji`}: `👍`, `name:id` or `<:name:id>`, URL-encoded into the path. [`messageId`]
- **`kick_member`** {`guildId`, `userId`, `reason`}, **`ban_member`** {…, `deleteMessageHours` 0–168}, **`timeout_member`** {…, `minutes` 1–40320}. [`userId`, and `until` for a timeout]
- `reason` goes to the server's audit log (`X-Audit-Log-Reason`): one line, at most 512 characters.
- Fails with `Discord answered <status>: <Discord's message>` (for example `403: Missing Permissions` when the bot's role is too low), and with `The Discord bot is not configured` without `DISCORD_BOT_TOKEN`.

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
2. Add it to the list built in the `ConnectorRegistry` constructor (`connector.registry.ts`). A connector that needs an app secret is a factory (`createDiscordConnector({ botToken })`); the secret goes in `ConnectorSecrets` and `ConnectorsModule`.
3. Describe the service in the catalogue (`server/apps/api/src/modules/catalog/catalog.data.ts`) if it is not there yet, with its `icon` (an SVG and a colour, in `catalog.icons.ts`): the clients draw it on the service and on its nodes.
4. For an OAuth service, set `auth` with its provider and scopes, and call `context.accessToken()` in the handlers. A new provider is added to `@app/oauth` (`OAuthProviders`).
5. For Actions the service pushes, add `listeners` and `push`, and something that receives the events and calls `EventDispatcher.dispatch(serviceId, event)` in the worker (the Discord Gateway connection, a webhook route).
6. For a param that refers to something in the user's account (a channel, a folder), give it `x-options` (and `x-options-params` for the params it depends on) in the catalogue, and add the matching provider to the connector's `options`. The web builder then shows a list fed by `GET /services/{serviceId}/options/{optionsId}`: no frontend change, it reads all of this from the catalogue.
7. Write `<service>/<service>.connector.spec.ts` beside it (or one spec per file, as `discord/` does). Replace `fetch` with a mock (`vi.stubGlobal('fetch', ...)`): tests never call the real service.

## Not covered yet

- **Actions pushed to an HTTP route.** Discord pushes over a websocket the worker opens. A service that calls a URL instead (GitHub) needs `POST /webhooks/{serviceId}` ([api.md, section 10](api.md#10-infrastructure)), feeding the same `EventDispatcher`.
- **Gmail's `new_email` Action.** Gmail only has REActions: a Gmail trigger needs a poller on the account's history.
