# Spike report: SQLite as the AREA system of record

| | |
|---|---|
| Epic | Technology selection (persistence) |
| Author | Anastasia Poirier |
| Date | 2026-11-30 |
| Time spent | 1h |
| Code | [`poc/database/SQLite/`](README.md) |

## 1. Question

Can SQLite alone hold the AREA data (workflows, received events, the job queue) while guaranteeing, at the database level, that:

1. an invalid workflow is rejected when it is saved,
2. an event received twice triggers its workflow only once,
3. two workers never execute the same job?

Same questions as the [PostgreSQL spike](../postgreSQL/SPIKE_REPORT.md), so the answers can be compared.

## 2. What we did

- Used SQLite 3.46 through Python's built-in `sqlite3` module: no server, no Docker, no dependency.
- Adapted `schema.sql` from the PostgreSQL spike (`STRICT` tables, JSON as `TEXT` with `CHECK`).
- Wrote one short Python script per question, with two connections to the same file to play two workers.
- Checked the behaviour without `STRICT` and without `PRAGMA foreign_keys`.

Not built: authentication, OAuth tokens, real services, a real worker loop, two containers sharing the file.

## 3. Findings

| # | Question | Result | How |
|---|---|---|---|
| 1 | Reject an invalid workflow | ✅ Proven | `NOT NULL`, `CHECK`, JSON functions in `CHECK`, `STRICT` for types |
| 2 | Store a duplicate event once | ✅ Proven | `UNIQUE (workflow_id, external_id)` + `ON CONFLICT DO NOTHING` |
| 2b | No event for a missing workflow | ⚠️ Only if switched on | Ignored by default, works after `PRAGMA foreign_keys = ON` (per connection) |
| 3 | Two workers never take the same job | ⚠️ Proven, but serialized | `BEGIN IMMEDIATE` + `UPDATE ... RETURNING`: no duplicate, but B is blocked (`database is locked`) until A commits |

Evidence: the output of each script is in the [README](README.md#results).

## 4. Claims from the stack analysis, checked

| Claim (Critical Stack Analysis, 4.3) | Status |
|---|---|
| Zero-ops, ideal for tests and PoCs | Confirmed: nothing to install or start |
| A single writer | Confirmed: `database is locked` for worker B while worker A holds a write transaction |
| Sharing the file between an API container and a worker container over a volume is fragile | Not tested |
| Concurrency semantics change with WAL | Not tested (default journal mode used) |
| Limited `ALTER` support complicates migrations | Not tested |
| Acceptable for tests, risky as the main store if an async worker is added | Confirmed by question 3 |

## 5. Other things learned

- Safe behaviour is opt-in: `STRICT` for types and `PRAGMA foreign_keys = ON` for foreign keys. Forgetting either fails silently.
- No `FOR UPDATE SKIP LOCKED`: a job is claimed with an atomic `UPDATE ... RETURNING`, which works only because writes are serialized.
- No JSON or boolean types: everything is checked with `CHECK`.

## 6. Recommendation

SQLite is a good fit for unit tests and local experiments, not for the main AREA store. AREA needs the hook and the workers to write in parallel, and SQLite allows one writer for the whole file. Its integrity guarantees also depend on settings that are off by default.

## 7. Open points

- Could still be used for fast tests, but behaviour differs from PostgreSQL (types, `SKIP LOCKED`, JSON), so tests may pass on SQLite and fail in production.
