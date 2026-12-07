from clients.supabase_client import get_supabase
import exceptions, uuid, datetime
from postgrest.exceptions import APIError
from datetime import datetime


"""Supabase (Postgres) access for the documents table.
    Uses supabase-py today. If we move to SQLAlchemy, only this file changes.
    Every query filters by user_id: the service-role key bypasses RLS.
"""


def store_document(id: uuid.UUID, user_id: uuid.UUID, fingerprint: str, file_name: str, status: str) -> dict | None:
    """Inserts a document into the 'documents' table in Supabase."""

    try:
        res = get_supabase().table("documents").insert({
            "id": str(id),
            "user_id": str(user_id),
            "fingerprint": fingerprint,
            "file_name": file_name,
            "status": status,
            # supabase automatically sets created_at and updated_at to now() if not provided
        }).execute()
    except APIError as e:
        if(e.code == "23505"):  # Unique violation
            raise exceptions.DuplicateDocumentError("Document already exists", details={"user_id": str(user_id), "fingerprint": fingerprint}) from e
    except Exception as e:
        raise exceptions.DatabaseError("Failed to insert document", details={"user_id": str(user_id)}) from e
    return res.data[0] if res.data else None


def delete_document(document_id: uuid.UUID, user_id: uuid.UUID) -> None:
    """Deletes a document from the 'documents' table in Supabase."""

    try:
        get_supabase().table("documents").delete().eq("id", str(document_id)).eq("user_id", str(user_id)).execute()
    except Exception as e:
        raise exceptions.DatabaseError("Failed to delete document", details={"user_id": str(user_id), "document_id": str(document_id)}) from e
    return None

def get_documents(user_id: uuid.UUID) -> list:
    """Retrieves all documents for a specific user from the 'documents' table in Supabase."""

    try:
        res = get_supabase().table("documents").select("*").eq("user_id", str(user_id)).execute()
    except Exception as e:
        raise exceptions.DatabaseError("Failed to retrieve documents", details={"user_id": str(user_id)}) from e
    return res.data if res.data else None
    

def get_document_by_id(document_id: uuid.UUID, user_id: uuid.UUID) -> dict | None:
    """Retrieves a document by it's ID from the 'documents' table in Supabase."""

    try:
        res = get_supabase().table("documents").select("*").eq("id", str(document_id)).eq("user_id", str(user_id)).execute()
    except Exception as e:
        raise exceptions.DatabaseError("Failed to retrieve document", details={"user_id": str(user_id), "document_id": str(document_id)}) from e
    return res.data[0] if res.data else None

def update_document_status(document_id: uuid.UUID, user_id: uuid.UUID, new_status: str) -> None:
    """Updates the status of a document in the 'documents' table in Supabase."""

    try:
        get_supabase().table("documents").update({"status": new_status}).eq("id", str(document_id)).eq("user_id", str(user_id)).execute()
    except Exception as e:
        raise exceptions.DatabaseError("Failed to update document status", details={"user_id": str(user_id), "document_id": str(document_id), "new_status": new_status}) from e
    return None

