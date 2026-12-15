from uuid import UUID
from pydantic import BaseModel
from fastapi import APIRouter
from business_logic.preferences_logic import collecting_preferences, upserting_preferences

router = APIRouter()


class PreferencesRequest(BaseModel):
    user_id: UUID  # TODO: replace with get current user once login exists
    preferences: str


@router.post("/upsert_preferences")
def upsert_preferences(request: PreferencesRequest):
    user_id = str(request.user_id)
    upserting_preferences(user_id, request.preferences)
    return {"status": "success", **collecting_preferences(user_id)}


@router.get("/get_preferences")
def get_preferences(user_id: UUID):  # TODO: replace with Depends(get_current_user) once login exists
    return collecting_preferences(str(user_id))
