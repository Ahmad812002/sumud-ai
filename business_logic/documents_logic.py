import exceptions, tempfile, shutil, ntpath
from data_access import supabase_db
from models.document_status import DocumentStatus
from config.settings import ALLOWED_EXTENSIONS
from pathlib import Path
from embeddings_logic import process_before_store_embedding
from exceptions import DatabaseError
from utils.fingerprint import generate_fingerprint


def ingest_document(user_id, file_name, file_path) -> dict:
    """Stores a document in the Supabase database."""
    fingerprint = generate_fingerprint(file_path)
    row = supabase_db.store_document(user_id, fingerprint, file_name, DocumentStatus.PROCESSING)

    try:
        process_before_store_embedding(file_path , file_name, fingerprint, "document")
        update_document_status(row['id'], user_id, DocumentStatus.READY)
    except Exception as e:
        update_document_status(row['id'], user_id, DocumentStatus.FAILED)
        raise
    return row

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

def file_validation(file_name):
    if(file_name == ""):
        raise exceptions.InvalidInputError("To store a document all parameters must be provided and not None")
    ext = Path(file_name).suffix.lower()
    
    if ext not in ALLOWED_EXTENSIONS:
        raise exceptions.UnsupportedFileTypeError(f"Unsupported file type: {ext or 'none'}")
    return ext

def prepare_file(file):
    safe_name = ntpath.basename(file.filename or "")
    ext = file_validation(safe_name)

    with tempfile.NamedTemporaryFile(mode="w+b", suffix=ext, delete=False) as binary_file:
        shutil.copyfileobj(file.file, binary_file)

    return { "file": binary_file, "name": safe_name, 'path':binary_file.name }

def update_document_status(document_id, user_id, new_status):
    """Wraper to update the status of a document in the 'documents' table in Supabase."""

    res = supabase_db.update_document_status(document_id, user_id, new_status)
    return res if res else None
        