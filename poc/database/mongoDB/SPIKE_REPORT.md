# Spike report: MongoDB as the AREA system of record

| | |
|---|---|
| Epic | Technology selection (persistence) |
| Author | Anastasia Poirier |
| Date | 2026-11-30 |
| Time spent | 1h |
| Code | [`poc/database/mongoDB/`](README.md) |

## 1. Question

Can MongoDB alone hold the AREA data (workflows, received events, the job queue) while guaranteeing, at the database level, that:

1. an invalid workflow is rejected when it is saved,
2. an event received twice triggers its workflow only once,
3. two workers never execute the same job?

Same questions as the [PostgreSQL spike](../postgreSQL/SPIKE_REPORT.md), so the answers can be compared.

## 2. What we did

- Ran MongoDB 8.0 in Docker Compose (standalone server, no replica set), with mongo-express to inspect the data.
- Created the collections, a `$jsonSchema` validator and a unique index in `schema.py`.
- Wrote one short Python script per question (`pymongo`).
- Checked a multi-document transaction on the standalone server.

Not built: authentication, OAuth tokens, real services, a real worker loop.

## 3. Findings

| # | Question | Result | How |
|---|---|---|---|
| 1 | Reject an invalid workflow | ✅ Proven | `$jsonSchema` validator: `required`, `minLength`, `minItems`, `bsonType` |
| 2 | Store a duplicate event once | ✅ Proven | Unique index on `(workflow_id, external_id)` + `upsert` with `$setOnInsert` |
| 2b | No event for a missing workflow | ❌ Not possible | No foreign keys: the orphan event is accepted |
| 3 | Two workers never take the same job | ✅ Proven | `find_one_and_update` finds and claims the job atomically: A gets job 1, B gets job 2 |

Evidence: the output of each script is in the [README](README.md#results).

## 4. Claims from the stack analysis, checked

| Claim (Critical Stack Analysis, 4.4) | Status |
|---|---|
| A workflow as one document is natural and flexible | Confirmed, but the validator has to describe the shape anyway, so the flexibility is given back |
| Referential integrity is your job | Confirmed: an event for a missing workflow is accepted |
| Uniqueness for event dedupe needs careful indexes | Confirmed: works with a unique index, which must be created by a setup script |
| Multi-document transactions require a replica set, which complicates Compose | Confirmed: `Transaction numbers are only allowed on a replica set member or mongos` |
| Licensing (SSPL) may matter for hosting | Not tested |

## 5. Other things learned

- No default values: `enabled` is absent unless the code sets it.
- The validator and the indexes are not part of the data: if the setup script does not run, MongoDB accepts anything.
- Atomicity is per document. `find_one_and_update` is enough for a job queue, but anything touching two documents at once needs a transaction, so a replica set.

## 6. Recommendation

MongoDB can do the job, but the database gives fewer guarantees than PostgreSQL: integrity between collections, defaults and multi-document atomicity move into the application code. AREA data is small and relational (users, services, workflows, events, jobs), so the document model brings little in return. Not recommended as the main store.

## 7. Open points

- If chosen anyway: a replica set in Compose (one node is enough) to enable transactions.
- SSPL licence check for the hosting target.
