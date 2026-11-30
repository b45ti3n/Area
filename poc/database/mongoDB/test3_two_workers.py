from pymongo import MongoClient, ReturnDocument
from schema import db, reset

reset()
db.jobs.insert_many([{"_id": 1, "status": "pending"}, {"_id": 2, "status": "pending"}])

URL = "mongodb://area:area@localhost:27017/"
worker_a = MongoClient(URL)["area"]
worker_b = MongoClient(URL)["area"]

job_a = worker_a.jobs.find_one({"status": "pending"}, sort=[("_id", 1)])["_id"]
job_b = worker_b.jobs.find_one({"status": "pending"}, sort=[("_id", 1)])["_id"]
print("Without protection: A takes job", job_a, "and B takes job", job_b)

take = {"$set": {"status": "running"}}
job_a = worker_a.jobs.find_one_and_update({"status": "pending"}, take, sort=[("_id", 1)], return_document=ReturnDocument.AFTER)["_id"]
job_b = worker_b.jobs.find_one_and_update({"status": "pending"}, take, sort=[("_id", 1)], return_document=ReturnDocument.AFTER)["_id"]
print("With find_one_and_update: A takes job", job_a, "and B takes job", job_b)
