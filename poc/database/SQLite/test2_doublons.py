# Question 2 : un événement reçu deux fois est-il enregistré une seule fois ?
import os
import sqlite3

if os.path.exists("area.db"):
    os.remove("area.db")
db = sqlite3.connect("area.db", isolation_level=None)
db.executescript(open("schema.sql").read())
db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Mail -> Discord', 'gmail.new_mail', '[\"discord.send_message\"]')")

# On reçoit le mail "mail-123" deux fois
db.execute("INSERT INTO events (workflow_id, external_id) VALUES (1, 'mail-123') ON CONFLICT DO NOTHING")
db.execute("INSERT INTO events (workflow_id, external_id) VALUES (1, 'mail-123') ON CONFLICT DO NOTHING")

# Combien de fois est-il en base ?
nombre = db.execute("SELECT count(*) FROM events").fetchone()[0]
print("Événement envoyé 2 fois, enregistré", nombre, "fois")

# Un événement pour un workflow qui n'existe pas (le 99)
# Piège : SQLite ignore les clés étrangères tant qu'on ne les active pas
db.execute("INSERT INTO events (workflow_id, external_id) VALUES (99, 'mail-1')")
print("Workflow inexistant, clés étrangères NON activées : accepté  <-- PROBLÈME")

db.execute("PRAGMA foreign_keys = ON")   # à refaire à chaque connexion
try:
    db.execute("INSERT INTO events (workflow_id, external_id) VALUES (99, 'mail-2')")
    print("Workflow inexistant, clés étrangères activées : accepté  <-- PROBLÈME")
except sqlite3.Error:
    print("Workflow inexistant, clés étrangères activées : refusé")
