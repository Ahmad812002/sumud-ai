import ntpath

from fastapi.responses import JSONResponse
from pydantic import BaseModel 
from fastapi import APIRouter, File, HTTPException, UploadFile
from business_logic import embeddings_logic
from data_access.db import get_embeddings_collection
import os, shutil, asyncio
from utils.fingerprint import generate_fingerprint
from business_logic.documents_logic import save_document, get_documents, file_validation, prepare_file
import uuid



router = APIRouter()

class IngestRequest(BaseModel):
    file: UploadFile

@router.get("/get_documents")
def get_documents():
    return get_documents()

# it will not be used
@router.get("/get_records_count")
def get_documents_count():
    return get_embeddings_collection().count()

@router.post("/ingest_document")
def ingest_document(file: UploadFile = File(...)):
    # to prepare file fields (path, name, binary file)
    file_obj = prepare_file(file)
    try:

        fingerprint = generate_fingerprint(file_obj['path'])
        # user_id = get_current_user_id()
        res = save_document(uuid.UUID("05274256-5dad-471e-9959-7194a09a800a"), file_obj['name'], fingerprint)
        
        if(res):
            embeddings_logic.process_before_store_embedding(file_obj['path'] , file_obj['name'], fingerprint, "document")
        # no counter is returned (no need to count the chunks)
        return JSONResponse(status_code=201, content={
            "message": "Document ingested successfully",
            "document": res
        })
    finally:
        os.remove(file_obj['path'])

@router.get("/get_cv")
def get_cv():
    if not os.path.exists("knowledge_base/cv"):
        raise HTTPException(status_code=404, detail="No CV found")
    
    files = os.listdir("knowledge_base/cv")
    pdf_files = [f for f in files if f.endswith('.pdf')]
    
    if not pdf_files:
        raise HTTPException(status_code=404, detail="No CV found")
    
    return {"cv_url": f"/cv/{pdf_files[0]}"}

@router.post("/upload_cv")
async def upload_cv(file: UploadFile = File(...)):
    try:
        safe_name = ntpath.basename(file.filename)

        os.makedirs("temporary", exist_ok=True)
        temp_file_path = f"temporary/{ntpath.basename(file.filename)}"

        fingerprint = await asyncio.to_thread(generate_fingerprint, temp_file_path)
        res = await asyncio.to_thread(embeddings_logic.process_before_store_embedding, temp_file_path, safe_name, fingerprint, "cv")

        # Ensure the cv directory exists
        os.makedirs("knowledge_base/cv", exist_ok=True)
        final_path = f"knowledge_base/cv/{ntpath.basename(file.filename)}"

        
        # Save the new uploaded file to the cv directory
        if(res.status_code == 201 ):
            await asyncio.to_thread(shutil.move, temp_file_path, final_path)
        if(res.status_code == 409):
            await asyncio.to_thread(os.remove, temp_file_path)

        # Remove existing CV files
        for existing_file in os.listdir("knowledge_base/cv"):
            if(existing_file != file.filename):
                os.remove(os.path.join("knowledge_base/cv", existing_file))
        
        # Return the file name and the URL to access the uploaded CV
        return {"file_name": file.filename, "cv_url": f"/cv/{file.filename}"}
    except HTTPException as e:
        raise e
    except Exception as e:
        print(e)
        raise HTTPException(status_code=500, detail=str(e))