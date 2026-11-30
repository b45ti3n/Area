# Question 1 : la base refuse-t-elle un workflow invalide ?
import os
import sqlite3

# On repart de zéro : SQLite = un fichier, on le supprime et on recrée les tables
if os.path.exists("area.db"):
    os.remove("area.db")
db = sqlite3.connect("area.db", isolation_level=None)   # isolation_level=None : chaque requête est validée tout de suite
db.executescript(open("schema.sql").read())

# Un workflow correct
db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Mail -> Discord', 'gmail.new_mail', '[\"discord.send_message\"]')")
print("Workflow correct : accepté")

# Un workflow avec un nom vide
try:
    db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, '', 'gmail.new_mail', '[\"discord.send_message\"]')")
    print("Nom vide : accepté  <-- PROBLÈME")
except sqlite3.Error:
    print("Nom vide : refusé")

# Un workflow sans réaction
try:
    db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Test', 'gmail.new_mail', '[]')")
    print("Sans réaction : accepté  <-- PROBLÈME")
except sqlite3.Error:
    print("Sans réaction : refusé")

# Un user_id qui n'est pas un nombre (refusé seulement grâce à STRICT)
try:
    db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES ('abc', 'Test', 'gmail.new_mail', '[\"discord.send_message\"]')")
    print("user_id = 'abc' : accepté  <-- PROBLÈME")
except sqlite3.Error:
    print("user_id = 'abc' : refusé")
