import httpx, openai, pytest, exceptions
from types import SimpleNamespace
from clients import llm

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