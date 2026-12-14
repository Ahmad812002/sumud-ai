from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, EmailStr
from business_logic.sign_in_logic import sign_in_user, sign_out_user, refresh_user_session
from routers.dependencies import get_current_token

router = APIRouter()


class SignInRequest(BaseModel):
    email: EmailStr
    password: str


class SignInResponse(BaseModel):
    access_token: str
    refresh_token: str
    expires_in: int
    token_type: str
    user_id: str


class RefreshRequest(BaseModel):
    refresh_token: str


@router.post("/signin", status_code=status.HTTP_200_OK, response_model=SignInResponse)
def signin(request: SignInRequest):
    return sign_in_user(request.email, request.password)


@router.post("/signout", status_code=status.HTTP_204_NO_CONTENT)
def signout(all_devices: bool = False, token: str = Depends(get_current_token)):
    sign_out_user(token, all_devices)

@router.post("/refresh", status_code=status.HTTP_200_OK, response_model=SignInResponse)
def refresh(request: RefreshRequest):
    return refresh_user_session(request.refresh_token)


