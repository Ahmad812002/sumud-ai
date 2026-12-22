import json, logging, httpx, pytest, exceptions
from types import SimpleNamespace
from unittest.mock import MagicMock
from fastapi.testclient import TestClient
from supabase_auth import SyncGoTrueClient
from supabase_auth.errors import AuthApiError
import main
from business_logic import auth_logic
from clients import supabase_client
from data_access import db


# ---------- helpers & fixtures ----------

def raises(exc):
    """Return a fake function that always raises exc."""
    def _fake(*args, **kwargs):
        raise exc
    return _fake


def fake_supabase(monkeypatch, replies):
    """Real supabase_auth client, fake network: the library's own error translation is tested too.

    replies: path -> (status, body), or an exception to raise. Returns the list of requests sent.
    """
    sent = []

    def handler(request):
        sent.append(request)
        reply = replies[request.url.path]
        if isinstance(reply, Exception):
            raise reply
        status, body = reply
        return httpx.Response(status, json=body) if isinstance(body, dict) else httpx.Response(status, text=body)

    auth = SyncGoTrueClient(url="http://supabase.test", flow_type="pkce", persist_session=False, auto_refresh_token=False,
                            http_client=httpx.Client(transport=httpx.MockTransport(handler)))
    client = SimpleNamespace(auth=auth, table=MagicMock())
    monkeypatch.setattr(db, "get_supabase", lambda: client)
    monkeypatch.setattr(db, "get_supabase_auth_client", lambda: client)
    return sent


def supabase_error(status, code):
    return status, {"code": status, "error_code": code, "msg": "internal wording from Supabase"}


DOWN = httpx.ConnectError("connection refused")
BROKEN = supabase_error(500, "unexpected_failure")
BROKEN_HTML = (500, "<html>Internal Server Error</html>")

EMAIL, PASSWORD = "a@b.com", "StrongPass123!x"
USER = {"id": "user-123", "aud": "authenticated", "email": EMAIL, "app_metadata": {}, "user_metadata": {},
        "created_at": "2026-12-01T00:00:00Z"}


@pytest.fixture
def client():
    return TestClient(main.app, raise_server_exceptions=False)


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


# ---------- test 5: password rules, as the sign-up form shows them ----------

@pytest.mark.parametrize("password, message", [
    ("Short1!", "Use at least 15 characters"),
    ("lowercase-only-123", "Password must contain at least one uppercase letter"),
    ("UPPERCASE-ONLY-123", "Password must contain at least one lowercase letter"),
    ("No-Digits-In-Here", "Password must contain at least one digit"),
    ("NoSpecialChars12345", "Password must contain at least one special character"),
    ("Spaces Do Not Count 1", "Password must contain at least one special character"),
])
def test_each_password_rule_is_explained_without_repeating_the_password(client, monkeypatch, password, message):
    sent = fake_supabase(monkeypatch, {})
    response = client.post("/api/v1/signup", json={"email": EMAIL, "password": password})

    assert (response.status_code, response.json()["code"]) == (422, "VALIDATION_ERROR")
    assert response.json()["fields"] == {"password": message}
    assert password not in response.text
    assert sent == []


@pytest.mark.parametrize("path", ["signup", "resend-confirmation"])
def test_missing_email_is_a_validation_error(client, path):
    response = client.post(f"/api/v1/{path}", json={"password": PASSWORD})

    assert (response.status_code, response.json()["code"]) == (422, "VALIDATION_ERROR")
    assert response.json()["fields"] == {"email": "This field is required"}


# ---------- test 6: sign-up through the API ----------

def test_sign_up_creates_an_unconfirmed_account_and_sends_the_email(client, monkeypatch):
    sent = fake_supabase(monkeypatch, {"/admin/users": (200, USER), "/resend": (200, {})})
    response = client.post("/api/v1/signup", json={"email": "A@B.com", "password": PASSWORD})

    assert (response.status_code, response.json()) == (201, {"user_id": "user-123"})
    created, resent = [json.loads(r.content) for r in sent]
    assert created["email_confirm"] is False
    assert (resent["type"], resent["email"]) == ("signup", EMAIL)


