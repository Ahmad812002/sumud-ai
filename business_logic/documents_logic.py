import uuid

import exceptions
from data_access import supabase_db
from utils.fingerprint import generate_fingerprint
from models.document_status import DocumentStatus


def save_document(user_id, file_path) -> dict:
    """Stores a document in the Supabase database."""
    if(user_id is None or file_path is None):
        raise exceptions.InvalidInputError("To store a document all parameters must be provided and not None")
    fingerprint = generate_fingerprint(file_path)
       
    res = supabase_db.store_document(user_id, fingerprint, file_path, DocumentStatus.READY)

    return res

def delete_document(document_id, user_id) -> dict | None:
    """Deletes a document from the Supabase database."""
    if(document_id is None or user_id is None):
        raise exceptions.InvalidInputError("To delete a document both document id and user id must be provided and not None")
    if not get_document_by_id(document_id, user_id):
        raise exceptions.DocumentNotFoundError("Document not found", details={"user_id": str(user_id), "document_id": str(document_id)})
    
    return supabase_db.delete_document(document_id, user_id)

def get_documents(user_id) -> list:
    """Retrieves all documents for a specific user from the Supabase database."""
    if(user_id is None):
        raise exceptions.InvalidInputError("To get documents user id must be provided and not None")
    res = supabase_db.get_documents(user_id)
    return res

def get_document_by_id(document_id, user_id) -> dict | None:
    """Retrieves a document by its ID from the Supabase database."""
    if(document_id is None or user_id is None):
        raise exceptions.InvalidInputError("To get a document both document_id and user_id must be provided and not None")
    res = supabase_db.get_document_by_id(document_id, user_id)

    return res
