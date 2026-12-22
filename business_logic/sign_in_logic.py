from supabase_auth.errors import AuthError
import exceptions
from business_logic.auth_logic import RATE_LIMIT_CODES
from data_access import db

#gives back back access token+refresh token 
def sign_in_user(email: str, password: str) -> dict:
    try:
        return db.auth_user(email, password)
    except AuthError as e:
        if db.is_supabase_fault(e):     # the password may be perfectly fine
            raise exceptions.ExternalServiceError("Sign in is not available right now. Please try again in a moment.") from e
        code = getattr(e, "code", None)
        if code in RATE_LIMIT_CODES:
            raise exceptions.TooManyRequestsError("Too many attempts. Wait a minute, then try again.") from e
        if code == "email_not_confirmed":
            raise exceptions.EmailNotConfirmedError("Please confirm your email first") from e
        # One message for a wrong email and a wrong password: we never say which.
        raise exceptions.AuthenticationError("The email or password is incorrect.") from e


def sign_out_user(token: str, all_devices: bool = False) -> None:
    db.sign_out_session(token, "global" if all_devices else "local")


def refresh_user_session(refresh_token: str) -> dict:
    return db.refresh_session(refresh_token)