# Backend Technology Spike Report: Go (Huma on net/http)

- **Author:** Bastien
- **Date:** 2026-11-29
- **Time-Box:** 30 Minutes
- **Candidate Stack:** Go 1.22 + Huma v2.30 (`humago` adapter on the standard `net/http` ServeMux) + Swagger UI served from a small static page

---

## 1. Spike Objective
Evaluate **Go (Huma)** as a candidate for the AREA application server. Specifically, verify its ability to satisfy the core architectural and security constraints of the project:
1. Creation of a `/status` route.
2. API documentation generation (Swagger UI).

---

## 2. Checkpoints & Validation Criteria

### Checkpoint 1: `/status` Route & Health Check Endpoint
- **Goal:** Bootstrap the application server from scratch and expose a `GET /status` endpoint returning a structured JSON health payload (service status, uptime/timestamp, version) with proper HTTP status codes.
- **Validation Criteria:**
  - [x] Server initializes and responds to `GET /status` with `200 OK` and a valid `application/json` payload within 10 minutes. *(`{"$schema":"...","status":"ok","version":"1.0.0","timestamp":"2026-11-29T16:35:48.5Z","uptime":1.50}`; first build ~21 s including dependency download.)*
  - [x] Response model/schema is explicitly typed or validated. *(Go structs `StatusBody` / `StatusOutput` with `enum` and `doc` tags; the compiler enforces the types and Huma derives the schema from them.)*
  - [x] Unsupported HTTP methods on `/status` are rejected with `405 Method Not Allowed`. *(`POST`, `PUT`, `DELETE` return `405` with `Allow: GET, HEAD`. This comes for free from Go 1.22's method-aware `ServeMux`.)*
  - [x] *Anti-Pattern Check:* Does **not** require excessive boilerplate, manual header serialization, or complex routing configuration. *(Handler returns a struct; Huma sets the JSON content type. Still more ceremony than Python/Node: wrapper output struct, `huma.Register` with an `Operation`, context and empty-input args.)*
- **Observed Result:** `PASS` — **72 lines** in a single `main.go` (including the Swagger page string). Friction: the toolchain was not pre-installed and the default Go module proxy was blocked in my sandbox, so I installed Go 1.22 from apt, fetched modules directly from GitHub, and had to pin **Huma v2.30** because newer releases require Go 1.23+ (this is a sandbox constraint, not a Go limitation). One side effect: responses include a `$schema` field and a `Link` header by default (can be disabled in config).

### Checkpoint 2: Automated API Documentation & Swagger UI
- **Goal:** Generate and serve interactive Swagger UI documentation reflecting the `/status` route, its HTTP methods, and its JSON response schema.
- **Validation Criteria:**
  - [~] Browsable Swagger UI is accessible (`/docs`, HTTP 200 `text/html`) along with the OpenAPI spec (`/openapi.json`, OpenAPI 3.1.0; `/openapi.yaml` also served). **Partial:** Huma's built-in docs page is Stoplight Elements, not Swagger UI, so I disabled it and served a 4-line Swagger UI page (swagger-ui-dist from the jsDelivr CDN) pointing at `/openapi.json`.
  - [x] `GET /status`, its `200` response and JSON fields (`status` enum, `version`, `timestamp` date-time, `uptime` with descriptions, `required` list) appear accurately in the generated spec, plus a default error response (`application/problem+json`). *(Verified via `curl`; "Try it out" is stock Swagger UI behaviour and was not clicked in a browser in this sandbox.)*
  - [x] Updating route metadata automatically updates the docs. *(Changed `Summary`; `/openapi.json` reflected it after rebuild + restart. Go has no hot reload by default, rebuild took ~0.5 s.)*
  - [x] *Anti-Pattern Check:* No hand-written YAML/JSON spec; it is generated from the Go structs and `Operation` metadata at startup.
- **Observed Result:** `PASS (with caveat)` — The spec is generated natively by the framework, but **Swagger UI itself is not built in**: it needs a small hand-written HTML page (and, like FastAPI, loads assets from a CDN). Docs and spec are disabled in production with `APP_ENV=production` (verified: `/docs` and `/openapi.json` return `404`, `/status` still returns `200`). Alternative not tested: Gin + swaggo/swag generates Swagger UI but works from comment annotations plus a code-generation step (`swag init`), which is closer to the "manually synced" anti-pattern.

---

## 3. Evaluation Metrics

| Criterion | Metric / Observation | Rating (1–5) | Architectural & Developer Experience Notes |
| :--- | :--- | :---: | :--- |
| **Routing & Endpoint Ergonomics** | `GET /status` in ~25 lines incl. structs; JSON and 405 automatic | `4/5` | Standard-library routing with 405 for free. -1 for the output-wrapper struct and registration ceremony. |
| **Swagger / OpenAPI Fidelity** | Spec built in (OpenAPI 3.1, auto-sync); Swagger UI page is manual | `4/5` | Accurate spec from Go types. -1 because Swagger UI is not shipped with Huma (Stoplight Elements is). |
| **Schema & Response Typing** | Compile-time static types; struct tags for enum/docs; runtime validation of requests | `5/5` | Strongest guarantees: types checked at compile time and the schema derives from them. |
| **Setup & Config Overhead** | Time to first working endpoint & docs: **~10 mins** here (build 21 s) | `3/5` | Toolchain and module setup (incl. pinning for Go 1.22) cost most of the time. Normally faster with Go installed and proxy access. |
| **Team Velocity** | Verbose but explicit; excellent IDE type-safety; fast compiles (~0.5 s incremental) | `3/5` | More boilerplate than FastAPI/Fastify and a steeper curve (error handling, struct tags, concurrency). Good long-term maintainability. |

---

## 4. Technical Findings & Trade-Offs
- **Strengths:**
  - Tiny, fast, static binary: ~8 MB RSS, 5.6 MB stripped executable, trivial container image.
  - Compile-time typing; the OpenAPI 3.1 spec and error model come from the same Go types, so docs cannot drift for declared operations.
  - Automatic 405 with an `Allow` header from the stdlib router (Go 1.22+), no third-party router needed.
- **Risks / Limitations to Mitigate:**
  - Swagger UI is not built in with Huma; the spike uses a custom page that loads swagger-ui-dist from a CDN (self-host for offline use).
  - Spec and Swagger UI are exposed by default; gated here with `APP_ENV=production`. Confirm this is the access-control policy wanted for AREA.
  - Newer Huma versions require newer Go toolchains (v2.41 needs Go 1.26); pin versions and toolchain in CI.
  - Default `$schema` field and `Link` header in responses may surprise clients; configurable.
  - `go mod tidy` also tries to resolve Huma's test dependencies, which failed in my restricted network; irrelevant on a normal setup.
  - Higher boilerplate and learning curve for a team that mostly knows JS/Python.
- **Trade-Offs:**
  - Best runtime efficiency and type safety, in exchange for more verbose code and less turnkey Swagger integration.
  - Huma gives code-first docs without annotation code generation, but ships Stoplight rather than Swagger UI.

---

## 5. Conclusion & Recommendation
- **Verdict:** `Viable Alternative`
- **Summary Justification:** Go with Huma delivered a statically typed `/status` endpoint with automatic 405 handling and a generated OpenAPI 3.1 spec in 72 lines, but Swagger UI required a small manual page and setup took longer than with the other stacks. It is the strongest option on footprint and compile-time safety, and a good pick if performance and deployment size matter more than team velocity. Docker footprint remains to be measured with the provided Dockerfile before the final comparison.