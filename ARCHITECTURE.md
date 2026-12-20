# Sumud AI: Backend Architecture

> Audience: everyone who changes the backend (Ahmad, Omar, Rawand, and future contributors).
> Status: updated 29 Nov 2026 for `feature/backend-auth-clients` (sign-up, Supabase/Chroma/OpenAI clients, first pytest suite) and `feature/frontend-themes-chat-streaming` (themes, streaming chat). It describes `dev` as it will be after both branches are merged.
> Markers: **(planned)** means the rule is agreed but the code does not follow it yet. **(streaming branch)** means the code exists only on `feature/frontend-themes-chat-streaming`. Section 13 lists every open gap.
> If a file or folder moves, update this document in the same pull request.

## Contents

1. Layers and dependency direction
2. Branches and workflow
3. Folder map
4. Configuration and secrets
5. Error handling
6. Authentication and users
7. RAG conventions
8. LLM conventions and streaming
9. Logging and privacy
10. How to add a feature
11. Pull request checklist
12. Testing
13. Known gaps and backlog

---

## 1. Layers and dependency direction

```
Frontend (src/services/api.js)
        |  HTTP
        v
 routers/            HTTP only
        |
        v
 business_logic/     rules and orchestration
        |
        v
 data_access/        reads and writes data
        |
        v
 clients/            outside providers (LLM, embeddings, Chroma, Supabase)
```

**Calls only go downward, one layer at a time.** Routers call `business_logic`, `business_logic` calls `data_access`, and `data_access` calls `clients`. Routers never call Chroma, the LLM or Supabase directly. A lower layer never imports a higher one: `data_access` never imports `business_logic`, and nothing imports `main.py`.

| Layer | Folder | Its job | It must NOT |
|---|---|---|---|
| Frontend | `frontend/src/services/api.js` | Send requests; turn error responses into one `ApiError` **(planned)** | Contain business rules |
| Router | `routers/` | Validate input shape and file basics, call ONE `business_logic` function, return the result and choose the success status (200/201) | Contain logic, call Chroma/LLM/Supabase, catch exceptions (one exception: section 8.2) |
| Business logic | `business_logic/` | Business rules: dedupe, chunking, thresholds, building prompts, order of steps, rollback of multi-step writes | Know about HTTP (`HTTPException`, `JSONResponse`, status codes) |
| Data access | `data_access/` | Read and write storage (one write per function), reshape results into plain lists/dicts | Make business decisions, roll back other writes, swallow errors, return HTTP objects |
| Clients | `clients/` | Build and cache the connection to ONE outside provider each. Translate provider errors into our exceptions | Contain business rules |

Why this matters: each layer can be tested and changed alone. If `data_access` returned HTTP responses, it could never be reused from a script or a test.

---

## 2. Branches and workflow

| Branch | Purpose |
|---|---|
| `main` | Stable version |
| `test` | Testing before release |
| `dev` | Default branch. Features are merged here |
| `feature/<area>-<topic>` | One topic each, for example `feature/backend-auth-clients`. Cut from `dev`, merged back into `dev` by pull request |

- Intended promotion flow: `feature/*` -> `dev` -> `test` -> `preprod` -> `main`. This is a draft until Omar and Rawand agree, and `preprod` does not exist yet.
- Before opening a pull request: bring the latest `dev` into your branch, run `python -m pytest -q`, and go through the checklist in section 11.
- If two branches need the same new file (for example a new client), merge the branch that adds it first, then update the other branch from `dev`. Never depend on a file that is only on your machine: check with a clean clone that the branch starts.

---

## 3. Folder map: what each folder is for and which files go in it

### Root files

- `main.py`: creates the app, sets CORS, mounts the `/cv` and `/knowledge_base` static folders, registers the routers, and holds the global exception handlers and `STATUS_MAP`.
- `exceptions.py`: ALL domain exceptions live here. It imports nothing from the app, so every layer can import it.
- `requirements.txt`: every Python package the backend imports. Frontend packages go in `frontend/package.json`.
- `dockerfile`, `docker-compose.yml`, `.dockerignore`: container setup.
- `.gitignore`: keeps secrets, user files, local data and private business notes out of git.

### `routers/`

HTTP layer. One router file per resource; each endpoint calls one `business_logic` function and returns its result. Every route is mounted under `/api/v1`.

- Current files: `auth.py`, `chat.py`, `cover_letter.py`, `documents.py`, `initialize_router.py`, `preferences.py`, `scorer.py`.
- Add a new file here when you add a new resource (name it after the resource).
- No logic, no `try/except`, no `HTTPException`.