@pytest.mark.parametrize("reply", [DOWN, BROKEN, supabase_error(429, "over_email_send_rate_limit"),
                                   supabase_error(400, "email_address_not_authorized")])
def test_failed_confirmation_email_does_not_fail_the_sign_up(client, monkeypatch, caplog, reply):
    fake_supabase(monkeypatch, {"/admin/users": (200, USER), "/resend": reply})
    response = client.post("/api/v1/signup", json={"email": EMAIL, "password": PASSWORD})

    assert response.status_code == 201
    assert "Confirmation email not sent for user user-123" in caplog.text


@pytest.mark.parametrize("reply, status, code", [
    (supabase_error(422, "email_exists"), 409, "USER_ALREADY_EXISTS"),
    ((422, {"code": 422, "error_code": "weak_password", "msg": "weak", "weak_password": {"reasons": ["pwned"]}}), 400, "INVALID_INPUT"),
    (supabase_error(400, "validation_failed"), 400, "INVALID_INPUT"),       # over 72 characters
    (supabase_error(429, "over_request_rate_limit"), 429, "TOO_MANY_REQUESTS"),
    (DOWN, 502, "SERVICE_UNAVAILABLE"),
    ((503, "<html>"), 502, "SERVICE_UNAVAILABLE"),
    (BROKEN, 502, "SERVICE_UNAVAILABLE"),
])
def test_sign_up_failures(client, monkeypatch, reply, status, code):
    fake_supabase(monkeypatch, {"/admin/users": reply})
    response = client.post("/api/v1/signup", json={"email": EMAIL, "password": PASSWORD})

    assert (response.status_code, response.json()["code"]) == (status, code)
    assert "internal wording" not in response.text and PASSWORD not in response.text


# ---------- test 7: asking for the email again ----------

def test_resend_answers_202_when_supabase_sends_nothing(client, monkeypatch):
    # Supabase answers 200 {} for an unknown and for an already confirmed address.
    sent = fake_supabase(monkeypatch, {"/resend": (200, {})})
    response = client.post("/api/v1/resend-confirmation", json={"email": EMAIL})

    assert response.status_code == 202 and response.json()["message"]
    # Without a PKCE challenge the link returns with #access_token, not ?code: the frontend relies on it.
    assert "code_challenge" not in json.loads(sent[0].content)


@pytest.mark.parametrize("reply, status, code", [
    (supabase_error(429, "over_email_send_rate_limit"), 429, "TOO_MANY_REQUESTS"),
    (supabase_error(429, "over_request_rate_limit"), 429, "TOO_MANY_REQUESTS"),
    (DOWN, 502, "SERVICE_UNAVAILABLE"),
    (BROKEN, 502, "SERVICE_UNAVAILABLE"),
    (supabase_error(400, "email_address_not_authorized"), 502, "SERVICE_UNAVAILABLE"),
])
def test_resend_failures(client, monkeypatch, reply, status, code):
    fake_supabase(monkeypatch, {"/resend": reply})
    response = client.post("/api/v1/resend-confirmation", json={"email": EMAIL})

    assert (response.status_code, response.json()["code"]) == (status, code)
    assert "internal wording" not in response.text


@pytest.mark.parametrize("call", [
    lambda: db.create_auth_user(EMAIL, PASSWORD),
    lambda: db.send_confirmation_email(EMAIL),
    lambda: auth_logic.resend_confirmation_email(EMAIL),
    lambda: db.create_profile_user("id"),
    lambda: db.get_profile_preferences("id"),
    lambda: db.update_profile_preferences("id", "remote"),
    lambda: db.get_user_id_from_token("token"),
    lambda: db.sign_out_session("token"),
])
def test_configuration_error_passes_through(monkeypatch, call):
    monkeypatch.setattr(db, "get_supabase", raises(exceptions.ConfigurationError("no key")))
    monkeypatch.setattr(db, "get_supabase_auth_client", raises(exceptions.ConfigurationError("no key")))

    with pytest.raises(exceptions.ConfigurationError):
        call()
