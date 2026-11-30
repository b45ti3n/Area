# Question 3 : deux workers peuvent-ils prendre le même job ?
from pymongo import MongoClient, ReturnDocument
from schema import db, reset

reset()
db.jobs.insert_many([{"_id": 1, "status": "pending"}, {"_id": 2, "status": "pending"}])  # 2 jobs en attente

# Deux workers = deux connexions séparées à la base
URL = "mongodb://area:area@localhost:27017/"
worker_a = MongoClient(URL)["area"]
worker_b = MongoClient(URL)["area"]

# --- Sans protection : chacun demande "le premier job en attente"
job_a = worker_a.jobs.find_one({"status": "pending"}, sort=[("_id", 1)])["_id"]
job_b = worker_b.jobs.find_one({"status": "pending"}, sort=[("_id", 1)])["_id"]
print("Sans protection : A prend le job", job_a, "et B prend le job", job_b)

# --- Avec find_one_and_update : chercher ET marquer "running" en une seule opération atomique
take = {"$set": {"status": "running"}}
job_a = worker_a.jobs.find_one_and_update({"status": "pending"}, take, sort=[("_id", 1)], return_document=ReturnDocument.AFTER)["_id"]
job_b = worker_b.jobs.find_one_and_update({"status": "pending"}, take, sort=[("_id", 1)], return_document=ReturnDocument.AFTER)["_id"]
print("Avec find_one_and_update : A prend le job", job_a, "et B prend le job", job_b)
