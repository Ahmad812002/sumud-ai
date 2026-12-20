from fastapi import APIRouter, status
import re
from pydantic import BaseModel, EmailStr, Field, field_validator
from business_logic.auth_logic import sign_up_user, resend_confirmation_email


router = APIRouter()


class SignUpRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=15)
    @field_validator('password')

    @classmethod
    def validate_password_complexity(cls, v: str) -> str:
        if not re.search(r'[A-Z]', v):
            raise ValueError(
                'Password must contain at least one uppercase letter'
            )
        if not re.search(r'[a-z]', v):
            raise ValueError(
                'Password must contain at least one lowercase letter'
            )
        if not re.search(r'\d', v):
            raise ValueError('Password must contain at least one digit')
        if not re.search(r'[^A-Za-z0-9\s]', v):
            raise ValueError(
                'Password must contain at least one special character'
            )
        return v

@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(request: SignUpRequest):
    user_id = sign_up_user(request.email, request.password)
    return {"user_id": user_id}


class ResendConfirmationRequest(BaseModel):
    email: EmailStr


@router.post("/resend-confirmation", status_code=status.HTTP_202_ACCEPTED)
def resend_confirmation(request: ResendConfirmationRequest):
    resend_confirmation_email(request.email)
    return {"message": "If this account still needs confirming, a new email is on its way."}
