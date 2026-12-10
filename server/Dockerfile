# syntax=docker/dockerfile:1

# One Dockerfile for the whole server. Pick the image with --target:
#   api     the HTTP API
#   worker  the worker
#   migrate applies the drizzle migrations, then exits

# ---- Base: Node.js with pnpm ----
FROM node:24-alpine AS base
WORKDIR /app
RUN corepack enable
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# ---- All dependencies, cached until the lockfile changes ----
FROM base AS deps
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ---- Runtime dependencies only ----
FROM base AS prod-deps
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --prod

# ---- Build both apps ----
FROM deps AS build
COPY . .
RUN pnpm build

# ---- Migrations: drizzle-kit is a dev dependency ----
FROM deps AS migrate
COPY drizzle.config.ts ./
COPY drizzle ./drizzle
COPY libs/database/src/schema ./libs/database/src/schema
USER node
CMD ["node_modules/.bin/drizzle-kit", "migrate"]

# ---- Common runtime: no pnpm, no dev dependencies, unprivileged user ----
FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
USER node

FROM runtime AS api
COPY --from=build /app/dist/apps/api ./dist/apps/api
ENV API_PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + process.env.API_PORT + '/api/health/live').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "dist/apps/api/main.js"]

FROM runtime AS worker
COPY --from=build /app/dist/apps/worker ./dist/apps/worker
ENV WORKER_PORT=8082
EXPOSE 8082
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + process.env.WORKER_PORT + '/').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "dist/apps/worker/main.js"]