| Method and path | Router | Calls |
|---|---|---|
| `POST /signup` | `auth.py` | `auth_logic.sign_up_user` |
| `POST /resend-confirmation` | `auth.py` | `auth_logic.resend_confirmation_email` |
| `POST /chat` | `chat.py` | `chat_logic.process_chat` |
| `POST /chat/stream` **(streaming branch)** | `chat.py` | `chat_logic.process_chat_stream` |
| `POST /scorer` | `scorer.py` | `scorer_logic.run_scorer` |
| `POST /cover_letter` | `cover_letter.py` | `cover_letter_logic.run_cover_letter` |
| `POST /upsert_preferences`, `GET /get_preferences` | `preferences.py` | `preferences_logic` |
| `POST /ingest_document`, `POST /upload_cv`, `GET /get_cv`, `GET /get_documents`, `GET /get_records_count` | `documents.py` | `embeddings_logic` (the two `get_` record routes still call `data_access` directly, see section 13) |

### `business_logic/`

The rules of the product, and the order in which steps happen.

- Current files: `auth_logic.py`, `chat_logic.py`, `cover_letter_logic.py`, `embeddings_logic.py`, `preferences_logic.py`, `scorer_logic.py`.
- Add a new `<feature>_logic.py` here for each new feature.
- Raises our exceptions. Never touches HTTP.

### `data_access/`

Reads and writes data. Reshapes raw results into plain lists and dicts, with no decisions.

- Current files:
  - `db.py`: Chroma collections (`get_embeddings_collection`, `get_preferences_collection`, `get_records`, deletes) and Supabase users (`create_auth_user`, `create_profile_user`, `delete_auth_user`).
  - `embeddings.py`: `store_embeddings`, `search_embedding`, `is_document_exists`.
  - `document_reader.py`: file to text.
- Add a file here when a new kind of storage or file reading is needed. When `db.py` grows, split it into one file for Chroma and one for users.
- Wraps storage failures in our exceptions (`VectorStoreError`, `DatabaseError`, `DocumentReadError`, ...) with `raise ... from e`.

### `clients/`

One file per outside provider. This is where connections are built and provider errors are translated.

| File | Main function | Provider | Env vars |
|---|---|---|---|
| `open_ai_client.py` | `initialize_client()` | Gemini through its OpenAI-compatible API. Also logs in to Nomic | `GEMINI_API_KEY`, `NOMIC_API_KEY` |
| `llm.py` | `_call_llm()`, `llm_scorer`, `llm_cover_letter`, `llm_chat` (`llm_chat_stream` on the streaming branch) | The LLM calls. `MODEL` is set here | none (uses `initialize_client()`) |
| `embedding_client.py` | `get_embeddings(texts, task_type)` | Nomic, `nomic-embed-text-v1.5` | none (login happens in `open_ai_client.py`) |
| `chromadb_client.py` | `get_chroma_client()` | Chroma Cloud | `CHROMA_TENANT`, `CHROMA_DATABASE`, `CHROMA_API_KEY` |
| `supabase_client.py` | `get_supabase()` | Supabase (Auth and Postgres) | `SUPABASE_URL`, `SUPABASE_KEY` |

`client.py` was removed; its code now lives in `open_ai_client.py`.

**How clients are built:**

- Each builder is a function with `@lru_cache(maxsize=1)`. The first call connects; later calls return the same object. This replaces the old `global _client` pattern.
- Check the required env vars first and raise `ConfigurationError` if one is missing. Then connect, and wrap a connection failure once with `raise ExternalServiceError(...) from e`. Raise the `ConfigurationError` outside the `try`, so it is not wrapped a second time.
- Call the builder inside the function that needs it, not at module level. `_client = initialize_client()` at the top of a file runs at import time: a missing key crashes the whole app at start, and the cache gives no benefit. (`llm.py` and `routers/chat.py` still do this; see section 13.)
- In tests, clear the cache between tests with `get_supabase.cache_clear()` (see the autouse fixture in `tests/test__sign_up.py`).

### `config/`

Configuration that is not code logic.

- Current files: `prompts.py` (prompt-building functions), `settings.py` (shared constants: `THRESHOLD`, `CHAT_THRESHOLD`, `DEFAULT_N_RESULTS`, `CHUNK_SIZE`, `OVERLAP_SIZE`, `ALLOWED_EXTENSIONS`).
- New thresholds, sizes and limits go in `settings.py`. Do not hard-code numbers inside functions.

### `utils/`

Small pure helpers with no outside calls.

- Current files: `fingerprint.py`.
- Add a helper here only if it has no side effects and is used by more than one place.

