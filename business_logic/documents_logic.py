import uuid

import exceptions

from config.settings import DocumentStatus
from data_access import supabase_db
from utils.fingerprint import generate_fingerprint


def save_document( user_id, file_path) -> dict:
    """Stores a document in the Supabase database."""
    if(user_id is None or file_path is None):
        raise exceptions.InvalidInputError("To store a document all parameters must be provided and not None")

    fingerprint = generate_fingerprint(file_path)
    document_id = uuid.uuid4() # generate a unique ID for the document
    res = supabase_db.store_document(document_id, user_id, fingerprint, file_path, DocumentStatus.PROCESSING)

    if res:
        supabase_db.update_document_status(document_id, user_id, DocumentStatus.READY)
        return res

def delete_document(document_id, user_id) -> None:
    """Deletes a document from the Supabase database."""
    if(document_id is None or user_id is None):
        raise exceptions.InvalidInputError("To delete a document both document_id and user_id must be provided and not None")
    supabase_db.update_document_status(document_id, user_id, DocumentStatus.PROCESSING)

    supabase_db.delete_document(document_id, user_id)

def get_documents(user_id) -> list:
    """Retrieves all documents for a specific user from the Supabase database."""
    if(user_id is None):
        raise exceptions.InvalidInputError("To get documents user_id must be provided and not None")
    res = supabase_db.get_documents(user_id)
    if(res is [] or len(res) == 0):
        return []
    return res

def get_document_by_id(document_id, user_id) -> dict | None:
    """Retrieves a document by its ID from the Supabase database."""
    if(document_id is None or user_id is None):
        raise exceptions.InvalidInputError("To get a document both document_id and user_id must be provided and not None")
    res = supabase_db.get_document_by_id(document_id, user_id)

    return res if res is not None else None
