import json, logging
from typing import Annotated, Iterator, Literal
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, StringConstraints
import exceptions
from business_logic.chat_logic import process_chat_stream
from error_handlers import public_message
from routers.dependencies import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "X-Accel-Buffering": "no",      # stops proxies from holding the text back
}


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
    # Earlier turns of THIS conversation. The browser keeps them and sends them along,
    # so the server never holds one user's messages where another request could read them.
    history: list[ChatTurn] = []


@router.post("/chat/stream")
def chat_stream(request: ChatRequest, user_id: str = Depends(get_current_user)):
    history = [turn.model_dump() for turn in request.history]
    # Search and the opening of the AI stream happen here, before the status line is sent,
    # so a failure still reaches the global handler and gets a real status code.
    deltas = process_chat_stream(request.message, user_id, history)
    return StreamingResponse(to_sse(deltas), media_type="text/event-stream", headers=SSE_HEADERS)


def _event(payload: dict) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


def to_sse(deltas: Iterator[str]) -> Iterator[str]:
    """Plain generator on purpose: Starlette runs it in a thread, so a slow AI
    stream does not block other requests. Errors become one safe `error` event."""
    try:
        for delta in deltas:
            if delta:
                yield _event({"delta": delta})
        yield "data: [DONE]\n\n"
    except exceptions.SumudError as e:
        logger.error("Chat stream failed: %s details=%s", type(e).__name__, e.details, exc_info=e)
        yield _event({"error": public_message(e), "code": e.code})
    except Exception:
        logger.exception("Chat stream failed with an unexpected error")
        yield _event({"error": "The answer was interrupted. Please try again.", "code": "INTERNAL_ERROR"})
