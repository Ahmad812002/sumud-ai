from typing import Iterator

from clients.open_ai_client import initialize_client
import openai, logging
import exceptions

logger = logging.getLogger(__name__)
MODEL = "gemini-3.5-flash-lite"


def _details(feature: str, e: Exception) -> dict:
    return {"feature": feature, "reason": f"{type(e).__name__}: {e}"}


def _to_sumud_error(feature: str, e: openai.APIError):
    """Translate one SDK error into one of our exceptions. Most specific first."""
    if isinstance(e, openai.APITimeoutError):
        return exceptions.LLMTimeoutError("The AI service took too long to respond", details=_details(feature, e))
    if isinstance(e, openai.RateLimitError):
        return exceptions.LLMUnavailableError("The AI service is busy, please try again shortly", details=_details(feature, e))
    if isinstance(e, openai.InternalServerError):
        return exceptions.LLMUnavailableError("The AI service is temporarily unavailable, please try again", details=_details(feature, e))
    if isinstance(e, openai.AuthenticationError):
        return exceptions.LLMServiceError("The AI service is not configured correctly", details=_details(feature, e))
    return exceptions.LLMServiceError("The AI service failed", details=_details(feature, e))


def _call_llm(feature: str, **kwargs) -> str | Iterator[str]:   # from typing import Iterator
    """The only place that talks to the provider. Every failure becomes one of our exceptions."""
    try:
        response = initialize_client().chat.completions.create(model=MODEL, timeout=60, **kwargs)
    except openai.APIError as e:
        raise _to_sumud_error(feature, e) from e

    if kwargs.get("stream"):
        return _read_stream(feature, response)   # a stream has no .message: read it chunk by chunk

    if not response.choices:
        raise exceptions.LLMResponseError("The AI service returned no result", details={"feature": feature})
    choice = response.choices[0]
    logger.info("LLM %s usage: %s", feature, response.usage)
    if choice.finish_reason == "length":
        raise exceptions.LLMResponseError("The AI response was cut off", details={"feature": feature, "usage": str(response.usage)})
    if not choice.message.content:
        raise exceptions.LLMResponseError("The AI service returned an empty response", details={"feature": feature})
    return choice.message.content

# LLM function to generate a job fit score based on the job description and user preferences
def llm_scorer(prompt, job_description) -> str:
    return _call_llm(
        "scorer",
        messages=[prompt, {"role": "user", "content": f"Please evaluate this job description: {job_description}"}],
        max_tokens=1024,
        response_format={"type": "json_object"},
        temperature=0.0,          # reliable scoring needs low creativity
    )

# LLM function to generate a cover letter based
def llm_cover_letter(prompt, job_description) -> str:
    return _call_llm(
        "cover_letter",
        messages=[prompt, {"role": "user",
                           "content": f"Please evaluate this job description for building the coverletter: {job_description}"}],
        max_tokens=4096,
        response_format={"type": "json_object"},
        reasoning_effort="high",
        temperature=1,
    )


# LLM function to generate chat_bot
def llm_chat(prompt, message) -> str:
    
    return _call_llm(
        "chat",
        messages=[prompt, {"role": "user", "content": message}],
        max_tokens=2048,
        reasoning_effort="high",
        temperature=1.0,
    )

def llm_chat_stream(prompt, message, history=None) -> Iterator[str]:
    """Open the stream now (errors are raised here) and return an iterator of text chunks.

    `history` holds the earlier turns of this one conversation. It is passed in on every
    call: a module-level list would mix the conversations of different users."""
    return _call_llm(
        "chat_streamer",
        messages=[prompt, *(history or []), {"role": "user", "content": message}],
        temperature=1.0,
        reasoning_effort="medium",
        max_tokens=2048,
        stream=True,
    )

def _read_stream(feature, stream):
    """GENERATOR: yields text pieces. SDK errors while reading are translated too."""
    got_text = False
    try:
        for chunk in stream:
            if not chunk.choices:              # the last chunk can have an empty list
                continue
            choice = chunk.choices[0]
            text = choice.delta.content if choice.delta else None
            if text:
                got_text= True
                yield text
    except openai.APIError as e:
        raise _to_sumud_error(feature, e) from e
    finally:
        stream.close()
    if not got_text:
        raise exceptions.LLMResponseError("The AI service returned an empty response", details={"feature": feature})

