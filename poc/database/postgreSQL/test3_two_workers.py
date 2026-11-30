import psycopg

URL = "postgresql://caca:caca@localhost:5433/caca"
db = psycopg.connect(URL, autocommit=True)

db.execute("DROP TABLE IF EXISTS jobs, events, workflows")
db.execute(open("schema.sql").read())
db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Mail -> Discord', 'gmail.new_mail', '[\"discord.send_message\"]')")
db.execute("INSERT INTO events (workflow_id, external_id) VALUES (1, 'mail-1'), (1, 'mail-2')")
db.execute("INSERT INTO jobs (event_id) VALUES (1), (2)")

worker_a = psycopg.connect(URL)
worker_b = psycopg.connect(URL)

job_a = worker_a.execute("SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1").fetchone()[0]
job_b = worker_b.execute("SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1").fetchone()[0]
print("Without protection: A takes job", job_a, "and B takes job", job_b)
worker_a.rollback()
worker_b.rollback()

job_a = worker_a.execute("SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED").fetchone()[0]
job_b = worker_b.execute("SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED").fetchone()[0]
print("With SKIP LOCKED: A takes job", job_a, "and B takes job", job_b)
