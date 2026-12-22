from supabase_auth.errors import AuthError, AuthRetryableError
from clients.supabase_client import get_supabase, get_supabase_auth_client
import exceptions
from clients.chromadb_client import get_chroma_client

# Chroma Cloud returns at most this many rows per request
PAGE_SIZE = 300

def get_embeddings_collection():
    try:
        return get_chroma_client().get_or_create_collection(name="embeddings")
    except exceptions.ConfigurationError:
        raise
    except Exception as e:
        raise exceptions.VectorStoreError("Your documents can't be reached right now. Please try again in a moment.") from e

def get_records():
    try:
        collection = get_embeddings_collection().get()
        if(collection is None or 'ids' not in collection or len(collection['ids']) == 0):
            return None
        return collection
    except Exception as e: 
        raise exceptions.VectorStoreError("Failed to get documents") from e

# One small dict per stored chunk: which file it came from, without its text.
def get_chunk_metadatas() -> list[dict]:
    collection = get_embeddings_collection()
    metadatas = []
    try:
        while True:
            page = collection.get(include=["metadatas"], limit=PAGE_SIZE, offset=len(metadatas))["metadatas"]
            metadatas.extend(page)
            if len(page) < PAGE_SIZE:
                return metadatas
    except Exception as e:
        raise exceptions.VectorStoreError("Your documents could not be loaded right now") from e

# Remove every chunk that belongs to one file.
def delete_chunks_by_fingerprint(fingerprint):
    try:
        get_embeddings_collection().delete(where={"fingerprint": fingerprint})
    except Exception as e:
        raise exceptions.VectorStoreError("The document could not be removed right now") from e

# Remove chunks of every CV except the one just stored.
def delete_old_cv_chunks(keep_fingerprint):
    try:
        get_embeddings_collection().delete(
            where={"$and": [{"type": "cv"}, {"fingerprint": {"$ne": keep_fingerprint}}]}
        )
    except Exception as e:
        raise exceptions.VectorStoreError("Your previous CV could not be replaced right now") from e


def create_auth_user(email: str, password: str) -> str:
    client = get_supabase()
    try:
        res = client.auth.admin.create_user({
            "email": email.strip().lower(),
            "password": password,
            "email_confirm": True,  # mark as confirmed so they can log in right away, but apply it later for security and 2FA.
        })
    except AuthError:
        raise
    except Exception as e:
        raise exceptions.ExternalServiceError("Sign up failed") from e
    if res.user is None:
        raise exceptions.ExternalServiceError("Sign up failed", details={"reason": "Supabase returned no user"})
    
    return res.user.id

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
    except AuthRetryableError as e:     # Supabase is down: not a reason to sign the user out
        raise exceptions.ExternalServiceError("Could not verify the session") from e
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
    except AuthRetryableError as e:
        raise exceptions.ExternalServiceError("Could not sign out") from e
    except AuthError as e:
        raise exceptions.InvalidTokenError("Your session has expired. Please log in again.") from e
    except Exception as e:
        raise exceptions.ExternalServiceError("Could not sign out") from e


def refresh_session(refresh_token: str) -> dict:
    client = get_supabase_auth_client()  
    try:
        res = client.auth.refresh_session(refresh_token)
    except AuthRetryableError as e:
        raise exceptions.ExternalServiceError("Could not refresh the session") from e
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
