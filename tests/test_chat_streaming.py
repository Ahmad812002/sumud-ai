"""Tests for clients/llm.py: what we send to the AI and how we read its stream.

The router's side of streaming (SSE events, status codes) is in test_chat_router.py.
"""
from types import SimpleNamespace as N
from unittest.mock import MagicMock
import httpx, openai, pytest
import exceptions
from clients import llm

PROMPT = {"role": "system", "content": "context"}


def text(content):
    return N(choices=[N(delta=N(content=content))])


LAST_CHUNK = N(choices=[])      # providers end the stream with a chunk that has no choices


class FakeStream:
    def __init__(self, *items):
        self.items, self.closed = items, False

    def __iter__(self):
        for item in self.items:
            if isinstance(item, Exception):
                raise item
            yield item

    def close(self):
        self.closed = True


@pytest.fixture
def provider(monkeypatch):
    client = MagicMock()
    monkeypatch.setattr(llm, "initialize_client", lambda: client)
    return client.chat.completions.create


def test_messages_are_one_flat_list_in_order(provider):
    provider.return_value = FakeStream(text("hi"))
    history = [{"role": "user", "content": "before"}, {"role": "assistant", "content": "answer"}]

    list(llm.llm_chat_stream(PROMPT, "now", history))

    assert provider.call_args.kwargs["messages"] == [PROMPT, *history, {"role": "user", "content": "now"}]


def test_one_conversation_never_leaks_into_the_next(provider):
    provider.side_effect = lambda **kwargs: FakeStream(text("hi"))

    list(llm.llm_chat_stream(PROMPT, "secret of user A"))
    list(llm.llm_chat_stream(PROMPT, "question of user B"))

    assert "secret of user A" not in str(provider.call_args.kwargs["messages"])


def test_final_chunk_without_choices_is_ignored(provider):
    stream = FakeStream(text("Hel"), text("lo"), LAST_CHUNK)
    provider.return_value = stream

    assert list(llm.llm_chat_stream(PROMPT, "hi")) == ["Hel", "lo"]
    assert stream.closed


def test_provider_failure_is_raised_before_the_first_chunk(provider):
    provider.side_effect = openai.APITimeoutError(httpx.Request("POST", "http://ai"))

    with pytest.raises(exceptions.LLMTimeoutError):
        llm.llm_chat_stream(PROMPT, "hi")       # note: not iterated


def test_empty_stream_is_an_error(provider):
    provider.return_value = FakeStream(LAST_CHUNK)

    with pytest.raises(exceptions.LLMResponseError):
        list(llm.llm_chat_stream(PROMPT, "hi"))
