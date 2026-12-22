import ntpath, shutil, uuid
from contextlib import contextmanager
from pathlib import Path
from fastapi import APIRouter, File, UploadFile, status
from fastapi.responses import FileResponse
import exceptions
from business_logic import documents_logic
from config.settings import ALLOWED_EXTENSIONS, MAX_UPLOAD_MB
from data_access.db import get_embeddings_collection, get_records

router = APIRouter()


@contextmanager
def saved_temporarily(file: UploadFile, allowed: set[str]):
    """Check the cheap things, save the upload, and always remove the copy afterwards."""
    name = ntpath.basename(file.filename or "")     # drops any path a client sends along
    ext = Path(name).suffix.lower()
    if ext not in allowed:
        readable = ", ".join(sorted(e.lstrip(".").upper() for e in allowed))
        raise exceptions.UnsupportedFileTypeError(f"Sumud can't read {ext or 'this kind of'} files here. Use {readable}.")
    if file.size and file.size > MAX_UPLOAD_MB * 1024 * 1024:
        raise exceptions.FileTooLargeError(f"{name} is larger than {MAX_UPLOAD_MB} MB")

    Path("temporary").mkdir(exist_ok=True)
    temp_path = Path("temporary") / f"{uuid.uuid4()}{ext}"
    try:
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        yield temp_path, name
    finally:
        temp_path.unlink(missing_ok=True)


@router.get("/get_documents")
def get_documents():
    return get_records()


@router.get("/get_records_count")
def get_documents_count():
    return get_embeddings_collection().count()


@router.get("/documents")
def list_documents():
    return documents_logic.list_documents()


@router.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(document_id: str):
    documents_logic.delete_document(document_id)


@router.post("/ingest_document", status_code=status.HTTP_201_CREATED)
def ingest_document(file: UploadFile = File(...)):
    with saved_temporarily(file, ALLOWED_EXTENSIONS) as (temp_path, name):
        return documents_logic.ingest_file(temp_path, name)


@router.get("/get_cv")
def get_cv():
    return {"file_name": documents_logic.get_cv_file().name, "cv_url": "/api/v1/cv_file"}


@router.get("/cv_file")
def get_cv_file():
    cv = documents_logic.get_cv_file()
    return FileResponse(cv, media_type="application/pdf", headers={"Cache-Control": "no-store"})


@router.post("/upload_cv", status_code=status.HTTP_201_CREATED)
def upload_cv(file: UploadFile = File(...)):
    with saved_temporarily(file, {".pdf"}) as (temp_path, name):
        return documents_logic.replace_cv(temp_path, name)
