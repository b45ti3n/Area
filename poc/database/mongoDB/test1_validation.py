# Question 1 : la base refuse-t-elle un workflow invalide ?
from pymongo.errors import PyMongoError
from schema import db, reset

reset()

# Un workflow correct
db.workflows.insert_one({"user_id": 1, "name": "Mail -> Discord", "trigger": "gmail.new_mail", "reactions": ["discord.send_message"]})
print("Workflow correct : accepté")

try:
    db.workflows.insert_one({"user_id": 1, "name": "", "trigger": "gmail.new_mail", "reactions": ["discord.send_message"]})
    print("Nom vide : accepté  <-- PROBLÈME")
except PyMongoError:
    print("Nom vide : refusé")
try:
    db.workflows.insert_one({"user_id": 1, "name": "Test", "trigger": "gmail.new_mail", "reactions": []})
    print("Sans réaction : accepté  <-- PROBLÈME")
except PyMongoError:
    print("Sans réaction : refusé")

workflow = db.workflows.find_one({"name": "Mail -> Discord"})
print("Champ enabled du workflow correct :", workflow.get("enabled", "absent"))
