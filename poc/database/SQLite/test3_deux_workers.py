# Question 3 : deux workers peuvent-ils prendre le même job ?
import os
import sqlite3

if os.path.exists("area.db"):
    os.remove("area.db")
db = sqlite3.connect("area.db", isolation_level=None)
db.executescript(open("schema.sql").read())
db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Mail -> Discord', 'gmail.new_mail', '[\"discord.send_message\"]')")
db.execute("INSERT INTO events (workflow_id, external_id) VALUES (1, 'mail-1'), (1, 'mail-2')")
db.execute("INSERT INTO jobs (event_id) VALUES (1), (2)")   # 2 jobs en attente

# Deux workers = deux connexions séparées au même fichier
# timeout=0 : ne pas attendre si la base est verrouillée, renvoyer l'erreur tout de suite
worker_a = sqlite3.connect("area.db", isolation_level=None, timeout=0)
worker_b = sqlite3.connect("area.db", isolation_level=None, timeout=0)

# --- Sans protection : chacun demande "le premier job en attente"
job_a = worker_a.execute("SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1").fetchone()[0]
job_b = worker_b.execute("SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1").fetchone()[0]
print("Sans protection : A prend le job", job_a, "et B prend le job", job_b)

# --- Avec protection : SQLite n'a pas de SKIP LOCKED.
# On prend le job ET on le marque "running" dans la même requête, dans une transaction d'écriture.
TAKE = "UPDATE jobs SET status = 'running' WHERE id = (SELECT id FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1) RETURNING id"

worker_a.execute("BEGIN IMMEDIATE")            # A ouvre une transaction d'écriture
job_a = worker_a.execute(TAKE).fetchone()[0]
print("Avec protection : A prend le job", job_a, "(et sa transaction est encore ouverte)")

try:
    worker_b.execute("BEGIN IMMEDIATE")        # B veut écrire en même temps
    print("B a pu écrire en même temps")
except sqlite3.OperationalError as e:
    print("B est bloqué :", e)                 # un seul écrivain à la fois dans tout le fichier

worker_a.execute("COMMIT")                     # A a fini
worker_b.execute("BEGIN IMMEDIATE")
job_b = worker_b.execute(TAKE).fetchone()[0]
worker_b.execute("COMMIT")
print("Après le COMMIT de A : B prend le job", job_b)
