# Question 2 : un événement reçu deux fois est-il enregistré une seule fois ?
from bson import ObjectId
from schema import db, reset

reset()
workflow_id = db.workflows.insert_one({"user_id": 1, "name": "Mail -> Discord", "trigger": "gmail.new_mail", "reactions": ["discord.send_message"]}).inserted_id

# On reçoit le mail "mail-123" deux fois.
# upsert + $setOnInsert = "insère seulement si ça n'existe pas déjà" (comme ON CONFLICT DO NOTHING)
event = {"workflow_id": workflow_id, "external_id": "mail-123"}
db.events.update_one(event, {"$setOnInsert": event}, upsert=True)
db.events.update_one(event, {"$setOnInsert": event}, upsert=True)

# Combien de fois est-il en base ?
nombre = db.events.count_documents({})
print("Événement envoyé 2 fois, enregistré", nombre, "fois")

# Un événement pour un workflow qui n'existe pas (pas de clé étrangère en MongoDB)
db.events.insert_one({"workflow_id": ObjectId(), "external_id": "mail-123"})
print("Événement d'un workflow inexistant : accepté  <-- pas de clé étrangère")