### `tests/`

Automated tests, run with `pytest` from the repository root.

- Current files: `__init__.py`, `test__sign_up.py`. On the streaming branch also `test_chat_streaming.py`.
- Name new files `test_<feature>.py`. See section 12.

### `knowledge_base/` and `temporary/`

Runtime folders for uploaded documents.

- `temporary/`: where an upload is saved while it is being processed. Files here are removed after every request.
- `knowledge_base/`: where processed documents are kept. `knowledge_base/cv/` holds the current CV.
- No source code goes here. Both hold users' private files and stay out of git.

### `frontend/`

The React app (Vite).

- All calls to the backend go through `src/services/api.js`. It uses axios, except `streamChatWithAi`, which uses `fetch` so it can read the response piece by piece as it arrives.
- Settings go in `frontend/.env`, which is not committed. Copy `frontend/.env.example` and fill it in.
- Themes **(streaming branch)**: `components/layout/Layout.jsx` stores the choice in the localStorage key `sumud-theme` (default `dark`) and sets `data-theme` on `<html>`. Colors are CSS variables in `src/index.css`, overridden under `:root[data-theme="light"]`.

### `docs/`

- `architecture.md`: this file. It records what we decided.
- `design/001-user-id-contract.md`: how auth and the vector store share `user_id` (draft).
- `design/002-database-and-hosting.md`: database and hosting choice (draft, decision still open).
- New decisions start as a design doc in `docs/design/`, numbered in order. When a decision is made, its result goes here.

---

## 4. Configuration and secrets

| Variable | Read by | What it is |
|---|---|---|
| `GEMINI_API_KEY` | `clients/open_ai_client.py` | LLM key (Gemini, OpenAI-compatible endpoint) |
| `NOMIC_API_KEY` | `clients/open_ai_client.py` | Embedding key (`nomic.login`) |
| `CHROMA_TENANT`, `CHROMA_DATABASE`, `CHROMA_API_KEY` | `clients/chromadb_client.py` | Chroma Cloud |
| `SUPABASE_URL` | `clients/supabase_client.py` | Supabase project URL |
| `SUPABASE_KEY` | `clients/supabase_client.py` | Must be the **service-role** key, because sign-up uses `auth.admin`. Backend only |
| `VITE_API_URL` | `frontend/src/services/api.js` | Backend base URL including `/api/v1` |
| `VITE_BASE_URL` | `main.py` (CORS origins) | Frontend URL allowed to call the backend |

Rules:

- Real `.env` files are never committed. `.gitignore` blocks `.env` and `.env.*` and allows only `.env.example`.
- Every variable has a line, with an empty value, in a `.env.example`. The frontend has one; the backend needs one **(planned)**.
- Anything starting with `VITE_` is built into the browser JavaScript, so anyone can read it. Never put a secret in a `VITE_` variable.
- The Supabase service-role key bypasses Row Level Security and can create and delete any user. It never leaves the backend.
- If a key is ever pushed to GitHub, rotate it at the provider immediately. Removing the file from git is not enough, because the history keeps it.

---

## 5. Error handling

### 5.1 Principles

1. **Raise our own exceptions, never HTTP ones, below the router.** No `HTTPException`, no `JSONResponse` in `business_logic`, `data_access` or `clients`.
2. **Translate at the boundary.** Where code touches an outside system (Chroma, the LLM API, Supabase, a file parser), wrap its failures once in one of our exceptions, always with `raise ... from e`.
3. **Do not wrap twice.** A function that only calls already-wrapped code has no `try/except`. Extra `except Exception` blocks hide the real cause.
4. **Never return an error as a normal value, and never swallow one.** No `{"error": ...}` dicts, no "Couldn't generate a response" sentence inside a 200, and no `except` block that ends without `raise`. A function returns its result or raises.
5. **Users get a safe `message`; developers get `details` in the log.** Provider text, counts and reasons go in `details` and are never sent to the client.
6. **Real bugs stay plain exceptions.** A `KeyError` or `TypeError` from our own code is not wrapped. It reaches the catch-all handler, is logged with the full traceback, and the user gets a generic 500.
7. **Missing configuration is our bug, not the user's.** A missing env var raises `ConfigurationError`, which returns 500, never 400 "bad input".

### 5.2 Errors travel up

```
clients / data_access raises  ->  business_logic lets it pass  ->  router lets it pass
                                                               ->  global handler in main.py
                                                               ->  JSON + status code
                                                               ->  api.js (ApiError, planned)
                                                               ->  UI shows the message
```

