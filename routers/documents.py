from fastapi import APIRouter, Depends, File, UploadFile, status
from business_logic import documents_logic
from routers.dependencies import get_current_user

router = APIRouter()

@router.get("/get_documents")
def get_documents(user_id: str = Depends(get_current_user)):
    return documents_logic.get_documents(user_id)

@router.post("/ingest_document", status_code=status.HTTP_201_CREATED)
def ingest_document(file: UploadFile = File(...), user_id: str = Depends(get_current_user)):
    with documents_logic.saved_temporarily(file) as (file_path, file_name):
        row = documents_logic.ingest_document(user_id, file_name, file_path)

    # no counter is returned (no need to count the chunks)
    return {"document": row}

@router.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(document_id: str, user_id: str = Depends(get_current_user)):
    documents_logic.delete_document(document_id, user_id)
