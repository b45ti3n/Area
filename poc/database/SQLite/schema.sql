-- STRICT : sans ce mot, SQLite accepte n'importe quel type dans n'importe quelle colonne
-- (par exemple 'abc' dans une colonne INTEGER).
-- SQLite n'a pas de type JSON ni BOOLEAN : JSON en TEXT vérifié par CHECK, booléen en 0/1.

CREATE TABLE workflows (
    id         INTEGER PRIMARY KEY,   -- rempli automatiquement
    user_id    INTEGER NOT NULL,
    name       TEXT NOT NULL CHECK (name <> ''),
    trigger    TEXT NOT NULL,
    reactions  TEXT NOT NULL CHECK (json_valid(reactions) AND json_type(reactions) = 'array' AND json_array_length(reactions) > 0),
    enabled    INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1))
) STRICT;

CREATE TABLE events (
    id           INTEGER PRIMARY KEY,
    workflow_id  INTEGER NOT NULL REFERENCES workflows(id),
    external_id  TEXT NOT NULL CHECK (external_id <> ''),
    received_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (workflow_id, external_id)
) STRICT;

-- File de jobs : chaque événement à traiter devient un job.
CREATE TABLE jobs (
    id        INTEGER PRIMARY KEY,
    event_id  INTEGER NOT NULL REFERENCES events(id),
    status    TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'done'))
) STRICT;
