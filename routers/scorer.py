from fastapi import APIRouter, Depends
from pydantic import BaseModel
from business_logic.scorer_logic import run_scorer
from routers.dependencies import get_current_user


router = APIRouter()


# This class to make a clear response from FastAPI
class ScoreRequest(BaseModel):
    job_description: str


@router.post('/scorer')
def scorer_endpoint(request: ScoreRequest, user_id: str = Depends(get_current_user)):
    return run_scorer(user_id, request.job_description)
