import os

from fastapi.responses import JSONResponse
from fastapi import APIRouter, File, HTTPException, UploadFile, Depends
from business_logic import documents_logic
from routers.dependencies import get_current_user

router = APIRouter()

@router.get("/get_documents")
def get_documents(user_id: str = Depends(get_current_user)):
    return documents_logic.get_documents(user_id)

@router.post("/ingest_document")
def ingest_document(file: UploadFile = File(...) ,user_id: str = Depends(get_current_user)):
    # to prepare file fields (path, name, binary file)
    file_obj = documents_logic.prepare_file(file)
    try:
        row = documents_logic.ingest_document(user_id, file_obj['name'], file_obj['path'])
    finally:
        os.remove(file_obj['path'])

    # no counter is returned (no need to count the chunks)
    return JSONResponse(status_code=201, content={ "document": row })

# it needs to be updated
@router.get("/get_cv")
def get_cv(user_id: str = Depends(get_current_user)):
    if not os.path.exists("knowledge_base/cv"):
        raise HTTPException(status_code=404, detail="No CV found")
    
    files = os.listdir("knowledge_base/cv")
    pdf_files = [f for f in files if f.endswith('.pdf')]
    
    if not pdf_files:
        raise HTTPException(status_code=404, detail="No CV found")
    
    return {"cv_url": f"/cv/{pdf_files[0]}"}
