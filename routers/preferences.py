from pydantic import BaseModel
from fastapi import APIRouter, Depends
from business_logic.preferences_logic import collecting_preferences, upserting_preferences
from routers.dependencies import get_current_user

router = APIRouter()


class PreferencesRequest(BaseModel):
    preferences: str


@router.post("/upsert_preferences")
def upsert_preferences(request: PreferencesRequest, user_id: str = Depends(get_current_user)):
    upserting_preferences(user_id, request.preferences)
    return {"status": "success", **collecting_preferences(user_id)}


@router.get("/get_preferences")
def get_preferences(user_id: str = Depends(get_current_user)):
    return collecting_preferences(user_id)
