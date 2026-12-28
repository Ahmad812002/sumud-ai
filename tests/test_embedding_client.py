"""Tests for clients/embedding_client.py: what we send to Google and how its failures come back.

The real google-genai SDK runs here. Only the network is replaced, so a change in how the SDK
builds its requests or reports its errors is noticed too."""
import json
import httpx, pytest
from google import genai
from google.genai import types
import exceptions
from clients import embedding_client
from config.settings import EMBEDDING_DIMENSIONS


# `.invalid` never resolves: if a future SDK ignored our fake network, the test would fail
# instead of reaching Google.
NOWHERE = "https://ai.invalid"
RealClient = genai.Client
real_get_client = embedding_client.get_genai_client


@pytest.fixture(autouse=True)
def fresh_client(monkeypatch):
    def no_network(*args, **kwargs):
        raise AssertionError("this test must replace the network first")
    monkeypatch.setattr(genai, "Client", no_network)
    # the client is cached for the life of the process: never carry one from test to test
    real_get_client.cache_clear()
    yield
    real_get_client.cache_clear()


def use_google(monkeypatch, handler):
    """Replace the network. `handler` gets the JSON we sent and returns an httpx.Response."""
    sent = []

    def transport(request):
        body = json.loads(request.content)
        sent.append(body)
        return handler(body)

    client = RealClient(api_key="test-key", http_options=types.HttpOptions(
        base_url=NOWHERE, client_args={"transport": httpx.MockTransport(transport)}))
    monkeypatch.setattr(embedding_client, "get_genai_client", lambda: client)
    return sent


def texts_in(body):
    return [r["content"]["parts"][0]["text"] for r in body["requests"]]


def one_vector_per_text(body):
    # the vector carries the number at the end of its text, so the order can be checked
    return httpx.Response(200, json={"embeddings": [{"values": [float(t.split()[-1])]} for t in texts_in(body)]})


def test_long_lists_are_sent_in_batches_and_keep_their_order(monkeypatch):
    sent = use_google(monkeypatch, one_vector_per_text)

    vectors = embedding_client.embed_texts([f"chunk {i}" for i in range(250)])

    assert [len(body["requests"]) for body in sent] == [100, 100, 50]
    assert vectors == [[float(i)] for i in range(250)]


@pytest.mark.parametrize("args, expected", [
    (("query",),                "task: search result | query: text 1"),
    (("document", "cv.pdf"),    "title: cv.pdf | text: text 1"),
    ((),                        "title: none | text: text 1"),
])
def test_the_task_is_written_into_the_text(monkeypatch, args, expected):
    sent = use_google(monkeypatch, one_vector_per_text)

    embedding_client.embed_texts(["text 1"], *args)

    assert texts_in(sent[0]) == [expected]
    assert sent[0]["requests"][0]["outputDimensionality"] == EMBEDDING_DIMENSIONS


def test_count_mismatch_is_an_error(monkeypatch):
    # saving fewer vectors than chunks would attach them to the wrong text
    use_google(monkeypatch, lambda body: httpx.Response(200, json={"embeddings": [{"values": [0.1]}]}))

    with pytest.raises(exceptions.EmbeddingServiceError) as caught:
        embedding_client.embed_texts(["a", "b"])

    assert caught.value.details == {"expected": 2, "got": 1}


@pytest.mark.parametrize("status, expected, code", [
    (429, exceptions.LLMUnavailableError, "AI_BUSY"),
    (400, exceptions.EmbeddingServiceError, "AI_UNAVAILABLE"),
    (500, exceptions.EmbeddingServiceError, "AI_UNAVAILABLE"),
])
def test_google_errors_are_translated(monkeypatch, status, expected, code):
    use_google(monkeypatch, lambda body: httpx.Response(status, json={"error": {"code": status, "message": "boom"}}))

    with pytest.raises(expected) as caught:
        embedding_client.embed_texts(["a"])

    assert (type(caught.value), caught.value.code) == (expected, code)
    assert "boom" not in caught.value.message           # Google's text never reaches the user
    assert "boom" in caught.value.details["reason"]     # ...it goes to details, for the log


def test_timeout_is_translated(monkeypatch):
    def too_slow(body):
        raise httpx.ReadTimeout("too slow")
    use_google(monkeypatch, too_slow)

    with pytest.raises(exceptions.EmbeddingServiceError):
        embedding_client.embed_texts(["a"])


def test_missing_key_reaches_the_caller_untouched(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setenv("GOOGLE_API_KEY", "not-ours")    # the SDK would pick this up by itself

    with pytest.raises(exceptions.ConfigurationError, match="Missing GEMINI_API_KEY in .env"):
        embedding_client.embed_texts(["a"])


def test_every_request_has_our_key_and_a_timeout(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "ours")
    monkeypatch.setenv("GOOGLE_API_KEY", "not-ours")
    seen = {}

    def transport(request):
        seen.update(key=request.headers["x-goog-api-key"], timeout=request.extensions["timeout"]["read"])
        return httpx.Response(200, json={"embeddings": [{"values": [0.1]}]})

    def client_without_network(api_key, http_options):
        http_options.base_url = NOWHERE
        http_options.client_args = {"transport": httpx.MockTransport(transport)}
        return RealClient(api_key=api_key, http_options=http_options)
    monkeypatch.setattr(genai, "Client", client_without_network)

    embedding_client.embed_texts(["a"])

    assert seen == {"key": "ours", "timeout": 30.0}     # httpx counts in seconds
