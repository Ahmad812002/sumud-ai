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
    gaps: list[str] = []
    

@router.post("/cover_letter", dependencies=[Depends(get_current_user)])
def generate_cover_letter(request: CoverLetterRequest): 
    return run_cover_letter(
            profile_chunks=request.profile_chunks,
            job_description=request.job_description,
            gaps=request.gaps,
            fit_category=request.fit_category,
            matching_points=request.matching_points,
            soft_skills=request.soft_skills,
            reasoning=request.reasoning
        )