Only the global handler decides the status code. (Streaming is the one exception, see section 8.2.)

### 5.3 Status codes (`STATUS_MAP` in `main.py`)

Pick the code by asking: who failed, and who can fix it?

| Exception | Status | Meaning |
|---|---|---|
| `SumudError` (fallback) | 400 | Unmapped domain error |
| `InvalidInputError` | 400 | Bad input |
| `DocumentError` | 422 | The request is valid but the file is unusable |
| `EmptyFileError`, `DocumentReadError` | 422 | Empty, corrupted or password-protected file |
| `DuplicateDocumentError`, `UserAlreadyExistsError` | 409 | Already exists |
| `UnsupportedFileTypeError` | 415 | File type not allowed |
| `VectorStoreError`, `DatabaseError` | 503 | Our own storage is unavailable |
| `ExternalServiceError`, `EmbeddingServiceError`, `LLMServiceError`, `LLMResponseError` | 502 | A provider failed or returned something unusable |
| `LLMUnavailableError` | 503 | Provider overloaded or rate limiting us, try again |
| `LLMTimeoutError` | 504 | Provider took too long |
| `ConfigurationError` | 500 | A required env var is missing: our setup, not the user's input |
| Pydantic validation failure (raised by FastAPI, not by us) | 422 | Request body has the wrong shape, for example an invalid email |
| anything else (not a `SumudError`) | 500 | A bug: logged with full traceback |

Important details:

- **The lookup is by exact class**: `STATUS_MAP.get(type(exc), 400)`. A subclass with no line of its own gets 400, not its parent's code. So every class in `exceptions.py` needs its own line.
- FastAPI's own 422 body is a list (`{"detail": [{"loc": ..., "msg": ...}]}`); ours is a string (`{"detail": "message"}`). The frontend must handle both.
- Never use 401/403 for infrastructure problems (they mean "not logged in" and "not allowed"), 404 for an unreadable file, or 501 for a bad AI answer.

### 5.4 The global handler (`main.py`)

- Looks up the status in `STATUS_MAP`.
- Logs the traceback (`exc_info=exc`) for 5xx errors or when the error wraps a cause. Planned: add `exc.details` to that log line (today it is not logged).
- Returns `{"detail": str(exc)}`, which is the safe `message`. `details` is never sent to the client.
- A second catch-all handler for plain `Exception` logs the traceback and returns `{"detail": "Internal server error"}` with 500.

### 5.5 Library errors we translate

- **Chroma**: `store_embeddings`, `search_embedding`, and the collection getters and `get_records` in `db.py` wrap every failure in `VectorStoreError(...) from e`.
- **Embedding API**: `get_embeddings` wraps failures in `EmbeddingServiceError`. Planned: check that the number of vectors equals the number of texts.
- **LLM API**: `_call_llm` in `clients/llm.py` (see section 8).
- **File parsers**: `read_document` wraps parser failures and password-protected PDFs in `DocumentReadError`.
- **Supabase auth**: see section 6.3.
- **Client builders**: a missing env var raises `ConfigurationError`; a failed connection becomes `ExternalServiceError` (see "How clients are built" in section 3).

### 5.6 Multi-step writes need rollback

When step 2 fails after step 1 succeeded, undo step 1. Sign-up is the first case: (1) create the auth user, (2) insert the `profiles` row.

- **The rollback lives in `business_logic`**, because the order of steps is a business rule.
- **`data_access` does one write per function and raises on failure.** It never rolls back other writes and never ends an `except` without raising.
- The rollback runs in its own `try/except`. If the rollback fails, log it at `critical` with the ids needed for manual cleanup, and then raise the **original** error, not the rollback error.
- See code details: `business_logic/auth_logic.py`, function `sign_up_user`. It already follows these rules.
- `data_access/db.py`, function `create_profile_user`, does not follow them yet (section 13). Target shape:

```python
# data_access/db.py (target: one write, raise on failure, no rollback here)
def create_profile_user(user_id: str) -> None:
    try:
        get_supabase().table("profiles").insert({"id": user_id}).execute()
    except Exception as e:
        raise exceptions.DatabaseError(
            "Could not create the user profile",
            details={"user_id": user_id, "reason": f"{type(e).__name__}: {e}"},
        ) from e
```

### 5.7 Validate where the data enters

Check the cheap things first: shape (Pydantic), duplicate, empty, extension, length. Do the expensive things (parsing, embedding, LLM, provider calls) after.

---

## 6. Authentication and users

### 6.1 What is built

