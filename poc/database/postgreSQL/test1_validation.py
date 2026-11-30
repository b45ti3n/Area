import psycopg

db = psycopg.connect("postgresql://caca:caca@localhost:5433/caca", autocommit=True)

db.execute("DROP TABLE IF EXISTS jobs, events, workflows")
db.execute(open("schema.sql").read())

db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Mail -> Discord', 'gmail.new_mail', '[\"discord.send_message\"]')")
print("Workflow correct : accepté")

try:
    db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, '', 'gmail.new_mail', '[\"discord.send_message\"]')")
    print("Nom vide : accepté  <-- PROBLÈME")
except psycopg.Error:
    print("Nom vide : refusé")

try:
    db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Test', 'gmail.new_mail', '[]')")
    print("Sans réaction : accepté  <-- PROBLÈME")
except psycopg.Error:
    print("Sans réaction : refusé")
