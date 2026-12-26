"""The promise to the frontend: every failure has a status, a safe `detail` and a stable `code`."""
import inspect
import pytest
from fastapi.testclient import TestClient
import error_handlers, exceptions, main
from business_logic import cover_letter_logic, scorer_logic
from config.settings import DEFAULT_N_RESULTS, THRESHOLD
from routers.dependencies import get_current_user

ORIGIN = {"Origin": "http://localhost:5173"}
JOB = "We are looking for a frontend engineer with React and TypeScript experience."


def raises(exc):
    def _fake(*args, **kwargs):
        raise exc
    return _fake


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setitem(main.app.dependency_overrides, get_current_user, lambda: "user-1")
    return TestClient(main.app, raise_server_exceptions=False)


def test_every_exception_has_a_status():
    classes = [c for _, c in inspect.getmembers(exceptions, inspect.isclass) if issubclass(c, exceptions.SumudError)]
    missing = [c.__name__ for c in classes if c not in error_handlers.STATUS_MAP]
    assert missing == []


def test_bug_becomes_a_safe_500_the_browser_can_read(client, monkeypatch):
    monkeypatch.setattr("routers.scorer.run_scorer", raises(KeyError("secret internals")))
    response = client.post("/api/v1/scorer", json={"job_description": JOB}, headers=ORIGIN)

    assert response.status_code == 500
    assert response.json()["code"] == "INTERNAL_ERROR" and response.json()["ref"]
    assert "secret" not in response.text
    assert "access-control-allow-origin" in response.headers    # without it the browser hides the answer


def test_missing_setup_does_not_name_env_vars(client, monkeypatch):
    monkeypatch.setattr("routers.scorer.run_scorer", raises(exceptions.ConfigurationError("Missing GEMINI_API_KEY in .env")))
    response = client.post("/api/v1/scorer", json={"job_description": JOB})

    assert (response.status_code, response.json()["code"]) == (500, "SERVER_MISCONFIGURED")
    assert "GEMINI" not in response.text


def test_validation_errors_are_per_field_and_never_echo_the_password(client):
    response = client.post("/api/v1/signup", json={"email": "nope", "password": "hunter2"})

    assert response.status_code == 422
    assert set(response.json()["fields"]) == {"email", "password"}
    assert response.json()["fields"]["password"] == "Use at least 15 characters"
    assert "hunter2" not in response.text


# ---------- scorer and cover letter ----------

@pytest.fixture
def scorer(monkeypatch):
    monkeypatch.setattr(scorer_logic, "collecting_preferences", lambda user_id: {"preferences": f"remote for {user_id}"})
    monkeypatch.setattr(scorer_logic, "embed_texts", lambda *a: [[0.0]])
    monkeypatch.setattr(scorer_logic, "find_relevant_chunks", lambda *a: [{"document": "React"}])


def answer(score):
    return ('```json\n{"fit_score": %s, "fit_category": "Strong", "matching_points": ["React"], '
            '"gaps": null, "soft_skills": [], "reasoning": "ok"}\n```' % score)


def test_score_uses_the_preferences_of_this_user(scorer, monkeypatch):
    seen = {}

    def fake(prompt, job):
        seen["prompt"] = prompt["content"]
        return answer('"87"')
    monkeypatch.setattr(scorer_logic.llm, "llm_scorer", fake)

    result = scorer_logic.run_scorer("user-1", JOB)

    assert "remote for user-1" in seen["prompt"]
    assert result["fit_score"] == 87 and result["gaps"] == []


def test_score_searches_only_this_users_documents(scorer, monkeypatch):
    calls = []
    chunks = [{"distance": 0.2, "document": "React", "metadata": {"source": "cv.pdf"}}]
    monkeypatch.setattr(scorer_logic, "embed_texts", lambda *a: calls.append(a) or [[0.5]])
    monkeypatch.setattr(scorer_logic, "find_relevant_chunks", lambda *a: calls.append(a) or chunks)
    monkeypatch.setattr(scorer_logic.llm, "llm_scorer", lambda *a: answer(80))

    result = scorer_logic.run_scorer("user-1", f"  {JOB}  ")

    assert calls == [([JOB], "query"), ("user-1", [0.5], DEFAULT_N_RESULTS, THRESHOLD)]
    assert result["profile_chunks"] == chunks


@pytest.mark.parametrize("raw, shown", [("140", 100), ("-5", 0), ("87.4", 87)])
def test_score_stays_between_0_and_100(scorer, monkeypatch, raw, shown):
    monkeypatch.setattr(scorer_logic.llm, "llm_scorer", lambda *a: answer(raw))

    assert scorer_logic.run_scorer("user-1", JOB)["fit_score"] == shown


@pytest.mark.parametrize("reply", ["not json", "[]", '{"fit_score": 80}', answer('"high"'), answer("null"), answer("Infinity")])
def test_unusable_ai_answer_is_not_a_crash(client, scorer, monkeypatch, reply):
    monkeypatch.setattr(scorer_logic.llm, "llm_scorer", lambda *a: reply)

    response = client.post("/api/v1/scorer", json={"job_description": JOB})

    assert (response.status_code, response.json()["code"]) == (502, "AI_BAD_RESPONSE")


def test_nothing_relevant_is_its_own_error(client, scorer, monkeypatch):
    monkeypatch.setattr(scorer_logic, "find_relevant_chunks", lambda *a: [])

    response = client.post("/api/v1/scorer", json={"job_description": JOB})

    assert (response.status_code, response.json()["code"]) == (422, "NO_RELEVANT_DOCUMENTS")


def test_short_job_post_is_not_blamed_on_documents(client):
    response = client.post("/api/v1/scorer", json={"job_description": "  dev  "})

    assert (response.status_code, response.json()["code"]) == (400, "INVALID_INPUT")
    assert "too short" in response.json()["detail"]


def test_german_letter_receives_soft_skills_as_strengths(monkeypatch):
    seen = {}

    def fake(prompt, job):
        seen["prompt"] = prompt["content"]
        return '{"job_title": null, "company_name": "Acme", "plan": [], "opening": "a", "body": "b", "closing": "c"}'
    monkeypatch.setattr(cover_letter_logic, "llm_cover_letter", fake)

    letter = cover_letter_logic.run_cover_letter(
        "cv", "Wir suchen für die Stelle Erfahrung und Kenntnisse", ["Vue"], "Strong", ["React"], ["Teamwork"], "ok")

    assert "Soft skills: ['Teamwork']" in seen["prompt"] and "['Vue']" in seen["prompt"]
    assert (letter["language"], letter["address"], letter["body"]) == ("German", "Sie", ["b"])


def test_letter_without_optional_facts_still_arrives(monkeypatch):
    monkeypatch.setattr(cover_letter_logic, "llm_cover_letter", lambda *a: '{"opening": "a", "body": ["b"], "closing": "c"}')

    letter = cover_letter_logic.run_cover_letter("cv", JOB, [], "Strong", ["React"], [], "ok")

    assert (letter["company_name"], letter["plan"], letter["language"]) == (None, [], "English")


@pytest.mark.parametrize("scored, message", [
    ({}, "score the job first"),
    ({"fit_category": "Low", "reasoning": "ok"}, "at least one strength"),
])
def test_letter_says_what_is_missing(client, scored, message):
    response = client.post("/api/v1/cover_letter", json={"job_description": JOB, **scored})

    assert (response.status_code, response.json()["code"]) == (400, "INVALID_INPUT")
    assert message in response.json()["detail"]
