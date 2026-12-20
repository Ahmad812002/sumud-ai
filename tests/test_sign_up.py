import logging, pytest, exceptions
from unittest.mock import MagicMock
from supabase_auth.errors import AuthApiError
from business_logic import auth_logic
from clients import supabase_client
from data_access import db


# ---------- helpers & fixtures ----------

def raises(exc):
    """Return a fake function that always raises exc."""
    def _fake(*args, **kwargs):
        raise exc
    return _fake


@pytest.fixture(autouse=True)
def reset_client_cache():
    """get_supabase is cached; clear it so tests don't affect each other."""
    supabase_client.get_supabase.cache_clear()
    yield
    supabase_client.get_supabase.cache_clear()


# ---------- test 1: existing email ----------
# checks db's promise
def test_db_lets_auth_error_through(monkeypatch):

    # Creating a Fake Error (err)
    err = AuthApiError("User already registered", 422, "email_exists")
    # Setting up a Fake Client (MagicMock)
    fake_client = MagicMock()
    fake_client.auth.admin.create_user.side_effect = err
    # Swapping the Real Database for the Fake One 
    monkeypatch.setattr(db, "get_supabase", lambda: fake_client)

    with pytest.raises(AuthApiError):                      # db does NOT translate
        db.create_auth_user("a@b.com", "StrongPass123!")

# checks auth_logic's promise
def test_existing_email_is_translated(monkeypatch):
    err = AuthApiError("User already registered", 422, "email_exists")
    monkeypatch.setattr(auth_logic.db, "create_auth_user", raises(err))

    with pytest.raises(exceptions.UserAlreadyExistsError):  # auth_logic translates
        auth_logic.sign_up_user("a@b.com", "StrongPass123!")


# ---------- test 2: missing env vars ----------

def test_missing_env_vars_raise_config_error(monkeypatch):
    # removes both env vars
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_KEY", raising=False)

    # then calls db.create_auth_user
    with pytest.raises(exceptions.ConfigurationError):
        db.create_auth_user("a@b.com", "StrongPass123!")


# ---------- test 3: rollback when profile insert fails ----------

def test_profile_failure_deletes_auth_user(monkeypatch):
    
    deleted = []
    monkeypatch.setattr(auth_logic.db, "create_auth_user", lambda email, pw: "user-123")
    monkeypatch.setattr(auth_logic.db, "create_profile_user",
                        raises(exceptions.DatabaseError("boom")))
    monkeypatch.setattr(auth_logic.db, "delete_auth_user",
                        lambda user_id: deleted.append(user_id))

    with pytest.raises(exceptions.DatabaseError):
        auth_logic.sign_up_user("a@b.com", "StrongPass123!")

    assert deleted == ["user-123"]                             # rollback happened, for the right user


# ---------- test 4: rollback also fails ----------

def test_rollback_failure_logs_critical_and_keeps_original_error(monkeypatch, caplog):
    monkeypatch.setattr(auth_logic.db, "create_auth_user", lambda email, pw: "user-123")
    monkeypatch.setattr(auth_logic.db, "create_profile_user",
                        raises(exceptions.DatabaseError("profile failed")))
    monkeypatch.setattr(auth_logic.db, "delete_auth_user",
                        raises(Exception("delete failed")))

    with caplog.at_level(logging.CRITICAL):
        with pytest.raises(exceptions.DatabaseError):          # the ORIGINAL error, not "delete failed"
            auth_logic.sign_up_user("a@b.com", "StrongPass123!")

    assert "Orphan auth user" in caplog.text
    assert "user-123" in caplog.text