- **Provider**: Supabase Auth stores accounts and hashes passwords. A Supabase Postgres table `profiles` holds one row per user, with `id` equal to the auth user's id. (The database decision in design doc 002 is still open; this is what the code uses today.)
- **Endpoint**: `POST /api/v1/signup` with body `{"email": "...", "password": "..."}`.
  - Validation (router, Pydantic): `email` must be a valid email (`EmailStr`, needs the `email-validator` package); `password` must be at least 15 characters, with an uppercase letter, a lowercase letter, a digit and a special character (any symbol). A failure returns FastAPI's 422.
  - Success: `201 {"user_id": "<uuid>"}`.
- **Flow**: `routers/auth.py` -> `auth_logic.sign_up_user` -> `db.create_auth_user` (email is stripped and lowercased) -> `db.create_profile_user` -> rollback with `db.delete_auth_user` if the profile insert fails (section 5.6).
- **Email confirmation**: accounts are created with the admin API and `email_confirm: False`. After the profile is created, `db.send_confirmation_email` asks Supabase to email a confirmation link. If sending fails, the error is logged and the account is kept.
  - Until the link is clicked, `POST /api/v1/signin` returns 403 "Please confirm your email first" (`EmailNotConfirmedError`).
  - `POST /api/v1/resend-confirmation` with body `{"email": "..."}` sends the email again and returns 202.
  - Dashboard settings: "Confirm email" must be on, and the Site URL is the page people land on after clicking the link.
  - Supabase's built-in sender only emails members of our Supabase organization, so real users need a custom SMTP provider (section 13).

### 6.2 What is not built yet

- Login, and the FastAPI dependency `get_current_user()` that validates the token and returns the `user_id` (design doc 001).
- Per-user data. Every endpoint except `/signup` still uses one shared Chroma `embeddings` collection and one `preferences` collection. **Do not let real users in before per-user isolation exists**, or one user will see another user's documents.
- The agreed contract (design doc 001):
  - The login token's subject is the `user_id` (UUID string).
  - Every endpoint that touches user data has `user_id: str = Depends(get_current_user)`.
  - Chroma access goes through `UserScopedStore(user_id)`, with one Chroma collection per user.

### 6.3 Supabase error translation

| Supabase `e.code` | Our exception | Status | Message to the user |
|---|---|---|---|
| `email_exists`, `user_already_exists` | `UserAlreadyExistsError` | 409 | An account with this email already exists |
| `weak_password` | `InvalidInputError` | 400 | The password does not meet the requirements |
| anything else | `ExternalServiceError` | 502 | Sign up failed |

Where it happens today: `db.create_auth_user` lets Supabase's `AuthError` pass unchanged, and any other failure should become `ExternalServiceError` (today it raises `VectorStoreError`, see section 13). `auth_logic.translate_auth_error` maps `e.code` using the table above, and the tests in `tests/test__sign_up.py` lock this split in. This is the only place where a provider error is translated above `data_access`, so `business_logic` imports the Supabase SDK. Planned: move the lookup into `data_access`, so changing the auth provider never touches `business_logic` (section 13).

### 6.4 Privacy rules for auth

- Never log passwords or emails. Log the `user_id` only.
- Never put the password or the email in `details`.
- We never store passwords ourselves. Supabase hashes them.

---

## 7. RAG conventions

