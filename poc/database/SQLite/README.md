# PoC: SQLite

Exploratory code for the persistence choice. Same three questions and same scripts as the [PostgreSQL PoC](../postgreSQL/README.md), so the results can be compared.

| # | Question | Script |
|---|---|---|
| 1 | Does the database reject an invalid workflow at save time? | `test1_validation.py` |
| 2 | Is an event received twice stored only once? | `test2_doublons.py` |
| 3 | Can two workers pick the same job? | `test3_deux_workers.py` |

## Run it

Prerequisites: Python 3 only. SQLite has no server: the database is the file `area.db`, and the `sqlite3` module ships with Python. No Docker, no dependency to install.

```sh
python3 test1_validation.py
python3 test2_doublons.py
python3 test3_deux_workers.py
```

Each script deletes `area.db` and recreates the tables from `schema.sql`, so the scripts can run in any order.

## Schema

`schema.sql` holds the same three tables as the PostgreSQL PoC, adapted to SQLite:

| Table | Role | Rules enforced by the database |
|---|---|---|
| `workflows` | One workflow: owner, name, trigger, reactions, enabled | `NOT NULL`, `CHECK` non-empty name, `reactions` must be valid JSON, an array, non-empty (`json_valid`, `json_type`, `json_array_length`), `enabled` defaults to 1 |
| `events` | An event received from a service | `REFERENCES workflows(id)` (only if foreign keys are switched on), `UNIQUE (workflow_id, external_id)` |
| `jobs` | Queue of events waiting to be processed | `REFERENCES events(id)`, `status` is `pending`, `running` or `done` |

Differences with PostgreSQL:
- No `JSON` or `BOOLEAN` type: JSON is `TEXT` checked by `CHECK`, booleans are `0`/`1`.
- Tables are declared `STRICT`. Without it, SQLite stores any value in any column.

## Results

### 1. Validation at save time

```
Workflow correct : accepté
Nom vide : refusé
Sans réaction : refusé
user_id = 'abc' : refusé
```

The rejection of `user_id = 'abc'` depends on `STRICT`. Checked without it: `CREATE TABLE t (n INTEGER)` then `INSERT INTO t VALUES ('abc')` is accepted and stored as `text`.

### 2. Event deduplication

```
Événement envoyé 2 fois, enregistré 1 fois
Workflow inexistant, clés étrangères NON activées : accepté  <-- PROBLÈME
Workflow inexistant, clés étrangères activées : refusé
```

- `UNIQUE` + `ON CONFLICT DO NOTHING` work as in PostgreSQL (`RETURNING` too).
- **Foreign keys are off by default.** `REFERENCES` is ignored until `PRAGMA foreign_keys = ON` is run, and it must be run on every new connection.

### 3. Two workers on the same queue

```
Sans protection : A prend le job 1 et B prend le job 1
Avec protection : A prend le job 1 (et sa transaction est encore ouverte)
B est bloqué : database is locked
Après le COMMIT de A : B prend le job 2
```

- Without protection, both workers read the same pending job.
- SQLite has no `FOR UPDATE SKIP LOCKED`. The job is claimed with one `UPDATE ... RETURNING id` inside a write transaction (`BEGIN IMMEDIATE`).
- **Only one writer at a time for the whole file.** While A holds its write transaction, B cannot write at all, even to take another job: `database is locked`. B gets job 2 only after A commits. With PostgreSQL, A and B worked in parallel.

## Limits and edge cases found

- **Single writer.** One write transaction at a time for the whole database. Workers wait for each other (or fail with `database is locked` when the wait times out).
- **Foreign keys off by default.** Forgetting the `PRAGMA` on one connection silently accepts orphan rows.
- **Loose typing without `STRICT`.** `'abc'` in an `INTEGER` column is accepted.
- **No JSON or boolean types.** JSON validity and shape must be written as `CHECK` with JSON functions.
- **Sharing the file between containers** (API container and worker container on a volume) was not tested. The stack analysis calls it fragile.

## Verdict

SQLite answers the three questions with zero setup, which makes it good for tests and local prototypes. But its safe defaults must be switched on by hand (`STRICT`, `foreign_keys`), and the single writer means workers cannot claim jobs in parallel. Risky as the main store once an async worker is added.
