# Spike report: PostgreSQL as the AREA system of record

| | |
|---|---|
| Epic | Technology selection (persistence) |
| Author | Anastasia Poirier |
| Date | 2026-11-30 |
| Time spent | 45min |
| Code | [`poc/database/postgreSQL/`](README.md) |

## 1. Question

Can PostgreSQL alone hold the AREA data (workflows, received events, the job queue) while guaranteeing, at the database level, that:

1. an invalid workflow is rejected when it is saved,
2. an event received twice triggers its workflow only once,
3. two workers never execute the same job?

These three points come from the subject (structural validity at save time) and from the hook design (polling can deliver the same event twice, and several workers may run at once).

## 2. What we did

- Ran PostgreSQL 19 in Docker Compose, with Adminer to inspect the data.
- Wrote the schema by hand in `psql` first, then kept it in `schema.sql`: `workflows`, `events`, `jobs`.
- Tested each question by hand in `psql`, then wrote one short Python script per question (`psycopg`) so anyone can replay it.

Not built: authentication, OAuth tokens, real services, a real worker loop. They are outside the question.

## 3. Findings

| # | Question | Result | How |
|---|---|---|---|
| 1 | Reject an invalid workflow | ✅ Proven | `NOT NULL`, `CHECK (name <> '')`, `jsonb` rejects invalid JSON, `CHECK` requires a non-empty reaction array |
| 2 | Store a duplicate event once | ✅ Proven | `UNIQUE (workflow_id, external_id)` + `INSERT ... ON CONFLICT DO NOTHING RETURNING id` tells the code in one atomic query whether to run the workflow |
| 2b | No event for a missing workflow | ✅ Proven | Foreign key `REFERENCES workflows(id)` |
| 3 | Two workers never take the same job | ✅ Proven | Without locking, both workers read job 1. With `FOR UPDATE SKIP LOCKED`, A gets job 1 and B gets job 2 |

Evidence: the output of each script and the `psql` errors are in the [README](README.md#results).

## 4. Claims from the stack analysis, checked

| Claim (Critical Stack Analysis, 4.1) | Status |
|---|---|
| Constraints, unique event IDs | Verified (questions 1 and 2) |
| JSONB for node configuration | Verified: stored, validated as JSON, shape checked with `CHECK` |
| Row locking and `SKIP LOCKED` for queues | Verified (question 3) |
| One database can cover data, queue and sessions | Data and queue verified. Sessions not tested |
| pgcrypto / envelope encryption for tokens | Not tested |
| Edge case: JSONB tempts you to skip modelling, decide which invariants live in SQL | Confirmed: SQL checks the shape, but accepts `"prout"` as a trigger. The application must check that triggers and reactions exist |
| Edge case: long-running transactions hold locks | Confirmed in the design: `FOR UPDATE` holds the lock while the reaction runs. The worker must claim and commit quickly, not hold the lock during the API call |
| Edge case: migrations run by several containers race | Not tested |

## 5. Other things learned

- Identity ids have gaps after failed inserts (1, 5, 7). Never rely on consecutive ids.
- `image: postgres` pulled `latest` (19). Pin the version.
- Port 5432 can clash with a PostgreSQL installed on the host: expose another host port.
- Without a named volume, data disappears when the container is recreated.

## 6. Recommendation

PostgreSQL is a strong candidate. The three critical guarantees hold with the database alone, without extra code or an extra service for the queue. The final choice waits for the MongoDB and SQLite spikes, which run the same three tests.

## 7. Open points (for the decision or for the MVP)

- Token encryption: `pgcrypto` or application-level encryption.
- Migrations at start-up with several containers: pick a migration tool and run it once (dedicated job or advisory lock).
- Worker design: claim the job (`status = 'running'`) and commit, then call the API, with a timeout to release stuck jobs.
