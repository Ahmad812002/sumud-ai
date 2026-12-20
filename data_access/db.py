from supabase_auth.errors import AuthError
from clients.supabase_client import get_supabase, get_supabase_auth_client
import exceptions
from clients.chromadb_client import get_chroma_client

def get_preferences_collection():
    try:
        return get_chroma_client().get_or_create_collection(name="preferences")
    except Exception as e:
        raise exceptions.VectorStoreError("Failed to get preferences collection") from e   


def get_embeddings_collection():
    try:
        return get_chroma_client().get_or_create_collection(name="embeddings")
    except Exception as e:
        raise exceptions.VectorStoreError("Couldn't get embeddings collection") from e

def get_records():
    try:
        collection = get_embeddings_collection().get()
        if(collection is None or 'ids' not in collection or len(collection['ids']) == 0):
            return None
        return collection
    except Exception as e: 
        raise exceptions.VectorStoreError("Failed to get documents") from e

# Remove every chunk that belongs to one file.
def delete_chunks_by_fingerprint(fingerprint):
    get_embeddings_collection().delete(where={"fingerprint": fingerprint})

# Remove chunks of every CV except the one just stored.
def delete_old_cv_chunks(keep_fingerprint):
    get_embeddings_collection().delete(
        where={"$and": [{"type": "cv"}, {"fingerprint": {"$ne": keep_fingerprint}}]}
    )


def create_auth_user(email: str, password: str) -> str:
    client = get_supabase()
    try:
        res = client.auth.admin.create_user({
            "email": email.strip().lower(),
            "password": password,
            "email_confirm": False,  #confirm by email while signing up
        })
    except AuthError:
        raise
    except Exception as e:
        raise exceptions.VectorStoreError("Sign up failed") from e
    if res.user is None:
        raise exceptions.VectorStoreError("Sign up failed", details={"reason": "Supabase returned no user"})
    
    return res.user.id

def send_confirmation_email(email: str) -> None:
    client = get_supabase_auth_client()
    try:
        client.auth.resend({"type": "signup", "email": email.strip().lower()})
    except AuthError:
        raise
    except Exception as e:
        raise exceptions.ExternalServiceError("Could not send the confirmation email") from e

def create_profile_user(user_id):
    try:
        get_supabase().table("profiles").insert({"id": user_id}).execute()
    except Exception as e:
        raise exceptions.DatabaseError("Could not create the user profile") from e

def delete_auth_user(user_id: str) -> None:
    get_supabase().auth.admin.delete_user(user_id)

def update_profile_preferences(user_id: str, preferences: str) -> None:
    try:
        res = (get_supabase().table("profiles")
               .update({"preferences": preferences})
               .eq("id", user_id)
               .execute())
    except Exception as e:
        raise exceptions.DatabaseError("Could not update preferences") from e
    if not res.data:
        raise exceptions.InvalidInputError("No profile found for this user", details={"user_id": user_id})

def get_profile_preferences(user_id: str) -> str:
    try:
        res = (get_supabase().table("profiles")
               .select("preferences")
               .eq("id", user_id)
               .execute())
    except Exception as e:
        raise exceptions.DatabaseError("Could not read preferences") from e
    if not res.data:
        raise exceptions.InvalidInputError("No profile found for this user", details={"user_id": user_id})
    return res.data[0]["preferences"] or ""

def auth_user(email: str, password: str) -> dict:
    client = get_supabase_auth_client()
    try:
        res = client.auth.sign_in_with_password({
            "email": email.strip().lower(),
            "password": password,
        })
    except AuthError:
        raise
    except Exception as e:
        raise exceptions.ExternalServiceError("Sign in failed") from e
    if res.session is None:
        raise exceptions.ExternalServiceError("Sign in returned no session")
    return {
        "access_token": res.session.access_token,
        "refresh_token": res.session.refresh_token,
        "expires_in": res.session.expires_in,
        "token_type": "bearer",
        "user_id": res.user.id,
    }

def auth_email_exists(email: str) -> bool:
    try:
        res = get_supabase().rpc("auth_email_exists", {"p_email": email.strip().lower()}).execute()
    except Exception as e:
        raise exceptions.DatabaseError("Could not check the email") from e
    return bool(res.data)


def get_user_id_from_token(token: str) -> str:
    try:
        res = get_supabase().auth.get_user(token)
    except AuthError as e:
        raise exceptions.InvalidTokenError(
            "Your session has expired. Please log in again."
        ) from e
    except Exception as e:
        raise exceptions.ExternalServiceError("Could not verify the session") from e

    if res is None or res.user is None:
        raise exceptions.InvalidTokenError("Your session has expired. Please log in again.")

    return res.user.id

def sign_out_session(token: str, scope: str = "local") -> None:
    try:
        get_supabase().auth.admin.sign_out(token, scope)
    except AuthError as e:
        raise exceptions.InvalidTokenError("Your session has expired. Please log in again.") from e
    except Exception as e:
        raise exceptions.ExternalServiceError("Could not sign out") from e


def refresh_session(refresh_token: str) -> dict:
    client = get_supabase_auth_client()  
    try:
        res = client.auth.refresh_session(refresh_token)
    except AuthError as e:
        raise exceptions.InvalidTokenError("Your session has expired. Please log in again.") from e
    except Exception as e:
        raise exceptions.ExternalServiceError("Could not refresh the session") from e

    if res.session is None:
        raise exceptions.ExternalServiceError("Refresh returned no session")
    
    return {
        "access_token": res.session.access_token,
        "refresh_token": res.session.refresh_token,
        "expires_in": res.session.expires_in,
        "token_type": "bearer",
        "user_id": res.user.id,
    }
