import os
import sqlite3

if os.path.exists("area.db"):
    os.remove("area.db")
db = sqlite3.connect("area.db", isolation_level=None)
db.executescript(open("schema.sql").read())

db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Mail -> Discord', 'gmail.new_mail', '[\"discord.send_message\"]')")
print("Valid workflow: accepted")

try:
    db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, '', 'gmail.new_mail', '[\"discord.send_message\"]')")
    print("Empty name: accepted  <-- PROBLEM")
except sqlite3.Error:
    print("Empty name: rejected")

try:
    db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Test', 'gmail.new_mail', '[]')")
    print("No reaction: accepted  <-- PROBLEM")
except sqlite3.Error:
    print("No reaction: rejected")

try:
    db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES ('abc', 'Test', 'gmail.new_mail', '[\"discord.send_message\"]')")
    print("user_id = 'abc': accepted  <-- PROBLEM")
except sqlite3.Error:
    print("user_id = 'abc': rejected")
