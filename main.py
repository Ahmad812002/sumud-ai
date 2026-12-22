import logging, os
from dotenv import load_dotenv
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()   # before the routers: clients read their keys from the environment

from error_handlers import register_error_handlers
from routers import documents, scorer, chat, cover_letter, preferences, auth, sign_in
from routers.dependencies import get_current_user

logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Sumud AI")

register_error_handlers(app)    # must stay above CORSMiddleware (see CatchUnhandledErrors)

origins = [
    "http://localhost",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://127.0.0.1:8000",
    "http://localhost:8000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    os.environ.get("VITE_BASE_URL"),
    "*"
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin for origin in origins if origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],

)

# A safety net: a new route in these files needs a session even if its author forgets to ask for one.
signed_in = [Depends(get_current_user)]

app.include_router(scorer.router, prefix="/api/v1", tags=["scorer"], dependencies=signed_in)
app.include_router(chat.router, prefix="/api/v1", tags=["chat"], dependencies=signed_in)
app.include_router(cover_letter.router, prefix="/api/v1", tags=["cover-letter"], dependencies=signed_in)
app.include_router(preferences.router, prefix="/api/v1", tags=["preferences"])
app.include_router(documents.router, prefix="/api/v1", tags=["documents"], dependencies=signed_in)
app.include_router(auth.router, prefix="/api/v1", tags=["users"])
app.include_router(sign_in.router, prefix="/api/v1", tags=["sign-in"])


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
