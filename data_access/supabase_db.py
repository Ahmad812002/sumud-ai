from clients.supabase_client import get_supabase
import exceptoins
import uuid



supabase = get_supabase()


 id            UUID PRIMARY KEY, 
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fingerprint   TEXT NOT NULL,           -- hash of file content; shared key with Chroma chunks
  file_name      TEXT NOT NULL,
  status        TEXT NOT NULL,           -- uploaded | processing | ready | failed | deleting
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, fingerprint)

def insert_document(document: dict) -> dict:
    """Inserts a document into the 'documents' table in Supabase."""

    try:
        res = supabase.table("documents").insert(id=document.id, 
            user_id=document.user_id,
            fingerprint=document.fingerprint, 
            file_name=document.file_name, 
            status=document.status).execute()
        return res.data[0]  # Return the inserted document data

    except Exception as e:
        raise exceptions.DatabaseError(f"Failed to insert document") from e



def delete_document(document_id: uuid.UUID) -> None:
    """Deletes a document from the 'documents' table in Supabase."""

    try:
        res = supabase.table("documents").delete().eq("id", document_id).execute()
        return res.ok  # Return True if the deletion was successful

    except Exception as e:
        raise exceptions.DatabaseError(f"Failed to delete document with id {document_id}") from e
