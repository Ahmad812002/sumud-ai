"""The user's stored files: add, list, remove, and the one current CV."""
import re, shutil
from pathlib import Path
import exceptions
from business_logic.embeddings_logic import process_before_store_embedding
from data_access import db
from data_access.embeddings import is_document_exists
from utils.fingerprint import generate_fingerprint

KNOWLEDGE_BASE = Path("knowledge_base")
CV_FOLDER = KNOWLEDGE_BASE / "cv"
FINGERPRINT = re.compile(r"[0-9a-f]{64}")


def ingest_file(temp_path: Path, file_name: str) -> dict:
    # same content = same fingerprint, so a renamed copy is still recognised
    fingerprint = generate_fingerprint(temp_path)
    if is_document_exists(fingerprint):
        raise exceptions.DuplicateDocumentError(f"{file_name} is already in your documents")

    count = process_before_store_embedding(temp_path, file_name, fingerprint, "document")
    KNOWLEDGE_BASE.mkdir(exist_ok=True)
    shutil.move(temp_path, KNOWLEDGE_BASE / f"{fingerprint}{temp_path.suffix}")
    return {"message": "Document ingested successfully", "id": fingerprint, "chunks_stored": count}


def current_cv() -> Path | None:
    return next(iter(sorted(CV_FOLDER.glob("*.pdf"))), None)


def get_cv_file() -> Path:
    cv = current_cv()
    if cv is None:
        raise exceptions.DocumentNotFoundError("You have not uploaded a CV yet")
    return cv


def replace_cv(temp_path: Path, file_name: str) -> dict:
    """Index the new CV first and drop the old one last: if a step fails, the user
    still has a working CV, and uploading again picks up where it stopped."""
    fingerprint = generate_fingerprint(temp_path)
    old_cv = current_cv()
    if old_cv and generate_fingerprint(old_cv) == fingerprint:
        raise exceptions.DuplicateDocumentError(f"{file_name} is already your current CV")

    count = 0
    if not is_document_exists(fingerprint):
        count = process_before_store_embedding(temp_path, file_name, fingerprint, "cv")
    db.delete_old_cv_chunks(keep_fingerprint=fingerprint)

    CV_FOLDER.mkdir(parents=True, exist_ok=True)
    final_path = CV_FOLDER / file_name
    shutil.move(temp_path, final_path)
    for other in CV_FOLDER.iterdir():
        if other != final_path:
            other.unlink()
    return {"file_name": file_name, "chunks_stored": count}


def list_documents() -> list[dict]:
    """One entry per file (the store holds one entry per chunk)."""
    documents = {}
    for meta in db.get_chunk_metadatas():
        entry = documents.setdefault(meta["fingerprint"], {
            "id": meta["fingerprint"], "name": meta["source"], "type": meta.get("type", "document"), "pieces": 0,
        })
        entry["pieces"] += 1
    return sorted(documents.values(), key=lambda d: (d["type"] != "cv", d["name"].lower()))


def delete_document(fingerprint: str) -> None:
    # The id ends up in a file path below, so only a real fingerprint gets through.
    if not FINGERPRINT.fullmatch(fingerprint) or not is_document_exists(fingerprint):
        raise exceptions.DocumentNotFoundError("This document was already removed")

    db.delete_chunks_by_fingerprint(fingerprint)
    for path in KNOWLEDGE_BASE.glob(f"{fingerprint}.*"):
        path.unlink(missing_ok=True)
    cv = current_cv()
    if cv and generate_fingerprint(cv) == fingerprint:
        cv.unlink()
