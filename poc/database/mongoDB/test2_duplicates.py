from bson import ObjectId
from schema import db, reset

reset()
workflow_id = db.workflows.insert_one({"user_id": 1, "name": "Mail -> Discord", "trigger": "gmail.new_mail", "reactions": ["discord.send_message"]}).inserted_id

event = {"workflow_id": workflow_id, "external_id": "mail-123"}
db.events.update_one(event, {"$setOnInsert": event}, upsert=True)
db.events.update_one(event, {"$setOnInsert": event}, upsert=True)

count = db.events.count_documents({})
print("Event sent 2 times, stored", count, "time(s)")

db.events.insert_one({"workflow_id": ObjectId(), "external_id": "mail-123"})
print("Event for a missing workflow: accepted  <-- no foreign key")
