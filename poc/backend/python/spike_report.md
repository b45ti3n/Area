# Backend Technology Spike Report: Python (FastAPI)

- **Author:** Bastien
- **Date:** 2026-11-29
- **Time-Box:** 30 Minutes
- **Candidate Stack:** Python 3.12 + FastAPI 0.165 + Pydantic 2.14 + Uvicorn 0.55 (Starlette 1.10)

---

## 1. Spike Objective
Evaluate **Python (FastAPI)** as a candidate for the AREA application server. Specifically, verify its ability to satisfy the core architectural and security constraints of the project:
1. Creation of a `/status` route.
2. API documentation generation (Swagger UI).

---

## 2. Checkpoints & Validation Criteria

### Checkpoint 1: `/status` Route & Health Check Endpoint
- **Goal:** Bootstrap the application server from scratch and expose a `GET /status` endpoint returning a structured JSON health payload (service status, uptime/timestamp, version) with proper HTTP status codes.
- **Validation Criteria:**
  - [x] Server initializes and responds to `GET /status` with `200 OK` and a valid `application/json` payload within 10 minutes. *(`{"status":"ok","version":"1.0.0","timestamp":"2026-11-29T16:29:01.675977Z","uptime":2.80}`; venv + install took ~6 s.)*
  - [x] Response model/schema is explicitly typed or validated. *(Pydantic `StatusResponse` with a `Literal["ok"]` status and a real `datetime`; used as `response_model`, so output is validated and filtered.)*
  - [x] Unsupported HTTP methods on `/status` are rejected with `405 Method Not Allowed`. *(`POST`, `PUT`, `DELETE` all return `405` with `Allow: GET`, with zero extra code.)*
  - [x] *Anti-Pattern Check:* Does **not** require excessive boilerplate, manual header serialization, or complex routing configuration. *(One decorated function; JSON serialization and headers are automatic.)*
- **Observed Result:** `PASS` — Complete server with model, docs and env toggle is **44 lines** in a single `main.py`. No friction: 405 handling is built in. Minor point: the start command is `uvicorn main:app`, so an ASGI server must be installed and run separately from the framework.

### Checkpoint 2: Automated API Documentation & Swagger UI
- **Goal:** Generate and serve interactive Swagger UI documentation reflecting the `/status` route, its HTTP methods, and its JSON response schema.
- **Validation Criteria:**
  - [x] Browsable Swagger UI is auto-generated and accessible (`/docs`, HTTP 200 `text/html`) along with the OpenAPI spec (`/openapi.json`, OpenAPI 3.1.0). Zero configuration.
  - [x] `GET /status`, its `200` response and the JSON fields (`status` const `ok`, `version`, `timestamp` date-time, `uptime` with description, `required` list) appear accurately in the generated spec via a `$ref` to `StatusResponse`. *(Verified via `curl`; "Try it out" is stock Swagger UI behaviour and was not clicked in a browser in this sandbox.)*
  - [x] Updating route metadata automatically updates the docs. *(Changed `summary` to "Service health probe"; `/openapi.json` reflected it on restart. `--reload` would make this live.)*
  - [x] *Anti-Pattern Check:* No hand-written YAML/JSON spec; it is generated from type hints and the Pydantic model.
- **Observed Result:** `PASS` — Swagger UI is **built in** (no plugin). Caveat: the default `/docs` page loads Swagger UI assets from the jsDelivr CDN, so it renders blank on an offline or restricted network unless assets are self-hosted. Docs and `/openapi.json` can be disabled in one line (`docs_url=None, openapi_url=None`); verified with `APP_ENV=production`, where both return `404` and `/status` still returns `200`.

---

## 3. Evaluation Metrics

| Criterion | Metric / Observation | Rating (1–5) | Architectural & Developer Experience Notes |
| :--- | :--- | :---: | :--- |
| **Routing & Endpoint Ergonomics** | `GET /status` in ~10 lines incl. model; JSON and 405 automatic | `5/5` | Decorator-based routing, nothing to hand-write. |
| **Swagger / OpenAPI Fidelity** | Built-in, auto-sync with route & Pydantic schema, OpenAPI 3.1 | `5/5` | Accurate, with reusable `components/schemas`. Minor: auto `operationId` is verbose (`get_status_status_get`). |
| **Schema & Response Typing** | Native Pydantic validation, type hints drive everything | `5/5` | Strongest of the two spikes: same model validates, serializes and documents. |
| **Setup & Config Overhead** | Time to first working endpoint & docs: **~5 mins** (install 6 s) | `4/5` | Needs a venv/dependency manager and a separate ASGI server (uvicorn). |
| **Team Velocity** | Very low boilerplate; excellent IDE type-safety/autocomplete | `5/5` | Type hints are enforced at runtime, so editor support and validation agree. Python is also a natural fit for data and integration work. |

---

## 4. Technical Findings & Trade-Offs
- **Strengths:**
  - Minimal boilerplate: typed `GET /status` with automatic 405, OpenAPI 3.1 and Swagger UI in 44 lines, with docs built into the framework.
  - One Pydantic model drives validation, serialization and documentation, so docs cannot drift from behaviour.
  - Small memory footprint (~50 MB RSS) and fast install.
- **Risks / Limitations to Mitigate:**
  - Swagger UI and `/openapi.json` are public by default. The spike gates them with `APP_ENV=production`; confirm this is the access-control policy wanted for AREA.
  - `/docs` depends on a public CDN for its JavaScript/CSS; self-host the assets if the server must run offline.
  - Async discipline: blocking calls (e.g. sync HTTP clients to external services) inside `async def` handlers stall the event loop. Use `def` handlers, async clients or a thread pool.
  - Python runtime concerns: dependency pinning (venv/lockfile) and typically lower raw throughput than Node/Go.
- **Trade-Offs:**
  - Fastest and most complete developer experience for typed APIs, in exchange for a separate ASGI server process and Python packaging overhead.
  - Strict typing needs a model up front even for simple endpoints, but that is the same model that generates the docs.

---

## 5. Conclusion & Recommendation
- **Verdict:** `Recommended`
- **Summary Justification:** FastAPI delivered a typed, validated `/status` endpoint with automatic 405 handling and built-in Swagger UI/OpenAPI 3.1 in about 5 minutes and 44 lines, with no friction on either checkpoint. Its Pydantic-driven typing is the main advantage over the Fastify spike, which needed an explicit 405 route and plugins for docs. Docker footprint remains to be measured with the provided Dockerfile before the final stack comparison.