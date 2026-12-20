from supabase_auth.errors import AuthError
import exceptions
from data_access import db

#gives back back access token+refresh token 
def sign_in_user(email: str, password: str) -> dict:
    try:
        return db.auth_user(email, password)
    except AuthError as e:
        if getattr(e, "code", None) == "email_not_confirmed":
            raise exceptions.EmailNotConfirmedError("Please confirm your email first") from e
        # Supabase gives the same error for both cases, so check the email ourselves.
        if not db.auth_email_exists(email):
            raise exceptions.UserNotFoundError("No account found for this email") from e
        raise exceptions.AuthenticationError("Incorrect password") from e


def sign_out_user(token: str, all_devices: bool = False) -> None:
    db.sign_out_session(token, "global" if all_devices else "local")


def refresh_user_session(refresh_token: str) -> dict:
    return db.refresh_session(refresh_token)