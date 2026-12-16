from pydantic import BaseModel
from business_logic.preferences_logic import collecting_preferences
from fastapi import APIRouter, Depends
from business_logic.scorer_logic import run_scorer
from routers.dependencies import get_current_user


router = APIRouter()

# This class to make a clear response from FastAPI
class ScoreRequest(BaseModel):
    job_description: str

@router.post('/scorer')
def scorer_endpoint(request: ScoreRequest, user_id: str = Depends(get_current_user)):

    user_id = str(request.user_id)

    preferences = collecting_preferences(user_id)["preferences"]
    return run_scorer(request.job_description.strip(), preferences, user_id)
