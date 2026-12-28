from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import exceptions
from business_logic.auth_logic import get_current_user_id

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_token(credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)) -> str:
    if credentials is None:
        raise exceptions.InvalidTokenError("Please sign in to continue")
    return credentials.credentials


def get_current_user(token: str = Depends(get_current_token)) -> str:
    """Route dependency: returns the logged-in user's id, or raises 401."""
    return get_current_user_id(token)
