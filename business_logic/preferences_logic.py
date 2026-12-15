from data_access import db


def collecting_preferences(user_id: str) -> dict:
    # A new user has no preferences yet; that returns "" rather than an error.
    return {"preferences": db.get_profile_preferences(user_id)}


def upserting_preferences(user_id: str, preferences: str) -> None:
    # The profiles row always exists (signup creates it), so this is a plain update.
    db.update_profile_preferences(user_id, preferences)
