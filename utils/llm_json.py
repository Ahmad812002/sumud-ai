import json, re
import exceptions

_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$")


def parse_llm_json(reply: str, required: list[str]) -> dict:
    """Read the JSON object the AI was asked for. Anything else is an LLMResponseError,
    including valid JSON with a missing key (that used to surface as a 500)."""
    try:
        result = json.loads(_FENCE.sub("", reply.strip()))
    except json.JSONDecodeError as e:
        raise exceptions.LLMResponseError("The AI answered in a form Sumud could not read. Please try again.") from e
    missing = [key for key in required if not isinstance(result, dict) or key not in result]
    if missing:
        raise exceptions.LLMResponseError("The AI answer was incomplete. Please try again.", details={"missing": missing})
    return result
