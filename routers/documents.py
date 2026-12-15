import uuid, os

from fastapi.responses import JSONResponse
from pydantic import BaseModel 
from fastapi import APIRouter, File, HTTPException, UploadFile
from business_logic import documents_logic
from business_logic import documents_logic


router = APIRouter()

class IngestRequest(BaseModel):
    file: UploadFile

@router.get("/get_documents")
def get_documents():
    return documents_logic.get_documents()

@router.post("/ingest_document")
def ingest_document(file: UploadFile = File(...)):
    # to prepare file fields (path, name, binary file)
    file_obj = documents_logic.prepare_file(file)
    user_id = uuid.UUID("05274256-5dad-471e-9959-7194a09a800a") # should be get_current_user_id()
    try:
        row = documents_logic.ingest_document(user_id, file_obj['name'], file_obj['path'])
    finally:
        os.remove(file_obj['path'])

    # no counter is returned (no need to count the chunks)
    return JSONResponse(status_code=201, content={ "document": row })

@router.get("/get_cv")
def get_cv():
    if not os.path.exists("knowledge_base/cv"):
        raise HTTPException(status_code=404, detail="No CV found")
    
    files = os.listdir("knowledge_base/cv")
    pdf_files = [f for f in files if f.endswith('.pdf')]
    
    if not pdf_files:
        raise HTTPException(status_code=404, detail="No CV found")
    
    return {"cv_url": f"/cv/{pdf_files[0]}"}
