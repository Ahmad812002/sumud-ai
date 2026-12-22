"""Signing in, staying signed in and signing out, through the API with a fake Supabase network."""
import pytest
from tests.test_sign_up import (BROKEN, BROKEN_HTML, DOWN, EMAIL, PASSWORD, USER,
                                client, fake_supabase, supabase_error)

EXPIRED = "Your session has expired. Please log in again."
RATE_LIMITED = supabase_error(429, "over_request_rate_limit")
SESSION = {"access_token": "access-1", "refresh_token": "refresh-1", "expires_in": 3600, "token_type": "bearer", "user": USER}
TOKENS = {"access_token": "access-1", "refresh_token": "refresh-1", "expires_in": 3600, "token_type": "bearer", "user_id": "user-123"}
BEARER = {"Authorization": "Bearer access-1"}


def sign_in(client, email=EMAIL):
    return client.post("/api/v1/signin", json={"email": email, "password": PASSWORD})


# ---------- sign in ----------

def test_sign_in_returns_the_tokens(client, monkeypatch):
    fake_supabase(monkeypatch, {"/token": (200, SESSION)})
    response = sign_in(client)

    assert (response.status_code, response.json()) == (200, TOKENS)


def test_wrong_password_and_unknown_email_look_the_same(client, monkeypatch):
    # Supabase gives one error for both, and we must not look up which one it was.
    sent = fake_supabase(monkeypatch, {"/token": supabase_error(400, "invalid_credentials")})
    wrong_password, unknown_email = sign_in(client), sign_in(client, "nobody@b.com")

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json() == {
        "detail": "The email or password is incorrect.", "code": "WRONG_CREDENTIALS"}
    assert [r.url.path for r in sent] == ["/token", "/token"]


@pytest.mark.parametrize("reply, status, code", [
    (supabase_error(400, "email_not_confirmed"), 403, "EMAIL_NOT_CONFIRMED"),
    (RATE_LIMITED, 429, "TOO_MANY_REQUESTS"),
    (DOWN, 502, "SERVICE_UNAVAILABLE"),
    ((503, "<html>"), 502, "SERVICE_UNAVAILABLE"),
    (BROKEN, 502, "SERVICE_UNAVAILABLE"),           # used to say the password was wrong
    (BROKEN_HTML, 502, "SERVICE_UNAVAILABLE"),
])
def test_sign_in_failures_say_what_really_happened(client, monkeypatch, reply, status, code):
    fake_supabase(monkeypatch, {"/token": reply})
    response = sign_in(client)

    assert (response.status_code, response.json()["code"]) == (status, code)
    assert "internal wording" not in response.text


def test_missing_email_is_a_validation_error(client):
    response = client.post("/api/v1/signin", json={"password": PASSWORD})

    assert (response.status_code, response.json()["code"]) == (422, "VALIDATION_ERROR")
    assert response.json()["fields"] == {"email": "This field is required"}
    assert PASSWORD not in response.text


# ---------- refresh ----------

def refresh(client, token="refresh-1"):
    return client.post("/api/v1/refresh", json={"refresh_token": token})


def test_refresh_returns_new_tokens(client, monkeypatch):
    fake_supabase(monkeypatch, {"/token": (200, SESSION)})
    response = refresh(client)

    assert (response.status_code, response.json()) == (200, TOKENS)


@pytest.mark.parametrize("token, reply", [
    ("refresh-1", supabase_error(400, "refresh_token_not_found")),
    ("refresh-1", supabase_error(400, "refresh_token_already_used")),
    ("", None),
])
def test_refused_refresh_ends_the_session(client, monkeypatch, token, reply):
    fake_supabase(monkeypatch, {"/token": reply})
    response = refresh(client, token)

    assert (response.status_code, response.json()) == (401, {"detail": EXPIRED, "code": "SESSION_EXPIRED"})


# ---------- Supabase down is never "session expired" ----------

@pytest.mark.parametrize("reply", [DOWN, (503, "<html>"), BROKEN, BROKEN_HTML, RATE_LIMITED])
@pytest.mark.parametrize("path, call", [
    ("/token", refresh),
    ("/logout", lambda client: client.post("/api/v1/signout", headers=BEARER)),
    ("/user", lambda client: client.get("/api/v1/get_preferences", headers=BEARER)),
], ids=["refresh", "signout", "protected-route"])
def test_supabase_trouble_does_not_end_a_session(client, monkeypatch, path, call, reply):
    fake_supabase(monkeypatch, {path: reply})
    response = call(client)

    assert (response.status_code, response.json()["code"]) == (502, "SERVICE_UNAVAILABLE")


# ---------- sign out ----------

@pytest.mark.parametrize("query, scope", [("", "local"), ("?all_devices=false", "local"), ("?all_devices=true", "global")])
def test_sign_out_uses_the_right_scope(client, monkeypatch, query, scope):
    sent = fake_supabase(monkeypatch, {"/logout": (204, "")})
    response = client.post(f"/api/v1/signout{query}", headers=BEARER)

    assert response.status_code == 204
    assert [(r.url.path, r.url.params["scope"], r.headers["authorization"]) for r in sent] == [("/logout", scope, "Bearer access-1")]


# ---------- protected routes ----------

@pytest.mark.parametrize("method, path", [
    ("GET", "/get_preferences"), ("POST", "/upsert_preferences"), ("POST", "/signout"),
    ("GET", "/get_documents"), ("POST", "/ingest_document"), ("DELETE", "/documents/some-id"),
    ("POST", "/scorer"), ("POST", "/cover_letter"), ("POST", "/chat/stream"),
])
def test_protected_route_needs_a_token(client, monkeypatch, method, path):
    sent = fake_supabase(monkeypatch, {})
    response = client.request(method, f"/api/v1{path}")

    assert (response.status_code, response.json()["code"]) == (401, "SESSION_EXPIRED")
    assert sent == []


def test_expired_token_is_refused(client, monkeypatch):
    fake_supabase(monkeypatch, {"/user": supabase_error(403, "bad_jwt")})
    response = client.get("/api/v1/get_preferences", headers=BEARER)

    assert (response.status_code, response.json()) == (401, {"detail": EXPIRED, "code": "SESSION_EXPIRED"})
