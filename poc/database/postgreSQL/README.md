# PoC: PostgreSQL

Exploratory code for the persistence choice. It answers three questions that matter for AREA, with one small script per question.

| # | Question | Script |
|---|---|---|
| 1 | Does the database reject an invalid workflow at save time? | `test1_validation.py` |
| 2 | Is an event received twice stored only once? | `test2_doublons.py` |
| 3 | Can two workers pick the same job? | `test3_deux_workers.py` |

## Run it

Prerequisites: Docker and Python 3.

```sh
docker compose up -d                      # PostgreSQL on localhost:5433, Adminer on localhost:8080
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python test1_validation.py
.venv/bin/python test2_doublons.py
.venv/bin/python test3_deux_workers.py
```

Each script drops the tables and recreates them from `schema.sql`, so the scripts can run in any order and as many times as needed.

## Schema

`schema.sql` holds three tables:

| Table | Role | Rules enforced by the database |
|---|---|---|
| `workflows` | One workflow: owner, name, trigger, reactions, enabled | `NOT NULL` on required fields, `CHECK` non-empty name, `reactions` is `jsonb` and must be a non-empty array, `enabled` defaults to `true` |
| `events` | An event received from a service (for example a Gmail message id) | `REFERENCES workflows(id)` (no event for a missing workflow), `UNIQUE (workflow_id, external_id)` (no duplicate event) |
| `jobs` | Queue of events waiting to be processed | `REFERENCES events(id)`, `status` is `pending` or `done` |

## Results

### 1. Validation at save time

```
Workflow correct : accepté
Nom vide : refusé
Sans réaction : refusé
```

Tested by hand in `psql` as well:

| Case | Result | Rule that blocked it |
|---|---|---|
| Valid workflow | Accepted | |
| Empty name | Rejected | `CHECK (name <> '')` |
| Empty reactions `[]` | Rejected | `CHECK` on `reactions` |
| Missing trigger | Rejected | `NOT NULL` |
| Invalid JSON (`'kfjh'`) | Rejected | `jsonb` type |

Nothing invalid is stored, not even partially.

### 2. Event deduplication

```
Événement envoyé 2 fois, enregistré 1 fois
```

- Without `ON CONFLICT`, the second insert raises `duplicate key value violates unique constraint`.
- With `ON CONFLICT DO NOTHING`, the duplicate is ignored without an error.
- With `ON CONFLICT DO NOTHING RETURNING id`, the code knows in one query whether the event is new (an id comes back) or a duplicate (nothing comes back). There is no "check then insert" race between two workers.
- An event for a workflow that does not exist is rejected by the foreign key.

### 3. Two workers on the same queue

```
Sans protection : A prend le job 1 et B prend le job 1
Avec SKIP LOCKED : A prend le job 1 et B prend le job 2
```

- Without protection, both workers read the same pending job, so the reaction would run twice.
- With `SELECT ... FOR UPDATE SKIP LOCKED`, worker A locks its job and worker B skips to the next one. The queue can live in PostgreSQL without an extra tool.

## Limits and edge cases found

- **The database checks the shape, not the meaning.** It rejects an empty reaction list but accepts `"prout"` as a trigger. Whether a trigger or reaction exists in AREA must be checked in the application.
- **Locks last for the whole transaction.** With `FOR UPDATE`, the job stays locked while the reaction runs. A slow API call keeps a transaction open. The real worker should mark the job as taken and commit quickly instead of holding the lock during the call.
- **Failed inserts consume ids.** Identity values are unique but can have gaps (1, 5, 7). Code must never assume consecutive ids.
- **Pin the image version.** `image: postgres` pulled version 19 (`latest`). The Compose file now uses `postgres:19`.
- **Port conflict.** A PostgreSQL installed on the host already used port 5432, so the container is exposed on 5433.
- **No volume.** Data is lost when the container is recreated. Fine for a PoC, the real Compose file needs a named volume.

## Verdict

PostgreSQL answers the three questions with the database alone: validation, deduplication and a safe job queue need no extra code or extra service.
