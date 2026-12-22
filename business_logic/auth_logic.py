from supabase_auth.errors import AuthError
import exceptions
from data_access import db
import logging

logger = logging.getLogger(__name__)

RATE_LIMIT_CODES = ("over_request_rate_limit", "over_email_send_rate_limit")


def sign_up_user(email: str, password: str) -> str:
    try:
        user_id = db.create_auth_user(email, password)
    except AuthError as e:
        raise translate_auth_error(e) from e
    try: 
        db.create_profile_user(user_id)
    except exceptions.DatabaseError:
        try:
            db.delete_auth_user(user_id)
        except Exception:
            logger.critical("Orphan auth user, delete manually: %s", user_id, exc_info=True)
        raise
    return user_id

def translate_auth_error(e: AuthError) -> exceptions.SumudError:
    code = getattr(e, "code", None)            # check what your supabase version exposes

    if code in ("email_exists", "user_already_exists"):
        return exceptions.UserAlreadyExistsError("An account with this email already exists")
    if code == "weak_password":
        return exceptions.InvalidInputError("This password is too easy to guess. Try a longer one.")
    if code in RATE_LIMIT_CODES:
        return exceptions.TooManyRequestsError("Too many attempts. Wait a minute, then try again.")
    return exceptions.ExternalServiceError("Sign up failed", details={"reason": str(e)})

def get_current_user_id(token: str) -> str:
    return db.get_user_id_from_token(token)