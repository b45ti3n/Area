# Data model

Database: PostgreSQL. 13 tables, grouped in four stories.

| Story | Tables |
|---|---|
| Sign in to AREA | `users`, `user_credentials`, `identities`, `refresh_tokens` |
| Connect a service | `connections`, `subscriptions`, `oauth_flows` |
| Define an automation | `workflows`, `workflow_triggers` |
| Run it | `hook_state`, `hook_events`, `runs`, `node_runs` |

```mermaid
erDiagram
  users ||--o| user_credentials : has
  users ||--o{ identities : has
  users ||--o{ refresh_tokens : has
  users ||--o{ connections : has
  users ||--o{ subscriptions : has
  connections |o--o| subscriptions : used_by
  users |o--o{ oauth_flows : starts
  users ||--o{ workflows : owns
  workflows ||--|| workflow_triggers : has
  workflows ||--o| hook_state : has
  workflows ||--o{ hook_events : has
  workflows ||--o{ runs : has
  runs ||--o{ node_runs : has

  users {
    uuid id PK
    citext email UK
    text locale
  }
  user_credentials {
    uuid user_id PK
    text password_hash
  }
  identities {
    uuid id PK
    uuid user_id FK
    text provider
    text subject
  }
  refresh_tokens {
    uuid id PK
    uuid user_id FK
    uuid family_id
    bytea token_hash UK
  }
  connections {
    uuid id PK
    uuid user_id FK
    text service_id
    text access_token_enc
    text key_id
  }
  subscriptions {
    uuid id PK
    uuid user_id FK
    text service_id
    uuid connection_id FK
  }
  oauth_flows {
    bytea state_hash PK
    text purpose
    uuid user_id FK
    timestamptz expires_at
  }
  workflows {
    uuid id PK
    uuid user_id FK
    boolean enabled
    jsonb definition
  }
  workflow_triggers {
    uuid workflow_id PK
    text service_id
    text action_id
  }
  hook_state {
    uuid workflow_id PK
    jsonb cursor
  }
  hook_events {
    uuid workflow_id PK
    text event_key PK
  }
  runs {
    uuid id PK
    uuid workflow_id FK
    text status
    jsonb trigger_payload
  }
  node_runs {
    uuid run_id PK
    text node_id PK
    int seq
    text status
  }
```

Only the key columns are shown. The full definitions are in `server/db/migrations/`.

## How to read it

| Symbol | Meaning |
|---|---|
| `PK` | Primary key, identifies the row |
| `FK` | Foreign key, points to another table |
| `UK` | Unique, no duplicates |
| `\|\|--o{` | One to many (one user has many workflows) |
| `\|\|--o\|` | One to zero or one (one user has at most one password) |

## Design choices

- **Identity and access are separate.** `identities` answers "who is this person" (OIDC) and holds no token. `connections` answers "what did the user allow AREA to do on a service" (OAuth2) and holds encrypted tokens.
- **A workflow is a JSON document** (`workflows.definition`, nodes in execution order). Adding a service needs no migration. The server validates the JSON.
- **`workflow_triggers` is a derived copy** of the trigger, so hooks can search it with an index. It is written in the same transaction as the workflow.
- **`hook_events` prevents duplicates.** Inserting the same `(workflow_id, event_key)` twice fails, so an event never triggers twice.
- **Tokens are never stored in clear text.** Third party tokens are encrypted (`*_enc`, with `key_id` to support key rotation). Session tokens and OAuth states are stored as hashes. No token appears in `runs`, `node_runs` or logs.

## Known limits

- No email confirmation at registration.
- No history of workflow versions: editing a workflow replaces its definition.
- No automatic retry: a failed run stays `failed`.
- One connection per service and per user.
