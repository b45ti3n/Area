import os
import sqlite3

if os.path.exists("area.db"):
    os.remove("area.db")
db = sqlite3.connect("area.db", isolation_level=None)
db.executescript(open("schema.sql").read())
db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Mail -> Discord', 'gmail.new_mail', '[\"discord.send_message\"]')")

db.execute("INSERT INTO events (workflow_id, external_id) VALUES (1, 'mail-123') ON CONFLICT DO NOTHING")
db.execute("INSERT INTO events (workflow_id, external_id) VALUES (1, 'mail-123') ON CONFLICT DO NOTHING")

count = db.execute("SELECT count(*) FROM events").fetchone()[0]
print("Event sent 2 times, stored", count, "time(s)")

db.execute("INSERT INTO events (workflow_id, external_id) VALUES (99, 'mail-1')")
print("Missing workflow, foreign keys OFF: accepted  <-- PROBLEM")

db.execute("PRAGMA foreign_keys = ON")
try:
    db.execute("INSERT INTO events (workflow_id, external_id) VALUES (99, 'mail-2')")
    print("Missing workflow, foreign keys ON: accepted  <-- PROBLEM")
except sqlite3.Error:
    print("Missing workflow, foreign keys ON: rejected")
