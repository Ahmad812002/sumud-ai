from supabase_auth.errors import AuthError, AuthRetryableError
import exceptions
from business_logic.auth_logic import RATE_LIMIT_CODES
from data_access import db

#gives back back access token+refresh token 
def sign_in_user(email: str, password: str) -> dict:
    try:
        return db.auth_user(email, password)
    except AuthRetryableError as e:     # Supabase is down: the password may be perfectly fine
        raise exceptions.ExternalServiceError("Sign in is not available right now. Please try again in a moment.") from e
    except AuthError as e:
        if getattr(e, "code", None) in RATE_LIMIT_CODES:
            raise exceptions.TooManyRequestsError("Too many attempts. Wait a minute, then try again.") from e
        # Supabase gives the same error for both cases, so check the email ourselves.
        if not db.auth_email_exists(email):
            raise exceptions.UserNotFoundError("No account found for this email") from e
        raise exceptions.AuthenticationError("Incorrect password") from e


def sign_out_user(token: str, all_devices: bool = False) -> None:
    db.sign_out_session(token, "global" if all_devices else "local")


def refresh_user_session(refresh_token: str) -> dict:
    return db.refresh_session(refresh_token)