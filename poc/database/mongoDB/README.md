# PoC: MongoDB

Exploratory code for the persistence choice. Same three questions and same scripts as the [PostgreSQL PoC](../postgreSQL/README.md), so the results can be compared.

| # | Question | Script |
|---|---|---|
| 1 | Does the database reject an invalid workflow at save time? | `test1_validation.py` |
| 2 | Is an event received twice stored only once? | `test2_doublons.py` |
| 3 | Can two workers pick the same job? | `test3_deux_workers.py` |

## Run it

Prerequisites: Docker and Python 3.

```sh
docker compose up -d                      # MongoDB on localhost:27017, mongo-express on localhost:8081
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python test1_validation.py
.venv/bin/python test2_doublons.py
.venv/bin/python test3_deux_workers.py
```

Each script calls `reset()` from `schema.py`, which drops the `area` database and recreates the collections, so the scripts can run in any order.

## Schema

MongoDB has no tables. `schema.py` creates three collections of documents:

| Collection | Role | Rules enforced by the database |
|---|---|---|
| `workflows` | One workflow: owner, name, trigger, reactions, enabled | `$jsonSchema` validator: required fields, typed fields, non-empty name, `reactions` is a non-empty array |
| `events` | An event received from a service | Unique index on `(workflow_id, external_id)` |
| `jobs` | Queue of events waiting to be processed | None |

## Results

### 1. Validation at save time

```
Workflow correct : accepté
Nom vide : refusé
Sans réaction : refusé
Champ enabled du workflow correct : absent
```

| Case | Result | Rule that blocked it |
|---|---|---|
| Valid workflow | Accepted | |
| Empty name | Rejected | `minLength: 1` |
| Empty reactions `[]` | Rejected | `minItems: 1` |
| Missing trigger | Rejected | `required` |
| `enabled` not given | Stored **without** the field | MongoDB has no default values |

### 2. Event deduplication

```
Événement envoyé 2 fois, enregistré 1 fois
Événement d'un workflow inexistant : accepté  <-- pas de clé étrangère
```

- The unique index blocks the duplicate. `update_one(..., {"$setOnInsert": ...}, upsert=True)` plays the role of `ON CONFLICT DO NOTHING`: insert only if absent, no error.
- **An event pointing to a workflow that does not exist is accepted.** MongoDB has no foreign keys: referential integrity is the application's job.

### 3. Two workers on the same queue

```
Sans protection : A prend le job 1 et B prend le job 1
Avec find_one_and_update : A prend le job 1 et B prend le job 2
```

- Without protection, both workers read the same pending job.
- With `find_one_and_update`, finding the job and marking it `running` is one atomic operation on one document, so worker B gets the next job.

## Limits and edge cases found

- **No foreign keys.** Orphan events are accepted (see question 2). Every delete of a workflow must clean its events and jobs in code.
- **No default values.** `enabled` is missing unless the code sets it. Every reader must handle the missing field, or every writer must set it.
- **Multi-document transactions need a replica set.** Checked on this standalone server: `Transaction numbers are only allowed on a replica set member or mongos`. Creating a workflow and its first job atomically would need a replica set in Compose (extra configuration and an init step).
- **The validator is optional.** Without `validator=` in `create_collection`, MongoDB accepts any document. The rules live in a setup script that must run before the application.
- **Licence.** MongoDB is under SSPL, which may matter for hosting (not tested, from the stack analysis).

## Verdict

MongoDB answers the three questions, but with less help from the database than PostgreSQL: no foreign keys, no defaults, and no multi-document transactions without a replica set. The data model of AREA (users, services, workflows, events, jobs) is relational, so the document flexibility brings little here.
