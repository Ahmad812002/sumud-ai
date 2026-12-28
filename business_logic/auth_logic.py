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
    try:
        db.send_confirmation_email(email)
    except (AuthError, exceptions.ExternalServiceError):
        logger.error("Confirmation email not sent for user %s", user_id, exc_info=True)
    return user_id

def resend_confirmation_email(email: str) -> None:
    # Supabase raises nothing for an unknown or already confirmed address, so the answer
    # does not say who has an account.
    try:
        db.send_confirmation_email(email)
    except AuthError as e:
        if getattr(e, "code", None) in RATE_LIMIT_CODES:
            raise exceptions.TooManyRequestsError(
                "An email was requested a moment ago. Wait a minute, then try again."
            ) from e
        raise exceptions.ExternalServiceError(
            "Could not send the email. Please wait a minute and try again."
        ) from e

def translate_auth_error(e: AuthError) -> exceptions.SumudError:
    code = getattr(e, "code", None)            # check what your supabase version exposes

    if code in ("email_exists", "user_already_exists"):
        return exceptions.UserAlreadyExistsError("An account with this email already exists")
    if code == "weak_password":
        return exceptions.InvalidInputError("This password is too easy to guess. Try a longer one.")
    if code == "validation_failed":     # Supabase refuses passwords over 72 characters
        return exceptions.InvalidInputError(
            "This email or password can't be used. Check the email, and keep the password to 72 characters or fewer."
        )
    if code in RATE_LIMIT_CODES:
        return exceptions.TooManyRequestsError("Too many attempts. Wait a minute, then try again.")
    return exceptions.ExternalServiceError("Sign up is not available right now. Please try again in a moment.", details={"reason": str(e)})

def get_current_user_id(token: str) -> str:
    return db.get_user_id_from_token(token)