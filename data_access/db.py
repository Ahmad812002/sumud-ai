from supabase_auth.errors import AuthError
from clients.supabase_client import get_supabase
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


# supbase tables
def create_auth_user(email: str, password: str) -> str:
    client = get_supabase()
    try:
        res = client.auth.admin.create_user({
            "email": email.strip().lower(),
            "password": password,
            "email_confirm": True,  # mark as confirmed so they can log in right away, but apply it later for securityand 2FA.
        })
    except AuthError:
        raise
    except Exception as e:
        raise exceptions.VectorStoreError("Sign up failed") from e
    if res.user is None:
        raise exceptions.VectorStoreError("Sign up failed", details={"reason": "Supabase returned no user"})
    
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
