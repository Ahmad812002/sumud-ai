import exceptions, logging, ntpath, shutil, tempfile, uuid
from contextlib import contextmanager
from pathlib import Path
from data_access import supabase_db
from models.document_status import DocumentStatus
from config.settings import ALLOWED_EXTENSIONS, MAX_UPLOAD_MB
from business_logic.embeddings_logic import process_before_store_embedding
from utils.fingerprint import generate_fingerprint

logger = logging.getLogger(__name__)


def ingest_document(user_id, file_name, file_path) -> dict:
    """Stores a document in the Supabase database and returns its row once it can be searched."""
    
    # same content = same fingerprint, so a renamed copy is still recognised
    fingerprint = generate_fingerprint(file_path)
    # a retry replaces the failed attempt instead of being listed next to it
    supabase_db.delete_failed_documents(user_id, fingerprint)
    row = supabase_db.store_document(user_id, fingerprint, file_name, DocumentStatus.PROCESSING)

    try:
        process_before_store_embedding(file_path, user_id, row["id"], file_name)
        ready_row = update_document_status(row["id"], user_id, DocumentStatus.READY)
        if ready_row is None:
            raise exceptions.DocumentNotFoundError(f"{file_name} was removed before it was ready")
    except Exception:
        try:
            update_document_status(row["id"], user_id, DocumentStatus.FAILED)
        except Exception:
            # the user needs the first error, not this one
            logger.exception("Could not mark document %s as failed", row["id"])
        raise
    return ready_row

def delete_document(document_id, user_id) -> dict | None:
    """Deletes a document from the Supabase database. Its chunks go with it (on delete cascade)."""
    if(document_id is None or user_id is None):
        raise exceptions.InvalidInputError("To delete a document both document id and user id must be provided and not None")
    try:
        document_id = str(uuid.UUID(document_id))
    except ValueError as e:
        # Postgres refuses a malformed id with an error that looks like an outage
        raise exceptions.DocumentNotFoundError("This document was already removed") from e
    if not get_document_by_id(document_id, user_id):
        raise exceptions.DocumentNotFoundError("This document was already removed", details={"user_id": str(user_id), "document_id": document_id})
    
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

def file_validation(file_name, size):
    ext = Path(file_name).suffix.lower()
    
    if ext not in ALLOWED_EXTENSIONS:
        kind = f"{ext} files" if ext else "this kind of file"
        readable = ", ".join(sorted(e.lstrip(".").upper() for e in ALLOWED_EXTENSIONS))
        raise exceptions.UnsupportedFileTypeError(f"Sumud can't read {kind}. Use {readable}.")
    if size and size > MAX_UPLOAD_MB * 1024 * 1024:
        raise exceptions.FileTooLargeError(f"{file_name} is larger than {MAX_UPLOAD_MB} MB")
    return ext

@contextmanager
def saved_temporarily(file):
    """Checks an upload, gives a path to a copy of it, and always removes the copy afterwards."""
    safe_name = ntpath.basename(file.filename or "")     # drops any path a client sends along
    ext = file_validation(safe_name, file.size)

    binary_file = tempfile.NamedTemporaryFile(mode="w+b", suffix=ext, delete=False)
    path = Path(binary_file.name)
    try:
        with binary_file:
            shutil.copyfileobj(file.file, binary_file)
        yield path, safe_name
    finally:
        path.unlink(missing_ok=True)

def update_document_status(document_id, user_id, new_status):
    """Wraper to update the status of a document in the 'documents' table in Supabase."""

    res = supabase_db.update_document_status(document_id, user_id, new_status)
    return res if res else None
