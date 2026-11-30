import os
import sqlite3

if os.path.exists("area.db"):
    os.remove("area.db")
db = sqlite3.connect("area.db", isolation_level=None)
db.executescript(open("schema.sql").read())
db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Mail -> Discord', 'gmail.new_mail', '[\"discord.send_message\"]')")
db.execute("INSERT INTO events (workflow_id, external_id) VALUES (1, 'mail-1'), (1, 'mail-2')")
db.execute("INSERT INTO jobs (event_id) VALUES (1), (2)")

worker_a = sqlite3.connect("area.db", isolation_level=None, timeout=0)
worker_b = sqlite3.connect("area.db", isolation_level=None, timeout=0)

job_a = worker_a.execute("SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1").fetchone()[0]
job_b = worker_b.execute("SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1").fetchone()[0]
print("Without protection: A takes job", job_a, "and B takes job", job_b)

TAKE = "UPDATE jobs SET status = 'running' WHERE id = (SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1) RETURNING id"

worker_a.execute("BEGIN IMMEDIATE")
job_a = worker_a.execute(TAKE).fetchone()[0]
print("With protection: A takes job", job_a, "(its transaction is still open)")

try:
    worker_b.execute("BEGIN IMMEDIATE")
    print("B could write at the same time")
except sqlite3.OperationalError as e:
    print("B is blocked:", e)

worker_a.execute("COMMIT")
worker_b.execute("BEGIN IMMEDIATE")
job_b = worker_b.execute(TAKE).fetchone()[0]
worker_b.execute("COMMIT")
print("After A's COMMIT: B takes job", job_b)
