"""Turns every failure into one JSON shape, so the frontend has one thing to read:

    {"detail": "<safe sentence>", "code": "<STABLE_CODE>", "fields": {...}?, "ref": "<id>"?}

- `fields` appears on validation errors: one message per form field.
- `ref` appears on 5xx errors: the same id is in the log line, so a user can quote
  it and we can find the traceback.
"""
import logging, uuid
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
import exceptions

logger = logging.getLogger(__name__)

# The lookup is by exact class: every class in exceptions.py needs its own line here.
STATUS_MAP = {
    exceptions.SumudError: 400,
    exceptions.DocumentError: 422,
    exceptions.DuplicateDocumentError: 409,
    exceptions.UnsupportedFileTypeError: 415,
    exceptions.EmptyFileError: 422,
    exceptions.DocumentReadError: 422,
    exceptions.FileTooLargeError: 413,
    exceptions.DocumentNotFoundError: 404,
    exceptions.NoRelevantContextError: 422,
    exceptions.InvalidInputError: 400,
    exceptions.VectorStoreError: 503,           # our database is unavailable or failing
    exceptions.EmbeddingServiceError: 502,      # external provider failed
    exceptions.LLMServiceError: 502,
    exceptions.LLMTimeoutError: 504,
    exceptions.LLMResponseError: 502,
    exceptions.LLMUnavailableError: 503,
    exceptions.ExternalServiceError: 502,
    exceptions.ConfigurationError: 500,
    exceptions.UserAlreadyExistsError: 409,
    exceptions.AuthenticationError: 401,
    exceptions.EmailNotConfirmedError: 403,
    exceptions.InvalidTokenError: 401,
    exceptions.UserNotFoundError: 404,
    exceptions.TooManyRequestsError: 429,
    exceptions.DatabaseError: 503,
}

INTERNAL_MESSAGE = "Something went wrong on our side. Please try again."
MISCONFIGURED_MESSAGE = "Sumud is not set up correctly on the server."


def new_ref() -> str:
    return uuid.uuid4().hex[:8]


def public_message(exc: exceptions.SumudError) -> str:
    # A configuration message names env vars: useful in the log, not to a visitor.
    return MISCONFIGURED_MESSAGE if isinstance(exc, exceptions.ConfigurationError) else exc.message


async def sumud_error_handler(request: Request, exc: exceptions.SumudError):
    status = STATUS_MAP.get(type(exc), 400)
    body = {"detail": public_message(exc), "code": exc.code}
    if status >= 500:
        body["ref"] = new_ref()
    if status >= 500 or exc.__cause__:
        # exc_info logs the full chain: "The above exception was the direct cause of..."
        logger.error("%s on %s %s ref=%s details=%s", type(exc).__name__, request.method,
                     request.url.path, body.get("ref", "-"), exc.details, exc_info=exc)
    return JSONResponse(status_code=status, content=body)


def _field_message(error: dict) -> str:
    kind, field = error["type"], str(error["loc"][-1])
    ctx = error.get("ctx", {})
    if kind == "missing":
        return "This field is required"
    if field == "email":
        return "Enter a valid email address, like name@example.com"
    if kind == "value_error" and field == "password":
        return str(ctx["error"])    # our own rule text from SignUpRequest, never the password itself
    if kind == "string_too_short":
        return f"Use at least {ctx.get('min_length')} characters" if ctx.get("min_length", 0) > 1 else "This field is required"
    if kind == "string_too_long":
        return f"Keep this under {ctx.get('max_length')} characters"
    return "This value is not valid"


async def validation_error_handler(request: Request, exc: RequestValidationError):
    # FastAPI's default body repeats what was sent, including passwords. Ours never does.
    fields = {}
    for error in exc.errors():
        fields.setdefault(str(error["loc"][-1]), _field_message(error))
    detail = "Some of the information sent was not valid. Please check it and try again."
    return JSONResponse(status_code=422, content={"detail": detail, "code": "VALIDATION_ERROR", "fields": fields})


class CatchUnhandledErrors:
    """Last resort for real bugs (KeyError, TypeError...).

    This is a middleware and not an exception handler on purpose: Starlette runs the
    handler for plain `Exception` outside CORSMiddleware, so the browser blocked the
    response and users saw "can't reach the server" for every bug.
    """
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        started = False

        async def tracked_send(message):
            nonlocal started
            started = started or message["type"] == "http.response.start"
            await send(message)

        try:
            await self.app(scope, receive, tracked_send)
        except Exception:
            ref = new_ref()
            logger.exception("Unhandled error on %s %s ref=%s", scope["method"], scope["path"], ref)
            if started:
                raise       # the status line is already sent; nothing better to say
            response = JSONResponse(status_code=500, content={
                "detail": INTERNAL_MESSAGE, "code": "INTERNAL_ERROR", "ref": ref})
            await response(scope, receive, send)


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(exceptions.SumudError, sumud_error_handler)
    app.add_exception_handler(RequestValidationError, validation_error_handler)
    app.add_middleware(CatchUnhandledErrors)    # add before CORSMiddleware, so CORS wraps it
