# Équivalent de schema.sql pour MongoDB.
# MongoDB n'a pas de tables : on crée des "collections" de documents.
# Les règles de validation s'écrivent en JSON Schema, et l'unicité avec des index.
from pymongo import MongoClient

client = MongoClient("mongodb://area:area@localhost:27017/")
db = client["area"]


def reset():
    # On repart de zéro
    client.drop_database("area")

    # workflows : les champs obligatoires et leurs règles
    db.create_collection("workflows", validator={"$jsonSchema": {
        "bsonType": "object",
        "required": ["user_id", "name", "trigger", "reactions"],
        "properties": {
            "user_id": {"bsonType": "int"},
            "name": {"bsonType": "string", "minLength": 1},
            "trigger": {"bsonType": "string"},
            "reactions": {"bsonType": "array", "minItems": 1},
            "enabled": {"bsonType": "bool"},
        },
    }})

    # events : un même événement ne peut pas exister deux fois pour le même workflow
    db.create_collection("events")
    db.events.create_index([("workflow_id", 1), ("external_id", 1)], unique=True)

    # jobs : la file d'attente
    db.create_collection("jobs")
