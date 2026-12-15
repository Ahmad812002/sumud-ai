import uuid

from pydantic import BaseModel
from business_logic.preferences_logic import collecting_preferences
from fastapi import APIRouter
from business_logic.scorer_logic import run_scorer


router = APIRouter()

# This class to make a clear response from FastAPI
class ScoreRequest(BaseModel):
    job_description: str
    user_id: uuid.UUID

@router.post('/scorer')
def scorer_endpoint(request: ScoreRequest):

    user_id = str(request.user_id)

    preferences = collecting_preferences(user_id)["preferences"]
    return run_scorer(request.job_description.strip(), preferences, user_id)
