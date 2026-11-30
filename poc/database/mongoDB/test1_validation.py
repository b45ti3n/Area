from pymongo.errors import PyMongoError
from schema import db, reset

reset()

db.workflows.insert_one({"user_id": 1, "name": "Mail -> Discord", "trigger": "gmail.new_mail", "reactions": ["discord.send_message"]})
print("Valid workflow: accepted")

try:
    db.workflows.insert_one({"user_id": 1, "name": "", "trigger": "gmail.new_mail", "reactions": ["discord.send_message"]})
    print("Empty name: accepted  <-- PROBLEM")
except PyMongoError:
    print("Empty name: rejected")

try:
    db.workflows.insert_one({"user_id": 1, "name": "Test", "trigger": "gmail.new_mail", "reactions": []})
    print("No reaction: accepted  <-- PROBLEM")
except PyMongoError:
    print("No reaction: rejected")

workflow = db.workflows.find_one({"name": "Mail -> Discord"})
print("'enabled' field of the valid workflow:", workflow.get("enabled", "missing"))
