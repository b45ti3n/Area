# AREA web client

React + TypeScript single-page app, built with Vite and served by nginx in Docker.

## Prerequisites

- Node.js 24 (see `.nvmrc`)
- pnpm, through Corepack: `corepack enable`

## Getting started

```sh
corepack enable
pnpm install
cp .env.example .env.local   # optional, see "Configuration"
pnpm dev                     # http://localhost:8081
```

## Scripts

| Command             | What it does                                        |
| ------------------- | --------------------------------------------------- |
| `pnpm dev`          | Dev server with hot reload on port 8081             |
| `pnpm build`        | Type-check, then build the static bundle in `dist/` |
| `pnpm preview`      | Serve the built bundle locally                      |
| `pnpm lint`         | Lint with oxlint (warnings fail)                    |
| `pnpm format`       | Format with Prettier                                |
| `pnpm format:check` | Check formatting without writing (for CI)           |
| `pnpm typecheck`    | Type-check with `tsc`                               |
| `pnpm test`         | Run the tests once with Vitest                      |
| `pnpm test:watch`   | Run the tests in watch mode                         |
| `pnpm api:generate` | Regenerate the API types from the server's OpenAPI  |

Tests sit beside the code as `*.test.ts(x)` and run in jsdom with Testing Library.

## API client

The API types in `src/api/schema.d.ts` are generated from the server's OpenAPI
description with [openapi-typescript](https://openapi-ts.dev/), and called through
[openapi-fetch](https://openapi-ts.dev/openapi-fetch/) (`src/api/client.ts`):

```ts
import { api } from './api/client';

const { data, error } = await api.GET('/');
```

A path, parameter or body the server does not declare is a type error. When the server's
API changes, regenerate and commit the result:

```sh
pnpm api:generate                                    # from http://localhost:8080/api-json
OPENAPI_URL=./openapi.json pnpm api:generate         # or from another URL or a file
```

Never edit `schema.d.ts` by hand. `.pnpmfile.cjs` gives openapi-typescript its own
TypeScript 5, because it needs the TypeScript compiler API that TypeScript 7 no longer
ships; the app itself still type-checks with TypeScript 7.

## Configuration

| Variable            | Default                 | Meaning                                               |
| ------------------- | ----------------------- | ----------------------------------------------------- |
| `VITE_API_BASE_URL` | `http://localhost:8080` | URL the browser uses to reach the application server. |

Read it through `config.apiBaseUrl` (`src/config.ts`), never through `import.meta.env` directly.

Vite inlines `VITE_*` variables **at build time**, so they end up in the public bundle:
never put a secret in them. Changing one needs a dev server restart or an image rebuild.

## Docker

From the repository root:

```sh
docker compose up --build web        # http://localhost:8081
```

| Variable            | Default                 | Meaning                                   |
| ------------------- | ----------------------- | ----------------------------------------- |
| `VITE_API_BASE_URL` | `http://localhost:8080` | Passed as a build argument to the image.  |
| `WEB_PORT`          | `8081`                  | Host port mapped to the container's 8081. |

The image is multi-stage: Node 24 builds the bundle, then an unprivileged nginx
(`nginx.conf`) serves it. Unknown paths fall back to `index.html` for client-side
routing, hashed assets under `/assets/` are cached for a year, and `index.html` is never
cached.