- **Documents and queries use different embedding modes.** Stored chunks use `task_type="search_document"`. Search queries use `task_type="search_query"`. Do not mix them without a measured reason, and write the reason down. (The scorer follows this; chat still embeds the user's message as `search_document`.)
- **Known limitation: German.** Our embedding model, `nomic-embed-text-v1.5`, is not accurate for German; we see it in German cover letters. Planned: find a newer embedding model or another embedding API that is multilingual, especially for German. After switching, use `search_query` for every query and re-tune the thresholds.
- **Chunk ids**: `"<fingerprint>_<chunk number>"`. The fingerprint is a hash of the whole file and is the same for every chunk of that file.
- **Batch everything**: one embedding call for all chunks of a document, one `collection.add` for all of them. `ids`, `documents`, `embeddings`, `metadatas` must all have the same length (one metadata dict per chunk).
- **Shapes**: `get_embeddings([text])` returns `[[...vector...]]`. A single query vector is `...[0]`. Check the shape at every handoff.
- **Duplicates**: the fingerprint is checked once per document (`is_document_exists`), before any embedding work.
- **Distance, not similarity**: Chroma returns distances. Lower is closer. The default metric is squared L2, not cosine. `THRESHOLD` and `CHAT_THRESHOLD` in `config/settings.py` depend on the metric and the embedding mode, so re-tune them after changing either.
- **Chunks that are too short or blank** should be skipped **(planned)**. Very large documents may exceed Chroma's batch limit (`client.get_max_batch_size()`); split the `add` into batches if that happens.
- **Empty retrieval is a real case.** Prompts must handle "no relevant context" (for example, tell the user the information is not in their documents) and must not invent facts.

---

## 8. LLM conventions and streaming

### 8.1 Normal calls (`clients/llm.py`)

- **For now we use Gemini in its OpenAI-compatible mode**: `open_ai_client.initialize_client()` points the OpenAI SDK at Gemini's endpoint. The model name is the `MODEL` constant in `llm.py`.
- **Planned**: use a stronger model for cover letters and CVs that is also multilingual (especially German). Because every call goes through the OpenAI SDK, a provider with an OpenAI-compatible API can be swapped in `open_ai_client.py` and `MODEL` without touching `business_logic`.
- **All non-streaming LLM calls go through `_call_llm(feature, **kwargs)`.** It is the only place that talks to the provider and the only place that translates provider errors.
- `except` order: **child classes before parent classes.** `openai.APIError` is the parent of all SDK errors and must be last:
  `APITimeoutError` -> `RateLimitError` -> `InternalServerError` -> `AuthenticationError` -> `APIError`.
- The public functions (`llm_scorer`, `llm_chat`, `llm_cover_letter`) return a **non-empty string or raise**. Callers never check for `None` or error dicts.
- Truncated output (`finish_reason == "length"`), empty output and "no choices" raise `LLMResponseError`.
- JSON replies are parsed in `business_logic` with `json.loads`; a `JSONDecodeError` becomes `LLMResponseError`.
- **Timeouts and retries**: total wait is roughly `timeout x (1 + retries)`, because the SDK also retries timeouts and 5xx errors. Set timeouts per feature (scorer short, cover letter longer) and keep retries low for slow calls. Today every call uses `timeout=60`.
- **`reasoning_effort="high"` is slow and capacity-hungry.** Use it only where quality needs it.
- A 503 from the provider (`UNAVAILABLE`, "high demand") is temporary and not our bug. It maps to `LLMUnavailableError`.

### 8.2 Streaming chat (streaming branch)

**Contract between backend and frontend:**

- `POST /api/v1/chat/stream`, body `{"message": "..."}`, response type `text/event-stream` (Server-Sent Events).
- Each piece of text: `data: {"delta": "<text>"}` followed by a blank line.
- End of the answer: `data: [DONE]`.
- Error after the stream started: `data: {"error": "<safe message>"}`, then the stream ends.
- Headers: `Cache-Control: no-cache` and `X-Accel-Buffering: no` (stops proxies such as nginx from holding the text back).
- Frontend: `streamChatWithAi(message, onDelta, onDone, onError)` in `api.js`. The old `POST /api/v1/chat` stays for non-streaming use.

**Rules (the current branch code does not meet all of them yet, see section 13):**

1. **The status code is sent with the first byte.** After that, the global handler cannot change it. So do the work that can fail early (embedding, retrieval, opening the LLM stream) **before** returning the `StreamingResponse`, and let those errors reach the global handler normally. This needs a normal function that prepares everything and returns a generator, not a generator function: a generator function runs nothing until the first chunk is requested.
2. **This is the only router that catches exceptions.** Errors raised while streaming become an `error` event: a `SumudError` sends its safe `message`; anything else sends a generic message. Log the traceback in both cases. Never send `str(e)` of an unknown exception.
3. **Streaming needs its own client function.** `_call_llm` reads `response.choices[0].message`, which a stream does not have. Each stream chunk carries text in `chunk.choices[0].delta.content`, and the last chunk may have an empty `choices` list. SDK errors raised while reading the stream are translated with the same `except` order as section 8.1.
4. **No conversation history in a module-level list.** A global `messages` list is shared by every user and every request. History must be stored per user (and later per conversation) once auth exists.
5. **Do not block the event loop.** Reading a blocking SDK stream inside an `async def` generator freezes every other request while it waits. Use a plain `def` generator (Starlette runs it in a thread pool) or the async OpenAI client.

Target shape:

```python
# business_logic/chat_logic.py
def prepare_chat_stream(message: str) -> Iterator[str]:
    vector = get_embeddings([message], task_type="search_query")
    chunks = find_relevant_chunks(vector, DEFAULT_N_RESULTS, CHAT_THRESHOLD)
    prompt = chat_prompt(chunks, message)
    return llm_chat_stream(prompt, message)   # opens the stream now, returns a generator

# routers/chat.py
@router.post("/chat/stream")
def chat_stream(request: ChatRequest):
    deltas = prepare_chat_stream(request.message)   # errors here -> global handler -> real status
    return StreamingResponse(to_sse(deltas), media_type="text/event-stream", headers=SSE_HEADERS)
```

---

## 9. Logging and privacy

- Use `logging`, not `print`. Configure it once at startup (`logging.basicConfig(level=logging.INFO)`), or info-level lines will not appear. **(planned: not configured yet)**
- **Never log user content**: no document text, CV content, prompts, model replies, emails or passwords. Log metadata only (feature name, counts, lengths, token usage, ids).
- `details` may contain reasons, counts, names and ids. It must not contain secrets or user text.
- Running in Docker: set `PYTHONUNBUFFERED=1`, and read logs with `docker compose logs -f`.
- Files in `knowledge_base/` and `temporary/`, and Chroma database files (`*.sqlite3`), are private user data. Keep them out of git.
- Private business notes (business model, costs, recordings) stay out of git; `.gitignore` lists them.

---

## 10. How to add a feature (checklist)

1. **Design**: if the feature changes data ownership, storage or a contract between two people, write a short design doc in `docs/design/` first.
2. **Schema**: define request and response models.
3. **Router** (`routers/`): one function that calls one `business_logic` function and returns its result. No `try/except`, no logic.
4. **Business logic** (`business_logic/`): validate input (raise `InvalidInputError`), apply the rules, build the prompt, order the steps and roll back multi-step writes, return a dict.
5. **Data access and clients** (`data_access/`, `clients/`): only if a new storage or outside provider is needed. A new provider gets its own client file with an `@lru_cache` builder. Wrap its errors and raise our exceptions with `from e`.
6. **Configuration**: every new env var goes in a `.env.example` and in the table in section 4. Every new package goes in `requirements.txt`.
7. **Exceptions**: reuse an existing class if it describes the cause. If a new one is truly needed, add it to `exceptions.py` and to `STATUS_MAP`.
8. **Frontend**: call it through `api.js`; show a loading state for slow AI calls.
9. **Test**: a `tests/test_<feature>.py` with the happy path and at least one failure path (section 12).

---

## 11. Pull request checklist

- [ ] Layers respected: router calls only `business_logic`, `business_logic` calls only `data_access`, `data_access` calls `clients`. No upward imports, and nothing imports `main.py`.
- [ ] No `HTTPException` or `JSONResponse` below the router (success responses in routers are fine).
- [ ] No `except Exception` that re-labels an already-typed error. Broad `except` only at a boundary with an outside library, always with `from e`.
- [ ] No `except` block that ends without `raise` (no swallowed errors).
- [ ] Every raised exception exists in `exceptions.py` and has its own line in `STATUS_MAP`.
- [ ] No function returns an error value (`None`, `{"error": ...}`) where it should raise.
- [ ] No client is created at import time, and no module-level list or dict holds user data.
- [ ] No `print`, and nothing logs user content, emails or passwords.
- [ ] No mutable default arguments (`def f(x=[])`). Use `None`.
- [ ] Shapes are checked where lists of vectors or chunks move between functions.
- [ ] Type hints tell the truth (`list[list[float]]`, not `str`).
- [ ] Every new env var is in a `.env.example` and in section 4; every new package is in `requirements.txt`.
- [ ] No `.env`, uploaded, private or database files are committed.
- [ ] The branch starts from a clean clone (`pip install -r requirements.txt`, then run the app).
- [ ] `python -m pytest -q` passes, and the manual smoke tests in section 12 still pass.
- [ ] This document is updated if files, folders, endpoints or env vars changed.

---

## 12. Testing

### 12.1 Automated tests (pytest)

Run `python -m pytest -q` from the repository root.

See code details: `tests/test__sign_up.py`. Read it before you write a new test: each test checks one layer's promise for sign-up (translation, missing configuration, rollback).

Patterns to reuse:

- Replace the layer below with `monkeypatch.setattr(...)`, so each test checks one layer's promise.
- A small `raises(exc)` helper builds a fake function that always raises.
- `MagicMock()` stands in for the Supabase client.
- An autouse fixture clears the `lru_cache` of client builders before and after each test.
- `caplog` checks log lines.

What the tests do not cover yet:

- `db.create_profile_user` itself (the tests replace it completely). Add a test where the insert fails and the rollback succeeds: it must still raise `DatabaseError`.
- Status codes. Add `TestClient` tests per endpoint (for example, a duplicate email must return 409), so a missing `STATUS_MAP` line is caught automatically.
- `test_chat_streaming.py` (streaming branch) patches functions and modules that do not exist; it must be rewritten against the final streaming code.

### 12.2 Manual smoke tests

After any change to ingestion or errors:

1. Upload a new valid file: expect **201**.
2. Upload the same file again: expect **409**.
3. Upload an empty file: expect **422**.

After any change to auth:

4. Sign up with a new email: expect **201** and a `user_id`.
5. Sign up again with the same email: expect **409**.
6. Sign up with a 5-character password: expect **422**.

Error-handling code runs rarely, so it is the least-tested code; test it on purpose.

---

## 13. Known gaps and backlog

| Priority | Item |
|---|---|
| High | `db.create_profile_user` swallows the insert error when its own rollback succeeds: sign-up returns 201 for a user that was just deleted. Fix: make it raise only (section 5.6) and add the missing test (section 12.1). |
| High | `db.create_auth_user` raises `VectorStoreError` when Supabase fails for a reason other than `AuthError`. `VectorStoreError` means Chroma. Use `ExternalServiceError` (502), as in section 6.3. |
| High | `feature/backend-auth-clients`: `requirements.txt` is missing `supabase` and `email-validator`. A clean install fails when it imports `routers/auth.py`. |
| High | `feature/frontend-themes-chat-streaming` does not start from a clean clone: it uses `open_ai_client.py`, `chromadb_client.py` (under the old name `get_chroma`) and `supabase_client.py`, which are not on that branch; its `db.py` imports `main` and `business_logic` (upward imports); `_call_llm` cannot stream; history is a global list. Update the branch from `dev` after the auth branch is merged, then apply section 8.2. |
| High | Per-user isolation (design doc 001): login, `get_current_user()`, one Chroma collection per user. Blocks letting real users in. |
| High | Find a newer embedding model or another embedding API that is multilingual, especially for German, to replace `nomic-embed-text-v1.5` (section 7). Then use `search_query` for every query. |
| High | Re-tune the distance thresholds with real English and German queries after the embedding choice (log distances for related and unrelated texts). |
| High | Choose a stronger multilingual model for cover letters and CVs (section 8.1). |
| High | Make "nothing relevant found" an explicit, visible result in the scorer instead of an OK response with an empty value. |
| High | Confirmation emails only reach members of our Supabase organization. Before public launch, set up a custom SMTP provider and change the Site URL from localhost to the live address. |
| Medium | `open_ai_client.initialize_client` raises `ConfigurationError` inside its `try`, so it is re-wrapped as `ExternalServiceError` (502). Move the env var check above the `try`. |
| Medium | `is_document_exists` (`data_access/embeddings.py`): its own `.get()` call is not wrapped. Wrap it in `VectorStoreError`. |
| Medium | `llm.py` and `routers/chat.py` build the LLM client at import time, and the chat router imports a client (layer violation). Remove it from the router; call `initialize_client()` inside `_call_llm`. |
| Medium | Move the Supabase `e.code` lookup from `auth_logic` into `data_access` (section 6.3), and update `test_db_lets_auth_error_through` to match. |
| Medium | Move `nomic.login` from `open_ai_client.py` to `embedding_client.py` (one provider per file). |
| Medium | Logging: add `logging.basicConfig` at startup, log `exc.details` in the global handler, and remove the remaining `print` calls (`routers/documents.py`, `routers/cover_letter.py`, and the streaming code). |
| Medium | `routers/documents.py` and `routers/initialize_router.py` still use `try/except` with `HTTPException`; two document routes call `data_access` directly, and `routers/scorer.py` imports `data_access`. `upload_cv` fingerprints the temporary file before saving it. Refactor to the router rules. |
| Medium | Add a backend `.env.example`. |
| Medium | Automated tests for the failure paths, including `TestClient` status-code tests. |
| Medium | Frontend: build `ApiError` in `api.js`, show errors by status and message (handle both 422 body shapes), loading states for 60-90 second AI calls. |
| Medium | Per-feature LLM timeouts and reasoning effort. |
| Medium | The cover-letter request currently carries scorer output from the client. For multi-user, store results server-side and send an id. |
| Medium | Standard error body with a stable machine-readable `code` (for example `DUPLICATE_DOCUMENT`) so the frontend does not depend on message text. |
| Low | Chat history: one shared list today (streaming branch); needs per-user, per-conversation storage. |
| Low | Rename `tests/test__sign_up.py` to `tests/test_sign_up.py`. |
| Low | Remove `jspdf` from `requirements.txt`; it is a JavaScript library and is already in `frontend/package.json`. |
| Low | Decide what to do when two different files share a name in `knowledge_base/`. |