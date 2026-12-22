import httpx, openai, pytest, exceptions
from types import SimpleNamespace
from clients import llm, open_ai_client

REQ = httpx.Request("POST", "https://example.test")


def status_error(cls, code):
    """Build an SDK error that needs an HTTP response (429, 500, 401)."""
    return cls("provider says boom", response=httpx.Response(code, request=REQ), body=None)

def fake_response(content="ok", finish_reason="stop", choices=True):
    """Looks like the SDK's response: response.choices[0].message.content"""
    choice = SimpleNamespace(message=SimpleNamespace(content=content), finish_reason=finish_reason)
    return SimpleNamespace(choices=[choice] if choices else [], usage=None)


def use_client(monkeypatch, create):
    """Replace the LLM client; `create` plays chat.completions.create."""
    fake = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    monkeypatch.setattr(llm, "initialize_client", lambda: fake)

# 1. Error translation: one test, many cases
@pytest.mark.parametrize("error, expected", [
    (openai.APITimeoutError(request=REQ),                   exceptions.LLMTimeoutError),
    (status_error(openai.RateLimitError, 429),              exceptions.LLMUnavailableError),
    (status_error(openai.InternalServerError, 500),         exceptions.LLMUnavailableError),
    (status_error(openai.AuthenticationError, 401),         exceptions.LLMServiceError),
    (openai.APIError("boom", REQ, body=None),               exceptions.LLMServiceError),
])
def test_sdk_errors_are_translated(error, expected):
    result = llm._to_sumud_error("scorer", error)
    assert type(result) is expected                   # exact class: STATUS_MAP looks up by exact class exact class
    assert "boom" not in result.message               # provider text never reaches the user
    assert result.details["feature"] == "scorer"      # ...it goes to details, for the log


# 2. _call_llm never returns an empty result
def test_no_choices_raises(monkeypatch):
    use_client(monkeypatch, lambda **kw: fake_response(choices=False))
    with pytest.raises(exceptions.LLMResponseError):
        llm._call_llm("scorer", messages=[])


# 3. Streaming: empty chunks are skipped, the stream is always closed
class FakeStream:
    def __init__(self, *chunks):
        self.chunks, self.closed = chunks, False
    def __iter__(self):
        for c in self.chunks:
            if isinstance(c, Exception):
                raise c
            yield c
    def close(self):
        self.closed = True

def chunk(text):
    return SimpleNamespace(choices=[SimpleNamespace(delta=SimpleNamespace(content=text))])

def test_stream_skips_empty_chunks_and_closes(monkeypatch):
    stream = FakeStream(chunk("Hel"), SimpleNamespace(choices=[]), chunk("lo"))
    assert list(llm._read_stream("chat_streamer", stream)) == ["Hel", "lo"]
    assert stream.closed


def test_stream_without_text_raises_and_closes():
    stream = FakeStream(SimpleNamespace(choices=[]), chunk(None))   # empty chunk + chunk with no text
    gen = llm._read_stream("chat_streamer", stream)                 # nothing runs yet: it's a generator

    with pytest.raises(exceptions.LLMResponseError):
        list(gen)                                                   # the reading happens here

    assert stream.closed


# 4. What we send, and when a failure surfaces
PROMPT = {"role": "system", "content": "context"}

def test_messages_are_one_flat_list_in_order(monkeypatch):
    sent = {}

    def create(**kwargs):
        sent.update(kwargs)
        return FakeStream(chunk("hi"))
    use_client(monkeypatch, create)
    history = [{"role": "user", "content": "before"}, {"role": "assistant", "content": "answer"}]

    list(llm.llm_chat_stream(PROMPT, "now", history))

    assert sent["messages"] == [PROMPT, *history, {"role": "user", "content": "now"}]


def test_one_conversation_never_leaks_into_the_next(monkeypatch):
    sent = []

    def create(**kwargs):
        sent.append(kwargs["messages"])
        return FakeStream(chunk("hi"))
    use_client(monkeypatch, create)

    list(llm.llm_chat_stream(PROMPT, "secret of user A"))
    list(llm.llm_chat_stream(PROMPT, "question of user B"))

    assert sent[1] == [PROMPT, {"role": "user", "content": "question of user B"}]


def test_provider_failure_is_raised_before_the_first_chunk(monkeypatch):
    def create(**kwargs):
        raise openai.APITimeoutError(request=REQ)
    use_client(monkeypatch, create)

    with pytest.raises(exceptions.LLMTimeoutError):
        llm.llm_chat_stream(PROMPT, "hi")       # note: not iterated


def test_failure_while_reading_is_translated_and_closes():
    stream = FakeStream(chunk("Hel"), status_error(openai.RateLimitError, 429))
    gen = llm._read_stream("chat_streamer", stream)

    assert next(gen) == "Hel"
    with pytest.raises(exceptions.LLMUnavailableError):
        next(gen)
    assert stream.closed


def test_a_slow_provider_is_asked_once(monkeypatch):
    # three tries of 60 s would outlast the browser, which gives up after 120 s
    calls = []

    def too_slow(request):
        calls.append(request)
        raise httpx.ReadTimeout("too slow", request=request)
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    open_ai_client.initialize_client.cache_clear()
    real = open_ai_client.initialize_client()
    open_ai_client.initialize_client.cache_clear()
    client = real.with_options(http_client=httpx.Client(transport=httpx.MockTransport(too_slow)))
    monkeypatch.setattr(llm, "initialize_client", lambda: client)

    with pytest.raises(exceptions.LLMTimeoutError):
        llm.llm_scorer({"role": "system", "content": "score"}, "a job")

    assert len(calls) == 1
