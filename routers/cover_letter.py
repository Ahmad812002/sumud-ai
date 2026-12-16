from pydantic import BaseModel 
from business_logic.cover_letter_logic import run_cover_letter
from fastapi import APIRouter, Depends
from routers.dependencies import get_current_user

router = APIRouter()

class CoverLetterRequest(BaseModel):
    job_description: str
    fit_category: str = ""
    profile_chunks: str = ""
    matching_points: list[str] = []
    soft_skills: list[str] = []
    reasoning: str = ""
    

@router.post("/cover_letter", dependencies=[Depends(get_current_user)])
def generate_cover_letter(request: CoverLetterRequest): 
    return run_cover_letter(
            request.profile_chunks,
            request.job_description,
            request.fit_category,
            request.matching_points,
            request.soft_skills,
            request.reasoning
        )