# Backend Technology Spike Report: Node.js (Fastify)

- **Author:** Bastien
- **Date:** 2026-11-29
- **Time-Box:** 30 Minutes
- **Candidate Stack:** Node.js 22 + Fastify 5.12 + @fastify/swagger 9.9 + @fastify/swagger-ui 6.1 (plain JavaScript, JSON Schema)

---

## 1. Spike Objective
Evaluate **Node.js (Fastify)** as a candidate for the AREA application server. Specifically, verify its ability to satisfy the core architectural and security constraints of the project:
1. Creation of a `/status` route.
2. API documentation generation (Swagger UI).

---

## 2. Checkpoints & Validation Criteria

### Checkpoint 1: `/status` Route & Health Check Endpoint
- **Goal:** Bootstrap the application server from scratch and expose a `GET /status` endpoint returning a structured JSON health payload (service status, uptime/timestamp, version) with proper HTTP status codes.
- **Validation Criteria:**
  - [x] Server initializes and responds to `GET /status` with `200 OK` and a valid `application/json` payload within 10 minutes. *(`{"status":"ok","version":"1.0.0","timestamp":"...","uptime":1.885}`, `content-type: application/json; charset=utf-8`; project init + install took ~3 s.)*
  - [x] Response model/schema is explicitly typed or validated. *(JSON Schema on `response.200`; Fastify serializes through it and strips undeclared fields.)*
  - [x] Unsupported HTTP methods on `/status` are rejected with `405 Method Not Allowed`. *(Only after adding an explicit route, see friction below. `POST`, `PUT`, `DELETE` return `405` with `Allow: GET, HEAD`.)*
  - [x] *Anti-Pattern Check:* Does **not** require excessive boilerplate, manual header serialization, or complex routing configuration. *(Returning an object from the handler is enough; JSON headers are automatic.)*
- **Observed Result:** `PASS` (with one caveat) — Complete server with docs, schema and 405 handling is **54 lines** in a single `server.js`, no build step. Friction: **Fastify does not return 405 automatically.** An unmatched method on an existing path falls through to `404`. A 9-line `fastify.route({ method: [...], url: '/status' })` handler with `schema: { hide: true }` fixes it, but it must be repeated per route (or generalised with a hook/plugin).

### Checkpoint 2: Automated API Documentation & Swagger UI
- **Goal:** Generate and serve interactive Swagger UI documentation reflecting the `/status` route, its HTTP methods, and its JSON response schema.
- **Validation Criteria:**
  - [x] Browsable Swagger UI is auto-generated and accessible (`/docs`, HTTP 200 `text/html`) along with the OpenAPI spec (`/docs/json`, OpenAPI 3.0.3; `/docs/yaml` also served).
  - [x] `GET /status`, its `200` response and the JSON fields (`status` enum, `version`, `timestamp` date-time, `uptime`, plus `required`) appear accurately in the generated spec. *(Spec verified via `curl`; the "Try it out" button is Swagger UI's stock behaviour and was not clicked in a browser in this sandbox.)*
  - [x] Updating route metadata automatically updates the docs. *(Changed `summary` to "Service health probe"; `/docs/json` reflected it on restart. No hot reload without a watcher such as `node --watch`.)*
  - [x] *Anti-Pattern Check:* No hand-written YAML/JSON spec. The spec is generated from route schemas. *(The hidden 405 route does not pollute the docs.)*
- **Observed Result:** `PASS` — Swagger is **plugin-based but official** (`@fastify/swagger` + `@fastify/swagger-ui`, 2 extra dependencies, ~8 lines of config). The spec is derived from the same schema used for validation and serialization, so docs and runtime behaviour cannot drift for routes that declare a schema.

---

## 3. Evaluation Metrics

| Criterion | Metric / Observation | Rating (1–5) | Architectural & Developer Experience Notes |
| :--- | :--- | :---: | :--- |
| **Routing & Endpoint Ergonomics** | `GET /status` in ~20 lines incl. schema; JSON serialization automatic | `4/5` | Very concise. -1 for no automatic 405 (404 by default). |
| **Swagger / OpenAPI Fidelity** | Plugin (official), auto-sync with route & schema | `4/5` | Accurate output (enum, format, required). -1 because it is a plugin and routes with no `schema` produce empty docs. |
| **Schema & Response Typing** | JSON Schema validation + fast serialization; no static types in plain JS | `3/5` | Runtime validation is strong. Static typing needs TypeBox/Zod + TypeScript, which adds setup (not tested here). |
| **Setup & Config Overhead** | Time to first working endpoint & docs: **~5 mins** (install 3 s) | `5/5` | No compile step, `node server.js` runs it. |
| **Team Velocity** | Little boilerplate; IDE autocomplete limited without TypeScript | `4/5` | Team already knows JS/TS ecosystem is a plus. Add TypeScript for IDE type-safety. |

---

## 4. Technical Findings & Trade-Offs
- **Strengths:**
  - Minimal boilerplate: typed-by-schema `GET /status` plus generated OpenAPI 3 spec and Swagger UI in a single 54-line file.
  - Docs, request validation and response serialization share one schema, so drift is unlikely.
  - Fast install, no build step, small memory footprint (~75 MB RSS including docs plugins).
- **Risks / Limitations to Mitigate:**
  - **No automatic 405.** Needs an explicit handler or a shared plugin; easy to forget on new routes.
  - A route declared without `schema` silently appears with an empty/default response in the docs. Enforce schemas via code review or a lint rule.
  - Plain JS gives no static types; TypeScript + TypeBox would be needed for full IDE safety.
- **Trade-Offs:**
  - Fast setup and schema-driven docs, in exchange for writing JSON Schema (or TypeBox) up front for every endpoint.
  - Fastify's plugin model is less familiar than Express, but its Swagger integration is far more automatic than Express + swagger-jsdoc.

---

## 5. Conclusion & Recommendation
- **Verdict:** `Recommended`
- **Summary Justification:** Fastify delivered a working, schema-validated `/status` endpoint and a fully generated Swagger UI/OpenAPI spec in about 5 minutes and 54 lines. The only deviation from the checkpoints was the missing automatic 405, which took one small explicit route to fix. Docker footprint remains to be measured with the provided Dockerfile before final comparison with the other candidate stacks.