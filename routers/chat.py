import json, asyncio

from pydantic import BaseModel
from fastapi import APIRouter, Depends
from business_logic.chat_logic import process_chat_stream
from fastapi.responses import StreamingResponse
from routers.dependencies import get_current_user

router = APIRouter()

class ChatRequest(BaseModel):
    message: str

@router.post("/chat/stream")
async def chat_stream(request: ChatRequest, user_id: str= Depends(get_current_user)):
    async def event_generator():
        try:
            for chunk in process_chat_stream(request.message, user_id):
                if chunk:
                    yield f"data: {json.dumps({'delta': chunk}, ensure_ascii=False)}\n\n"
                    await asyncio.sleep(0)
            yield "data: [DONE]\n\n"
        except Exception as e:
            print(e)
            error = json.dumps({"error": str(e)}, ensure_ascii=False)
            yield f"data: {error}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )

