"""Tests for routers/chat.py: the HTTP + SSE contract the frontend depends on.

The router is tested alone. business_logic's process_chat_stream is replaced
by a fake, so these tests don't break when embeddings, vector search or the
LLM client change. Those layers have their own tests (see test_llm.py).
Requests go through FastAPI's TestClient, so validation and the global
error handlers in main.py run exactly as in production.
"""
import json, pytest, exceptions
from fastapi.testclient import TestClient
import main
from routers import chat
from routers.dependencies import get_current_user

URL = "/api/v1/chat/stream"


# ---------- fixtures & helpers ----------

@pytest.fixture
def client(monkeypatch):
    # every chat request belongs to a signed-in user; sign-in itself is tested elsewhere
    monkeypatch.setitem(main.app.dependency_overrides, get_current_user, lambda: "user-1")
    # raise_server_exceptions=False: an unhandled error becomes a 500 response,
    # like in production, instead of crashing the test.
    return TestClient(main.app, raise_server_exceptions=False)


def streams(*items):
    """A fake process_chat_stream that yields text pieces, or raises an item if it is an exception."""
    def _fake(message, history):
        for item in items:
            if isinstance(item, Exception):
                raise item
            yield item
    return _fake


def fails_on_call(error):
    """A fake process_chat_stream that fails before any text exists (e.g. the provider is down)."""
    def _fake(message, history):
        raise error
    return _fake


def read_events(response):
    """Turn an SSE body into a list: dicts for JSON events, the string '[DONE]' for the end marker."""
    events = []
    for line in response.text.splitlines():
        if line.startswith("data: "):
            data = line.removeprefix("data: ")
            events.append(data if data == "[DONE]" else json.loads(data))
    return events


BUSY = exceptions.LLMUnavailableError(
    "The AI service is busy, please try again shortly",
    details={"reason": "RateLimitError: provider says boom"},
)


# streamChatWithAi in api.js depends on five promises

# ---------- happy path ----------

def test_stream_sends_deltas_then_done(client, monkeypatch):
    # Text arrives as delta events, then [DONE]
    monkeypatch.setattr(chat, "process_chat_stream", streams("Hello ", "Ahmad, ", "مرحبا"))

    response = client.post(URL, json={"message": "hi"})

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert read_events(response) == [
        {"delta": "Hello "},
        {"delta": "Ahmad, "},
        {"delta": "مرحبا"},                 # Arabic arrives intact
        "[DONE]",
    ]

# A bad request is rejected before our code runs
def test_missing_message_is_rejected(client):
    response = client.post(URL, json={})

    assert response.status_code == 422      # FastAPI validation, before our code runs


# ---------- failures ----------

# If the AI fails halfway, you get a safe error, not a fake "done"
def test_known_error_mid_stream_sends_safe_error_event(client, monkeypatch):
    monkeypatch.setattr(chat, "process_chat_stream", streams("Hel", BUSY))

    response = client.post(URL, json={"message": "hi"})
    events = read_events(response)

    assert events[0] == {"delta": "Hel"}                   # text before the failure was delivered
    assert events[-1] == {"error": BUSY.message, "code": "AI_BUSY"}   # the user gets the safe message
    assert "[DONE]" not in events                          # a failed answer is not "done"
    assert "boom" not in response.text                     # provider details stay in the logs


# Python internals never reach the user
def test_unknown_error_mid_stream_hides_its_text(client, monkeypatch):
    monkeypatch.setattr(chat, "process_chat_stream", streams("Hel", IndexError("list index out of range")))

    response = client.post(URL, json={"message": "hi"})

    assert "list index" not in response.text               # never show Python internals to users
    assert "error" in read_events(response)[-1]


# If nothing can be produced, you get a real HTTP status
def test_error_before_any_text_returns_real_status(client, monkeypatch):
    monkeypatch.setattr(chat, "process_chat_stream", fails_on_call(BUSY))

    response = client.post(URL, json={"message": "hi"})

    assert response.status_code == 503                     # STATUS_MAP: LLMUnavailableError -> 503
    assert response.json()["detail"] == BUSY.message
    assert response.json()["code"] == "AI_BUSY"


# Earlier turns come from the request, never from memory on the server
def test_history_is_passed_on_from_the_request(client, monkeypatch):
    seen = {}

    def fake(message, history):
        seen["history"] = history
        yield "ok"
    monkeypatch.setattr(chat, "process_chat_stream", fake)

    turns = [{"role": "user", "content": "a"}, {"role": "assistant", "content": "b"}]
    client.post(URL, json={"message": "hi", "history": turns})

    assert seen["history"] == turns


def test_chat_needs_a_session():
    response = TestClient(main.app).post(URL, json={"message": "hi"})

    assert response.status_code == 401
    assert response.json()["code"] == "SESSION_EXPIRED"
