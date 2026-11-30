import psycopg

db = psycopg.connect("postgresql://caca:caca@localhost:5433/caca", autocommit=True)

db.execute("DROP TABLE IF EXISTS jobs, events, workflows")
db.execute(open("schema.sql").read())
db.execute("INSERT INTO workflows (user_id, name, trigger, reactions) VALUES (1, 'Mail -> Discord', 'gmail.new_mail', '[\"discord.send_message\"]')")

db.execute("INSERT INTO events (workflow_id, external_id) VALUES (1, 'mail-123') ON CONFLICT DO NOTHING")
db.execute("INSERT INTO events (workflow_id, external_id) VALUES (1, 'mail-123') ON CONFLICT DO NOTHING")


nombre = db.execute("SELECT count(*) FROM events").fetchone()[0]
print("Événement envoyé 2 fois, enregistré", nombre, "fois")
