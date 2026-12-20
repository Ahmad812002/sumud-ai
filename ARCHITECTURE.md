# Sumud AI: Backend Architecture

> Audience: everyone who changes the backend (Ahmad, Omar, Rawand, and future contributors).
> Status: updated 17 Dec 2026 for `feature/backend-switch-vectorDB`, after `dev` was merged into it. Chroma is replaced by Supabase Postgres + pgvector, Nomic by Gemini Embedding 2, and every endpoint that touches user data now takes the user from the login token (sign-in by Rawand). Every endpoint was tested by hand on this branch (section 12.2).
> Markers: **(planned)** means the rule is agreed but the code does not follow it yet. Section 13 lists every open gap.
> If a file, folder, endpoint, env var or table changes, update this document in the same pull request.

## Contents

1. Layers and dependency direction
2. Branches and workflow
3. Folder map
4. Configuration and secrets
5. Error handling
6. Authentication and users
7. Database and RAG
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
        |  HTTP (Authorization: Bearer <access_token>)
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
 clients/            outside providers (LLM, embeddings, Supabase)
```

**Calls only go downward, one layer at a time.** Routers call `business_logic`, `business_logic` calls `data_access`, and `data_access` calls `clients`. Routers never call the database, the LLM or the embedding API directly. A lower layer never imports a higher one: `data_access` never imports `business_logic`, and nothing imports `main.py`.

| Layer | Folder | Its job | It must NOT |
|---|---|---|---|
| Frontend | `frontend/src/services/api.js` | Send requests with the user's token; turn error responses into one `ApiError` **(planned)** | Contain business rules |
| Router | `routers/` | Validate input shape and file basics, get the user with `Depends(get_current_user)`, call ONE `business_logic` function, return the result and choose the success status (200/201) | Contain logic, call the LLM/embeddings/Supabase, catch exceptions (one exception: section 8.2) |
| Business logic | `business_logic/` | Business rules: dedupe, chunking, thresholds, building prompts, order of steps, rollback of multi-step writes | Know about HTTP (`HTTPException`, `JSONResponse`, status codes) |
| Data access | `data_access/` | Read and write storage (one write per function), reshape results into plain lists/dicts | Make business decisions (for example choosing a threshold: it only passes the value it is given to `match_chunks()`), roll back other writes, swallow errors, return HTTP objects |
| Clients | `clients/` | Build and cache the connection to ONE outside provider each. Translate provider errors into our exceptions | Contain business rules |

Why this matters: each layer can be tested and changed alone. If `data_access` returned HTTP responses, it could never be reused from a script or a test.

---

## 2. Branches and workflow

| Branch | Purpose |
|---|---|
| `main` | Stable version |
| `preprod` | Last check before `main` |
| `test` | Testing before release |
| `dev` | Default branch. Features are merged here |
| `feature/<area>-<topic>` | One topic each, for example `feature/backend-sign-in`. Cut from `dev`, merged back into `dev` by pull request |

- Intended promotion flow: `feature/*` -> `dev` -> `test` -> `preprod` -> `main`. This is a draft until Omar and Rawand agree.
- Before opening a pull request: bring the latest `dev` into your branch, run `python -m pytest -q`, and go through the checklist in section 11.
- If two branches need the same new file (for example a new client), merge the branch that adds it first, then update the other branch from `dev`. Never depend on a file that is only on your machine: check with a clean clone that the branch starts.
- After resolving merge conflicts, check that the app still starts and that every router is still registered: `python -c "import main; print(sorted(main.app.openapi()['paths']))"`. A conflict in `main.py` once dropped `include_router(sign_in.router)` silently.

---

## 3. Folder map: what each folder is for and which files go in it

### Root files

- `main.py`: loads `.env` once (`load_dotenv()`), creates the app, sets CORS, registers the routers, and holds the global exception handlers and `STATUS_MAP`. It mounts no static folders.
- `exceptions.py`: ALL domain exceptions live here. It imports nothing from the app, so every layer can import it.
- `requirements.txt`: every Python package the backend imports. Frontend packages go in `frontend/package.json`.
- `.env.example`: every backend env var, with empty values (section 4).
- `dockerfile`, `docker-compose.yml`, `.dockerignore`: container setup.
- `.gitignore`: keeps secrets, user files, local data and private business notes out of git.

### `routers/`

HTTP layer. One router file per resource; each endpoint calls one `business_logic` function and returns its result. Every route is mounted under `/api/v1`.

- Current files: `auth.py` (sign-up), `sign_in.py` (sign-in, sign-out, refresh), `dependencies.py` (`get_current_token`, `get_current_user`), `chat.py`, `cover_letter.py`, `documents.py`, `preferences.py`, `scorer.py`.
- Add a new file here when you add a new resource (name it after the resource).
- No logic, no `try/except`, no `HTTPException` (`get_cv` still uses it, section 13).

| Method and path | Router | Calls | Token |
|---|---|---|---|
| `POST /signup` | `auth.py` | `auth_logic.sign_up_user` | no |
| `POST /resend-confirmation` | `auth.py` | `auth_logic.resend_confirmation_email` | no |
| `POST /signin` | `sign_in.py` | `sign_in_logic.sign_in_user` | no |
| `POST /refresh` | `sign_in.py` | `sign_in_logic.refresh_user_session` (body: `refresh_token`) | no |
| `POST /signout` | `sign_in.py` | `sign_in_logic.sign_out_user` (`?all_devices=true` signs out everywhere) | yes (`get_current_token`) |
| `POST /chat/stream` | `chat.py` | `chat_logic.process_chat_stream` | yes |
| `POST /scorer` | `scorer.py` | `preferences_logic.collecting_preferences`, `scorer_logic.run_scorer` | yes |
| `POST /cover_letter` | `cover_letter.py` | `cover_letter_logic.run_cover_letter` | yes (checked, user not used) |
| `POST /upsert_preferences`, `GET /get_preferences` | `preferences.py` | `preferences_logic` | yes |
| `POST /ingest_document`, `GET /get_documents` | `documents.py` | `documents_logic.prepare_file`, `documents_logic.ingest_document`, `documents_logic.get_documents` | yes |
| `GET /get_cv` | `documents.py` | reads `knowledge_base/cv` directly (to be redesigned, section 13) | yes (user not used yet) |

Removed: `POST /chat` (non-streaming; the frontend only uses the stream), `POST /upload_cv` and `GET /get_records_count` (with Chroma), and `initialize_router.py` (dead code). A CV is uploaded through `/ingest_document` like any other document (a `type` column to tell CVs apart is planned, section 13).

**Where `user_id` comes from:** only from the token. An endpoint that touches user data has `user_id: str = Depends(get_current_user)`. Never accept `user_id` in a body or query string: the caller could send anyone's id.

```python
# routers/dependencies.py
get_current_token(credentials = Depends(HTTPBearer(auto_error=False)))  # no header -> InvalidTokenError (401)
get_current_user(token = Depends(get_current_token))                    # asks Supabase who owns the token -> user_id (str)

# a protected endpoint
@router.get("/get_documents")
def get_documents(user_id: str = Depends(get_current_user)): ...

# protected, but the user is not needed
@router.post("/cover_letter", dependencies=[Depends(get_current_user)])
```

**File uploads are multipart, not JSON.** `ingest_document(file: UploadFile = File(...), user_id = Depends(get_current_user))`. Do not put an `UploadFile` inside a JSON `BaseModel`.

### `business_logic/`

The rules of the product, and the order in which steps happen.

- Current files: `auth_logic.py`, `sign_in_logic.py`, `chat_logic.py`, `cover_letter_logic.py`, `documents_logic.py`, `embeddings_logic.py`, `preferences_logic.py`, `scorer_logic.py`.
- `auth_logic.py`: `sign_up_user` (with rollback, section 5.6), `translate_auth_error`, `get_current_user_id(token)`.
- `sign_in_logic.py`: `sign_in_user` (wrong password or unknown email -> one `AuthenticationError`, 401), `sign_out_user`, `refresh_user_session`.
- `documents_logic.py`: `prepare_file` (validates the extension and copies the upload to an OS temp file), the ingest flow (fingerprint, `documents` row with status, chunks, final status), and document reads/deletes.
- `embeddings_logic.py`: `chunk_text`, `process_before_store_embedding(file_path, user_id, document_id, file_name)` (read, chunk, embed, store) and `find_relevant_chunks(user_id, query_vector, n_results, threshold)`.
- `scorer_logic.py`: `run_scorer` rejects a job description under 50 characters (`InvalidInputError`, 400) and raises `NoRelevantContextError` (422) when no chunk passes `THRESHOLD`.
- Add a new `<feature>_logic.py` here for each new feature.
- Raises our exceptions. Never touches HTTP.

### `data_access/`

Reads and writes data. Reshapes raw results into plain lists and dicts, with no decisions.

- Current files:
  - `db.py`: Supabase Auth and `profiles`.
    - Sign-up: `create_auth_user`, `create_profile_user`, `delete_auth_user`.
    - Sign-in: `auth_user`, `get_user_id_from_token`, `sign_out_session`, `refresh_session`. `auth_email_exists` (calls the SQL function of the same name) is no longer used by sign-in (section 13).
    - Preferences: `get_profile_preferences`, `update_profile_preferences` (also sets `updated_at` to the current UTC time as an ISO string).
  - `supabase_db.py`: the `documents` table (`store_document`, `get_documents`, `get_document_by_id`, `update_document_status`, `delete_document`). Every query filters by `user_id`.
  - `embeddings.py`: the `chunks` table. `insert_embeddings(user_id, document_id, chunks, embeddings)` stores all rows in one insert (all or nothing); `search_embedding(query_embedding, n_results, user_id, threshold)` calls the SQL function `match_chunks()` (section 7.3) and reshapes each row to `{"distance", "document", "metadata": {"source", "document_id", "chunk_index"}}`, the shape the frontend and the prompts expect.
  - `document_reader.py`: file to text (`.pdf`, `.docx`, `.txt`, `.md`).
- Add a file here when a new kind of storage or file reading is needed.
- Wraps storage failures in our exceptions (`VectorStoreError`, `DatabaseError`, `DocumentReadError`, ...) with `raise ... from e`.
- **Anything sent to Supabase must be JSON-safe.** Send `str(user_id)`, not a `uuid.UUID`, and `datetime.now(timezone.utc).isoformat()`, not a `datetime`. Otherwise the call fails before it reaches the database.

### `clients/`

One file per outside provider. This is where connections are built and provider errors are translated.

| File | Main function | Provider | Env vars |
|---|---|---|---|
| `open_ai_client.py` | `initialize_client()` | Gemini LLM through its OpenAI-compatible API | `GEMINI_API_KEY` |
| `llm.py` | `_call_llm()`, `_read_stream()`, `llm_scorer`, `llm_cover_letter`, `llm_chat_stream` | The LLM calls. `MODEL` is set here | none (uses `initialize_client()`) |
| `embedding_client.py` | `get_genai_client()`, `embed_texts(texts, task, title)` | Gemini Embedding 2 (`EMBEDDING_MODEL` in `config/settings.py`) through the `google-genai` SDK | `GEMINI_API_KEY` (read by `genai.Client()`) |
| `supabase_client.py` | `get_supabase()`, `get_supabase_auth_client()` | Supabase (Auth, Postgres and pgvector) | `SUPABASE_URL`, `SUPABASE_KEY` |

**`embed_texts(texts, task="document", title=None) -> list[list[float]]`** (details in section 7.4):

- Returns one vector per input text, in the same order. Even one text gives a list: `embed_texts([q], "query")[0]` is the vector itself.
- `task` is `"document"` (stored chunks, `title` = file name) or `"query"` (chat message, job description). Gemini Embedding 2 has no `task_type` setting; `_format()` writes the task into the text.
- Sends one `types.Content` per text (several parts in one `Content` would give one combined vector), in batches of `EMBEDDING_BATCH_SIZE`, with `output_dimensionality=EMBEDDING_DIMENSIONS`.
- Raises `EmbeddingServiceError` if the API fails or if the number of vectors differs from the number of texts.

**How clients are built:**

- Each builder is a function with `@lru_cache(maxsize=1)`. The first call connects; later calls return the same object.
- Check the required env vars first and raise `ConfigurationError` if one is missing. Then connect, and wrap a connection failure once with `raise ExternalServiceError(...) from e`. Raise the `ConfigurationError` outside the `try`, so it is not wrapped a second time.
- Call the builder inside the function that needs it, never at module level. `_client = initialize_client()` at the top of a file runs at import time: a missing key would crash the whole app at start, the global handler could not turn it into a 500, and tests could not replace it.
- **Exception: `get_supabase_auth_client()` is not cached on purpose.** Sign-in and refresh store a user session inside the client. A fresh client per call (`persist_session=False`, `auto_refresh_token=False`) keeps one user's session out of the shared, service-role `get_supabase()` client.
- In tests, clear the cache between tests with `get_supabase.cache_clear()` (see the autouse fixture in `tests/test_sign_up.py`).

### `config/`

Configuration that is not code logic.

- Current files: `prompts.py` (prompt-building functions), `settings.py` (shared constants: `THRESHOLD`, `CHAT_THRESHOLD`, `DEFAULT_N_RESULTS`, `CHUNK_SIZE`, `OVERLAP_SIZE`, `ALLOWED_EXTENSIONS`, `EMBEDDING_MODEL`, `EMBEDDING_DIMENSIONS`, `EMBEDDING_BATCH_SIZE`).
- `EMBEDDING_DIMENSIONS` (1536) must equal `vector(1536)` in the `chunks` table and in `match_chunks()`. Changing it means a database migration and re-embedding every document.
- New thresholds, sizes and limits go in `settings.py`. Do not hard-code numbers inside functions.

### `models/`

- `document_status.py`: `DocumentStatus` (`processing`, `ready`, `failed`). Must match the `documents_status_check` constraint in the database.

### `utils/`

Small pure helpers with no outside calls.

- Current files: `fingerprint.py` (SHA-256 of the whole file).
- Add a helper here only if it has no side effects and is used by more than one place.

### `supabase/migrations/`

The database schema as SQL files, run in filename order on an empty Supabase project to recreate every table and function (section 7.1). See section 7.6 for the rules.

### `tests/`

Automated tests, run with `pytest` from the repository root.

- Current files: `__init__.py`, `test_sign_up.py` (sign-up layers and rollback), `test_chat_streaming.py` (the `/chat/stream` HTTP and SSE contract), `test_llm.py` (`clients/llm.py`: SDK error translation, empty or missing results, stream reading and closing).
- Name new files `test_<feature>.py`. See section 12.

### `knowledge_base/` and uploads

- **Uploads** are copied to an OS temp file (`tempfile.NamedTemporaryFile` in `documents_logic.prepare_file`) and deleted in the router's `finally`, whether ingest succeeds or fails. Nothing is kept on disk; the text lives in `chunks`.
- `knowledge_base/` is only read by `GET /get_cv` (`knowledge_base/cv/`). It is local, shared by all users and git-ignored. It will be replaced by per-user storage (section 13).
- The old `temporary/` folder is no longer used.

### `frontend/`

The React app (Vite).

- All calls to the backend go through `src/services/api.js`. It uses axios, except `streamChatWithAi`, which uses `fetch` so it can read the response piece by piece as it arrives.
- **It does not send the login token yet**, so every protected endpoint returns 401 from the app today (section 13).
- Settings go in `frontend/.env`, which is not committed. Copy `frontend/.env.example` and fill it in.
- Themes: `components/layout/Layout.jsx` stores the choice in the localStorage key `sumud-theme` (default `dark`) and sets `data-theme` on `<html>`. Colors are CSS variables in `src/index.css`, overridden under `:root[data-theme="light"]`.

### `docs/`

- The architecture itself is `ARCHITECTURE.md` in the repository root (this file). It records what we decided.
- `design/001-user-id-contract.md`: how auth and the vector store share `user_id`.
- `design/002-database-and-hosting.md`: database and hosting choice (draft).
- `design/003-ui-redesign-plan.md`: frontend redesign plan.
- New decisions start as a design doc in `docs/design/`, numbered in order. When a decision is made, its result goes here.

---

## 4. Configuration and secrets

| Variable | Read by | What it is |
|---|---|---|
| `GEMINI_API_KEY` | `clients/open_ai_client.py`, `clients/embedding_client.py` | One Gemini key for the LLM (OpenAI-compatible endpoint) and for embeddings (`google-genai`) |
| `SUPABASE_URL` | `clients/supabase_client.py` | Supabase project URL. Decides **which** project (and so which database) the backend uses |
| `SUPABASE_KEY` | `clients/supabase_client.py` | Must be the **service-role** key, because sign-up uses `auth.admin`. Backend only |
| `VITE_API_URL` | `frontend/src/services/api.js` | Backend base URL including `/api/v1` |
| `VITE_BASE_URL` | `main.py` (CORS origins) | Frontend URL allowed to call the backend |

Rules:

- Real `.env` files are never committed. `.gitignore` blocks `.env` and `.env.*` and allows only `.env.example`.
- Every variable has a line, with an empty value, in a `.env.example`: the backend's in the repository root, the frontend's in `frontend/`.
- `.env` is loaded once, in `main.py`. Do not call `load_dotenv()` in other modules.
- Anything starting with `VITE_` is built into the browser JavaScript, so anyone can read it. Never put a secret in a `VITE_` variable.
- The Supabase service-role key bypasses Row Level Security and can create and delete any user. It never leaves the backend.
- If a key is ever pushed to GitHub, rotate it at the provider immediately. Removing the file from git is not enough, because the history keeps it.

---

## 5. Error handling

### 5.1 Principles

1. **Raise our own exceptions, never HTTP ones, below the router.** No `HTTPException`, no `JSONResponse` in `business_logic`, `data_access` or `clients`.
2. **Translate at the boundary.** Where code touches an outside system (the embedding API, the LLM API, Supabase, a file parser), wrap its failures once in one of our exceptions, always with `raise ... from e`.
3. **Do not wrap twice.** A function that only calls already-wrapped code has no `try/except`. Extra `except Exception` blocks hide the real cause.
4. **Never return an error as a normal value, and never swallow one.** No `{"error": ...}` dicts, no `None` for "nothing found" when the caller cannot continue, no "Couldn't generate a response" sentence inside a 200, and no `except` block that ends without `raise`. A function returns its result or raises.
5. **Users get a safe `message`; developers get `details` in the log.** Provider text, counts and reasons go in `details` and are never sent to the client.
6. **Real bugs stay plain exceptions.** A `KeyError` or `TypeError` from our own code is not wrapped. It reaches the catch-all handler, is logged with the full traceback, and the user gets a generic 500.
7. **Missing configuration is our bug, not the user's.** A missing env var raises `ConfigurationError`, which returns 500, never 400 "bad input".
8. **Raise your own checks after the `try`, not inside it.** Inside a `try` with `except Exception`, your own `raise` is caught and re-wrapped, and its message is lost. Example: `refresh_session` checks `res.session is None` after its `try`.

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
| `InvalidInputError` | 400 | Bad input, for example a job description under 50 characters |
| `AuthenticationError` | 401 | Account exists, wrong password |
| `InvalidTokenError` | 401 | No token, or the token or refresh token is invalid or expired |
| `DocumentNotFoundError` | 404 | The document does not exist for this user |
| `DuplicateDocumentError`, `UserAlreadyExistsError` | 409 | Already exists |
| `UnsupportedFileTypeError` | 415 | File type not allowed |
| `DocumentError` | 422 | The request is valid but the file is unusable |
| `EmptyFileError`, `DocumentReadError` | 422 | Empty, corrupted or password-protected file |
| `NoRelevantContextError` | 422 | The request is valid, but none of the user's chunks is close enough to it |
| `ConfigurationError` | 500 | A required env var is missing: our setup, not the user's input |
| `ExternalServiceError`, `EmbeddingServiceError`, `LLMServiceError`, `LLMResponseError` | 502 | A provider failed or returned something unusable |
| `VectorStoreError`, `DatabaseError` | 503 | Our own storage is unavailable |
| `LLMUnavailableError` | 503 | Provider overloaded or rate limiting us, try again |
| `LLMTimeoutError` | 504 | Provider took too long |
| Pydantic validation failure (raised by FastAPI, not by us) | 422 | Request body has the wrong shape, for example an invalid email or broken JSON |
| anything else (not a `SumudError`) | 500 | A bug: logged with full traceback |

Important details:

- **The lookup is by exact class**: `STATUS_MAP.get(type(exc), 400)`. A subclass with no line of its own gets 400, not its parent's code. So every class in `exceptions.py` needs its own line.
- FastAPI's own 422 body is a list (`{"detail": [{"loc": ..., "msg": ...}]}`); ours is a string (`{"detail": "message"}`). The frontend must handle both.
- Use 401 only for "not logged in / bad credentials" and 403 only for "not allowed". Never use them for infrastructure problems, 404 for an unreadable file, or 501 for a bad AI answer.

### 5.4 The global handler (`main.py`)

- Looks up the status in `STATUS_MAP`.
- Logs the traceback (`exc_info=exc`) for 5xx errors or when the error wraps a cause. Planned: add `exc.details` to that log line (today it is not logged).
- Returns `{"detail": str(exc)}`, which is the safe `message`. `details` is never sent to the client.
- A second catch-all handler for plain `Exception` logs the traceback and returns `{"detail": "Internal server error"}` with 500.

### 5.5 Library errors we translate

- **Vector store (Supabase `chunks`)**: `insert_embeddings` and `search_embedding` wrap every failure in `VectorStoreError(...) from e`.
- **Supabase tables**: `supabase_db.py` (documents) and the preferences functions in `db.py` raise `DatabaseError`; a unique violation (`e.code == "23505"`) on `documents` becomes `DuplicateDocumentError`.
- **Embedding API**: `embed_texts` wraps failures in `EmbeddingServiceError` and also raises it when the number of vectors differs from the number of texts.
- **LLM API**: `_call_llm` and `_read_stream` in `clients/llm.py` (see section 8).
- **File parsers**: `read_document` wraps parser failures and password-protected PDFs in `DocumentReadError`.
- **Supabase auth**: sign-up, see section 6.3. Sign-in, token check, sign-out and refresh, see section 6.1.
- **Client builders**: a missing env var raises `ConfigurationError`; a failed connection becomes `ExternalServiceError` (see "How clients are built" in section 3).

### 5.6 Multi-step writes need rollback

When step 2 fails after step 1 succeeded, undo step 1. Sign-up is the first case: (1) create the auth user, (2) insert the `profiles` row.

- **The rollback lives in `business_logic`**, because the order of steps is a business rule.
- **`data_access` does one write per function and raises on failure.** It never rolls back other writes and never ends an `except` without raising.
- The rollback runs in its own `try/except`. If the rollback fails, log it at `critical` with the ids needed for manual cleanup, and then raise the **original** error, not the rollback error.
- See code details: `business_logic/auth_logic.py`, function `sign_up_user`, and `data_access/db.py`, function `create_profile_user`. Both follow these rules.
- Ingest is the second case: the `documents` row is created as `processing` and set to `failed` if any later step fails (section 7.2).

### 5.7 Validate where the data enters

Check the cheap things first: shape (Pydantic), token, duplicate, empty, extension, length. Do the expensive things (parsing, embedding, LLM, provider calls) after.

---

## 6. Authentication and users

### 6.1 What is built

- **Provider**: Supabase Auth stores accounts, hashes passwords and issues tokens. The `profiles` table holds one row per user, with `id` equal to the auth user's id.
- **Tokens**: sign-in returns an `access_token` (a JWT, about 1 hour, `expires_in`) and a `refresh_token` (short string, **single use**: each refresh returns a new one, and the old one stops working). The client sends `Authorization: Bearer <access_token>` on every protected request.

| Endpoint | Body | Success | Failures |
|---|---|---|---|
| `POST /signup` | `{"email", "password"}` (`EmailStr`; password at least 15 characters, with an uppercase letter, a lowercase letter, a digit and a special character) | 201 `{"user_id"}` | 409 email exists, 400 weak password, 422 invalid shape |
| `POST /resend-confirmation` | `{"email"}` | 202 | 502 email could not be sent (wait a minute and retry) |
| `POST /signin` | `{"email", "password"}` | 200 `{access_token, refresh_token, expires_in, token_type, user_id}` | 401 wrong email or password (one message for both), 403 email not confirmed yet |
| `POST /refresh` | `{"refresh_token"}` | 200, same shape as sign-in | 401 invalid, expired or already used refresh token |
| `POST /signout` | none; `Authorization` header | 204 | 401 |

- **Sign-up flow**: `routers/auth.py` -> `auth_logic.sign_up_user` -> `db.create_auth_user` (email stripped and lowercased) -> `db.create_profile_user` -> rollback with `db.delete_auth_user` if the profile insert fails (section 5.6).
- **Email confirmation**: accounts are created with the admin API and `email_confirm: False`. After the profile is created, `db.send_confirmation_email` asks Supabase to email a confirmation link. If sending fails, the error is logged and the account is kept.
  - Until the link is clicked, `POST /signin` returns 403 "Please confirm your email first" (`EmailNotConfirmedError`).
  - `POST /resend-confirmation` with body `{"email"}` sends the email again and returns 202.
  - Dashboard settings: "Confirm email" must be on, and the Site URL is the page people land on after clicking the link.
  - Supabase's built-in sender only emails members of our Supabase organization, so real users need a custom SMTP provider (section 13).
- **Sign-in flow**: `sign_in_logic.sign_in_user` -> `db.auth_user` (uses `get_supabase_auth_client()`, section 3). Supabase gives the same error for "no account" and "wrong password", and so do we: one `AuthenticationError` (401) with one message. Telling the two apart would let anyone check which emails have accounts. (Sign-up's 409 still tells; see section 13.)
- **Token check** (`get_current_user`): `auth_logic.get_current_user_id` -> `db.get_user_id_from_token` -> `supabase.auth.get_user(token)`. This is one network call to Supabase per protected request. Expired or invalid -> `InvalidTokenError` (401).
- **Sign-out**: `db.sign_out_session(token, "local" | "global")` revokes the session. The refresh token stops working at once; an access token already issued can stay valid until it expires.
- **Testing in Swagger** (`/docs`): call `/signin`, click **Authorize** (top right), paste only the `access_token` (Swagger adds `Bearer`). For `/refresh`, put the `refresh_token` in the body; it does not use Authorize.

### 6.2 Isolation between users

- Every endpoint that touches user data has `user_id: str = Depends(get_current_user)`. `user_id` never comes from the request body or query string.
- The backend uses the service-role key, which bypasses Row Level Security. So **the `user_id` filter in our code (`.eq("user_id", user_id)`) and in `match_chunks()` (`where c.user_id = match_user_id`) is the only thing that separates users.** Never remove it.
- Isolation was tested by hand: a second user sees no documents of the first (`GET /get_documents` returns `[]`).

### 6.3 Supabase sign-up error translation

| Supabase `e.code` | Our exception | Status | Message to the user |
|---|---|---|---|
| `email_exists`, `user_already_exists` | `UserAlreadyExistsError` | 409 | An account with this email already exists |
| `weak_password` | `InvalidInputError` | 400 | The password does not meet the requirements |
| anything else | `ExternalServiceError` | 502 | Sign up failed |

Target shape of the lookup (a small table from Supabase's `e.code` to our exception, with the provider text kept in `details`, never in the message):

```python
SIGNUP_ERRORS = {
    "email_exists":        (UserAlreadyExistsError, "An account with this email already exists"),
    "user_already_exists": (UserAlreadyExistsError, "An account with this email already exists"),
    "weak_password":       (InvalidInputError,      "The password does not meet the requirements"),
}
error_class, message = SIGNUP_ERRORS.get(e.code, (ExternalServiceError, "Sign up failed"))
raise error_class(message, details={"supabase_code": e.code, "reason": e.message}) from e
```

Where it happens today: `db.create_auth_user` lets Supabase's `AuthError` pass unchanged, and any other failure should become `ExternalServiceError` (today it raises `VectorStoreError`, see section 13). `auth_logic.translate_auth_error` maps `e.code` using the table above, and the tests in `tests/test_sign_up.py` lock this split in. This is the only place where a provider error is translated above `data_access`, so `business_logic` imports the Supabase SDK. Planned: move the lookup into `data_access`, so changing the auth provider never touches `business_logic` (section 13).

### 6.4 Privacy rules for auth

- Never log passwords, emails or tokens (access or refresh). Log the `user_id` only.
- Never put the password, the email or a token in `details`.
- We never store passwords ourselves. Supabase hashes them.
- A `user_id` is an identifier, not a secret. Seeing it in a URL or a log is not the risk; trusting a `user_id` sent by the caller is.

---

## 7. Database and RAG

### 7.1 Tables and how they relate

pgvector is a Postgres **extension**, not a separate database. It adds the `vector(n)` column type, distance operators (`<=>` cosine, `<->` L2, `<#>` negative inner product) and the HNSW/IVFFlat indexes. Users, profiles, documents and chunks all live in the same Postgres database, so foreign keys and `on delete cascade` work across them.

```
                    auth.users  (managed by Supabase Auth)
                         |
        +----------------+--------------------+
        | 1 : 1          | 1 : many           | 1 : many
        v                v                    v
    profiles         documents  1 : many    chunks
    id = user id     user_id   ----------> document_id
    preferences      fingerprint            user_id (copy, for a fast filter)
    created_at       file_name              chunk_index
    updated_at       status                 content
                     created_at             embedding vector(1536)

  auth_email_exists(email)   reads auth.users                (no longer used, section 13)
  match_chunks(vector, ...)  reads chunks JOIN documents     (scorer, chat)
```

| Table | Key columns | Notes |
|---|---|---|
| `profiles` | `id` (= auth user id), `preferences`, `created_at`, `updated_at` | One row per user, created at sign-up. `updated_at` is set by `update_profile_preferences` (no trigger) |
| `documents` | `id`, `user_id`, `fingerprint`, `file_name`, `status`, `created_at` | `status`: `processing` -> `ready` or `failed`. Unique `(user_id, fingerprint)` only among rows that are not `failed`, so a failed upload can be retried |
| `chunks` | `id`, `user_id`, `document_id`, `chunk_index`, `content`, `embedding vector(1536)` | `UNIQUE(document_id, chunk_index)`. HNSW index with `vector_cosine_ops`, plus an index on `user_id` |

- **`chunks.user_id` is a copy** of the document owner. It lets `match_chunks()` filter by user without a join and use the `user_id` index.
- **Cascades**: every foreign key has `on delete cascade`. Deleting a user removes their profile, documents and chunks. Deleting a document removes its chunks.
- **Row Level Security** is on for all three tables. `profiles` and `chunks` have no policies (only the service role can read or write them). `documents` has one read-only policy, so a logged-in user can only **select** their own rows (`(select auth.uid()) = user_id`). All writes go through FastAPI. The backend's service-role key bypasses RLS, so the `user_id` filters in the code are what keep users apart; the policies only matter if someone calls Supabase directly with a user token.

| RLS state | `anon` / `authenticated` (public anon key) | `service_role` (our backend) |
|---|---|---|
| RLS off | everything (never do this) | everything |
| RLS on, no policy | nothing | everything |
| RLS on, with a policy | only the rows the policy allows | everything |

### 7.2 Ingest flow (`documents_logic.ingest_document`)

```
prepare_file (extension check, copy to temp file)
  -> fingerprint -> documents row (status processing)    unique violation -> DuplicateDocumentError (409)
  -> read -> chunk_text -> embed_texts(chunks, "document", file_name)
  -> insert_embeddings(user_id, document_id, chunks, vectors)   one insert, all or nothing
  -> status ready        (any failure -> status failed, error re-raised)
  -> temp file deleted (router, finally)
```

**Deleting** a document deletes its `documents` row; its chunks go with it (`on delete cascade`). No separate chunk delete is needed.

### 7.3 Search: `match_chunks()`

`match_chunks()` returns the chunks of **one user's** `ready` documents that are closest to a query embedding, closest first. It is the pgvector version of Chroma's `collection.query()`.

```python
get_supabase().rpc("match_chunks", {
    "query_embedding": vector,          # ONE 1536-number vector, not a list of vectors
    "match_user_id":   str(user_id),    # a string: JSON has no UUID type; Postgres casts it to uuid
    "max_distance":    threshold,       # required, from config/settings.py
    "match_count":     n_results,       # optional, default 8
}).execute().data
# -> [{"document_id", "file_name", "chunk_index", "content", "distance"}, ...]
```

- **Why a SQL function:** the Supabase client talks to PostgREST, which builds SQL from fixed pieces (select, filter, order by a column, limit). It cannot `order by embedding <=> <query vector>`. PostgREST can call any Postgres function through `/rpc/<name>`, so the search query lives in the database. One request, only the top rows come back, and the HNSW index is used.
- **Distance is cosine distance** (`<=>`): 0 = identical, 2 = opposite, lower is closer.
- **`max_distance` has no default on purpose**: a call without a threshold is rejected. Thresholds live in `config/settings.py`, not in SQL.
- **Scoped to one user** (`where c.user_id = match_user_id`) and to `ready` documents only, so half-processed or failed files are never searched.
- **Changing its parameters** creates a second function next to the old one (Postgres identifies a function by its name and parameter types). Drop the old one first, in a new migration.
- With HNSW, Postgres picks about 40 candidates (`hnsw.ef_search`) before the `where` filters, so a search can return fewer than `match_count` rows. Not a problem at our size.
- It runs as security invoker (the default). Do not change it to `security definer`.
- **Only the backend may call it**: `revoke execute ... from public, anon, authenticated` and `grant execute ... to service_role`. Both lines are needed: `service_role` only had access through `public`, so the revoke alone would also lock out the backend.

### 7.4 Embeddings: Gemini Embedding 2

- **Documents and queries are embedded differently.** Gemini Embedding 2 reads the task from the text (`_format()` in `clients/embedding_client.py`):
  - document: `title: <file name or none> | text: <chunk>`
  - query: `task: search result | query: <text>`

  Chat messages and job descriptions are always `"query"`; stored chunks are always `"document"`. A typo in these prefixes changes the vectors, so treat them as fixed strings.
- **Shapes**: `embed_texts([text], "query")` returns `[[...vector...]]`. A single query vector is `...[0]`. `match_chunks()` takes one vector. Check the shape at every handoff.
- **One query vector per search.** Chat embeds the message; the scorer embeds the whole job description. Multi-query retrieval (one vector per job-description chunk, results merged) is a possible later improvement; measure it before switching.
- **Dimensions**: 1536 (`EMBEDDING_DIMENSIONS`). It is a recommended size, it fits pgvector's HNSW limit of 2000 dimensions for `vector`, and at this size Gemini returns normalized vectors (length 1).
- **Batch everything**: `embed_texts` sends `EMBEDDING_BATCH_SIZE` texts per request; chunks and vectors must have the same length (checked in `embed_texts`).
- **Multilingual**: Gemini Embedding 2 replaces `nomic-embed-text-v1.5`, which was not accurate for German. Test German documents and job descriptions when re-tuning thresholds.

### 7.5 Distances and thresholds

- **Distance, not similarity.** Lower is closer.
- Chroma used **squared L2** (its default; we never set `hnsw:space`). We now use **cosine distance**. For normalized vectors, squared L2 = 2 x cosine distance, so the old values were converted: `THRESHOLD` 0.65 -> 0.33 (scorer), `CHAT_THRESHOLD` 0.85 -> 0.43 (chat).
- These are **starting points**: a different model spreads distances differently. In testing, good matches came in between 0.27 and 0.33, and a CV chunk passed at 0.327, just under 0.33. Re-tune with real English and German queries: log the distances of related and unrelated texts and put the cutoff between them (section 13).

### 7.6 Migrations (`supabase/migrations/`)

The SQL that creates the database lives in the repository, one file per change, named `YYYYMMDDHHMMSS_<name>.sql` and run in filename order:

| File | Creates or changes |
|---|---|
| `20261201000000_profiles.sql` | `profiles` table, RLS on (no policies) |
| `20261201000100_auth_email_exists.sql` | `auth_email_exists()` (`security definer`), executable by `service_role` only |
| `20261205000000_documents_table_RLS.sql` | `documents` table, RLS and owner policy (policy replaced by `backend_only_rls`) |
| `20261205000100_refine_documents_status_and_uniqueness.sql` | three statuses, default `processing`, unique fingerprint only among rows that are not `failed` |
| `20261216000000_chunks_pgvector.sql` | `vector` extension, `chunks` table, HNSW and `user_id` indexes, RLS and owner policy (policy removed by `backend_only_rls`) |
| `20261216000100_match_chunks.sql` | `match_chunks()`, executable by `service_role` only |
| `20261219000000_backend_only_rls.sql` | drops the `FOR ALL` policies on `documents` and `chunks`; adds a read-only `select` policy on `documents` |

Rules:

- **What the files give you**: running them on a new, empty Supabase project gives the same structure (tables, functions, permissions) with **no data**. Which project the backend uses is decided only by `SUPABASE_URL` and `SUPABASE_KEY`. A teammate added to our Supabase project sees our database directly and needs no migrations.
- **Never edit a file that was already run.** A change to the schema is a new file with a later timestamp. The files are a history that only grows.
- **No `DROP TABLE`, no `DELETE`, no data rows.** A migration creates or changes structure. Running it again must never delete data.
- **Order matters**: a table must exist before anything that references it (`documents` before `chunks`, both before `match_chunks()`).
- **Comments are `--` or `/* */`.** `"""` is Python and breaks the file.
- **End every `create function ... $$` (or `$function$`) with `;`**, or the next statement is read as part of it.
- **Write extension types with their schema** (`extensions.vector(1536)`): a function's `search_path` applies to its body, not to its parameters.
- **A new function gets `revoke execute ... from public, anon, authenticated` and a `grant` to `service_role`**, unless the frontend must call it. A `security definer` function ignores RLS, so this is the only thing that protects it.
- Schema files are not secrets and may be committed. Keys, connection strings and data may not.

### 7.7 Other rules

- **Duplicates**: the unique `(user_id, fingerprint)` index on `documents` is the duplicate check, before any embedding work. The fingerprint is a SHA-256 hash of the whole file.
- **Chunks that are too short or blank** should be skipped **(planned)**.
- **Empty retrieval is a real case.** The scorer raises `NoRelevantContextError` (422) when no chunk passes the threshold. The chat prompt must handle "no relevant context" (tell the user the information is not in their documents) and must not invent facts.

---

## 8. LLM conventions and streaming

### 8.1 Normal calls (`clients/llm.py`)

- **For now we use Gemini in its OpenAI-compatible mode**: `open_ai_client.initialize_client()` points the OpenAI SDK at Gemini's endpoint. The model name is the `MODEL` constant in `llm.py`.
- **Planned**: use a stronger model for cover letters and CVs that is also multilingual (especially German). Because every call goes through the OpenAI SDK, a provider with an OpenAI-compatible API can be swapped in `open_ai_client.py` and `MODEL` without touching `business_logic`.
- **Every LLM call goes through `_call_llm(feature, **kwargs)`.** It is the only place that talks to the provider and the only place that translates provider errors (`_to_sumud_error`). With `stream=True` it returns the generator `_read_stream`.
- Error order: **child classes before parent classes.** `openai.APIError` is the parent of all SDK errors and must be last:
  `APITimeoutError` -> `RateLimitError` -> `InternalServerError` -> `AuthenticationError` -> `APIError`.
- The public functions (`llm_scorer`, `llm_cover_letter`) return a **non-empty string or raise**. Callers never check for `None` or error dicts.
- Truncated output (`finish_reason == "length"`), empty output and "no choices" raise `LLMResponseError`.
- JSON replies are parsed in `business_logic` with `json.loads`; a `JSONDecodeError` becomes `LLMResponseError`.
- **Messages are built per request**: `[system prompt, {"role": "user", "content": ...}]`. No module-level list. There is no chat history yet (section 13).
- **Timeouts and retries**: total wait is roughly `timeout x (1 + retries)`, because the SDK also retries timeouts and 5xx errors. Set timeouts per feature (scorer short, cover letter longer) and keep retries low for slow calls. Today every call uses `timeout=60`.
- **`reasoning_effort="high"` is slow and capacity-hungry.** Use it only where quality needs it (today: cover letter).
- A 503 from the provider (`UNAVAILABLE`, "high demand") is temporary and not our bug. It maps to `LLMUnavailableError`.

### 8.2 Streaming chat

**Contract between backend and frontend:**

- `POST /api/v1/chat/stream`, header `Authorization: Bearer <access_token>`, body `{"message": "..."}`, response type `text/event-stream` (Server-Sent Events).
- Each piece of text: `data: {"delta": "<text>"}` followed by a blank line.
- End of the answer: `data: [DONE]`.
- Error after the stream started: `data: {"error": "<safe message>"}`, then the stream ends.
- Headers: `Cache-Control: no-cache` and `X-Accel-Buffering: no` (stops proxies such as nginx from holding the text back).
- Frontend: `streamChatWithAi(message, onDelta, onDone, onError)` in `api.js`.
- A missing or bad token returns a normal 401 **before** the stream starts, because `Depends(get_current_user)` runs first.

**Rules.** The current code meets rules 3 and 4. Rules 1, 2 and 5 are open (section 13).

1. **The status code is sent with the first byte.** After that, the global handler cannot change it. So do the work that can fail early (embedding, retrieval, opening the LLM stream) **before** returning the `StreamingResponse`, and let those errors reach the global handler normally. This needs a normal function that prepares everything and returns a generator, not a generator function: a generator function runs nothing until the first chunk is requested. (Today `process_chat_stream` is a generator function, so an embedding or search failure becomes an `error` event inside a 200.)
2. **This is the only router that catches exceptions.** Errors raised while streaming become an `error` event: a `SumudError` sends its safe `message`; anything else sends a generic message. Log the traceback in both cases. Never send `str(e)` of an unknown exception. (Today the router sends `str(e)` of every exception and uses `print`.)
3. **Read the stream defensively.** Each chunk carries text in `chunk.choices[0].delta.content`, and the last chunk may have an empty `choices` list: check `if not chunk.choices`, not `chunk.choices[0]` (which raises `IndexError` on an empty list).
4. **No conversation history in a module-level list.** A global `messages` list is shared by every user and every request. History must be stored per user and per conversation.
5. **Do not block the event loop.** Reading a blocking SDK stream inside an `async def` generator freezes every other request while it waits. Use a plain `def` generator (Starlette runs it in a thread pool) or the async OpenAI client.

Target shape:

```python
# business_logic/chat_logic.py
def prepare_chat_stream(message: str, user_id: str) -> Iterator[str]:
    vector = embed_texts([message], "query")[0]
    chunks = find_relevant_chunks(user_id, vector, DEFAULT_N_RESULTS, CHAT_THRESHOLD)
    prompt = chat_prompt(chunks, message)
    return llm_chat_stream(prompt, message)   # opens the stream now, returns a generator

# routers/chat.py
@router.post("/chat/stream")
def chat_stream(request: ChatRequest, user_id: str = Depends(get_current_user)):
    deltas = prepare_chat_stream(request.message, user_id)   # errors here -> global handler -> real status
    return StreamingResponse(to_sse(deltas), media_type="text/event-stream", headers=SSE_HEADERS)
```

---

## 9. Logging and privacy

- Use `logging`, not `print`. Configure it once at startup (`logging.basicConfig(level=logging.INFO)`), or info-level lines will not appear. **(planned: not configured yet)**
- **Never log user content**: no document text, CV content, prompts, model replies, emails, passwords or tokens. Log metadata only (feature name, counts, lengths, distances, token usage, ids).
- `details` may contain reasons, counts, names and ids. It must not contain secrets or user text.
- Running in Docker: set `PYTHONUNBUFFERED=1`, and read logs with `docker compose logs -f`.
- Files in `knowledge_base/`, uploaded files, and any database dump or export are private user data. Keep them out of git.
- Database **schema** files (`supabase/migrations/`) are not secrets and may be committed. Keys, connection strings and data rows may not.
- Private business notes (business model, costs, recordings) stay out of git; `.gitignore` lists them.

---

## 10. How to add a feature (checklist)

1. **Design**: if the feature changes data ownership, storage or a contract between two people, write a short design doc in `docs/design/` first.
2. **Schema**: define request and response models. Never put `user_id` in them.
3. **Router** (`routers/`): one function that takes `user_id: str = Depends(get_current_user)` (or `dependencies=[Depends(get_current_user)]` if the user is not needed), calls one `business_logic` function and returns its result. No `try/except`, no logic.
4. **Business logic** (`business_logic/`): validate input (raise `InvalidInputError`), apply the rules, build the prompt, order the steps and roll back multi-step writes, return a dict.
5. **Data access and clients** (`data_access/`, `clients/`): only if a new storage or outside provider is needed. A new provider gets its own client file with an `@lru_cache` builder. Wrap its errors and raise our exceptions with `from e`. Filter every query by `user_id`.
6. **Database**: a new table, column or function is a new file in `supabase/migrations/` (section 7.6), and its own row in section 7.1.
7. **Configuration**: every new env var goes in a `.env.example` and in the table in section 4. Every new package goes in `requirements.txt`.
8. **Exceptions**: reuse an existing class if it describes the cause. If a new one is truly needed, add it to `exceptions.py` and to `STATUS_MAP`.
9. **Frontend**: call it through `api.js` with the token; show a loading state for slow AI calls.
10. **Test**: a `tests/test_<feature>.py` with the happy path and at least one failure path (section 12).

---

## 11. Pull request checklist

- [ ] Layers respected: router calls only `business_logic`, `business_logic` calls only `data_access`, `data_access` calls `clients`. No upward imports, and nothing imports `main.py`.
- [ ] Every endpoint that touches user data uses `Depends(get_current_user)`. No `user_id` in a body or query string.
- [ ] Every query on `documents`, `chunks` or `profiles` filters by `user_id` (the service-role key bypasses RLS).
- [ ] No `HTTPException` or `JSONResponse` below the router (success responses in routers are fine).
- [ ] No `except Exception` that re-labels an already-typed error. Broad `except` only at a boundary with an outside library, always with `from e`. Your own checks are raised after the `try`.
- [ ] No `except` block that ends without `raise` (no swallowed errors).
- [ ] Every raised exception exists in `exceptions.py` and has its own line in `STATUS_MAP`.
- [ ] No function returns an error value (`None`, `{"error": ...}`) where it should raise.
- [ ] No client is created at import time, and no module-level list or dict holds user data.
- [ ] No `print`, and nothing logs user content, emails, passwords or tokens.
- [ ] No mutable default arguments (`def f(x=[])`). Use `None`.
- [ ] Values sent to Supabase are JSON-safe (`str(uuid)`, ISO strings for dates).
- [ ] Shapes are checked where lists of vectors or chunks move between functions.
- [ ] Documents are embedded with `"document"`, chat messages and job descriptions with `"query"`.
- [ ] Type hints tell the truth (`list[list[float]]`, not `str`).
- [ ] A schema change has a new migration file; a new SQL function has `revoke` and `grant`.
- [ ] Every new env var is in a `.env.example` and in section 4; every new package is in `requirements.txt`.
- [ ] No `.env`, uploaded, private or database files are committed.
- [ ] The branch starts from a clean clone (`pip install -r requirements.txt`, then run the app), and every router is registered (section 2).
- [ ] `python -m pytest -q` passes, and the manual smoke tests in section 12.2 still pass.
- [ ] This document is updated if files, folders, endpoints, tables or env vars changed.

---

## 12. Testing

### 12.1 Automated tests (pytest)

Run `python -m pytest -q` from the repository root.

**Status on 19 Dec 2026: 16 passed, 2 expected failures (`xfail`).** The two `xfail` tests in `test_chat_streaming.py` describe streaming rules 1 and 2 (section 8.2), which are not met yet. They are marked `strict=True`: when the rule is fixed they start passing, pytest reports them as failed, and the `xfail` mark must be removed. Router tests replace the login with `app.dependency_overrides[get_current_user] = lambda: "test-user-id"`, and a fake of a business function must take the same arguments as the real one (`process_chat_stream(message, user_id)`).

See code details: `tests/test_sign_up.py`. Read it before you write a new test: each test checks one layer's promise for sign-up (translation, missing configuration, rollback).

Patterns to reuse:

- Replace the layer below with `monkeypatch.setattr(...)`, so each test checks one layer's promise.
- Replace the logged-in user with `app.dependency_overrides`, so router tests need no real token.
- A small `raises(exc)` helper builds a fake function that always raises.
- `MagicMock()` stands in for the Supabase client.
- An autouse fixture clears the `lru_cache` of client builders before and after each test.
- `caplog` checks log lines.

What the tests do not cover yet:

- `db.create_profile_user` itself (the tests replace it completely). Add a test where the insert fails: it must raise `DatabaseError`.
- Sign-in, refresh, sign-out and `get_current_user` (wrong email or password 401, missing token 401).
- Status codes. Add `TestClient` tests per endpoint (for example, a duplicate email must return 409), so a missing `STATUS_MAP` line is caught automatically.
- Provider failures. A mocked LLM failure must return **502**, and an unreachable vector store (`search_embedding` / `insert_embeddings` raising) must return **503**.

### 12.2 Manual smoke tests

Run these in Swagger (`/docs`) after any change to auth, ingestion, retrieval or errors. On 17 Dec 2026 the main paths passed on this branch: sign-in, refresh, sign-out, preferences, upload (8), `get_documents`, scorer 200 and 422, chat stream, cover letter, and `get_documents` as a second user. The other failure cases are still to be run.

Auth:

1. Sign up with a new email: **201** and a `user_id`; a `profiles` row exists.
2. Sign up again with the same email: **409**. A password under 15 characters, or one without an uppercase letter, lowercase letter, digit or special character: **422**.
3. Sign in: **200** with both tokens. Wrong password or unknown email: **401**, with the same message.
4. Any protected endpoint without Authorize: **401**.
5. Refresh with the `refresh_token` in the body: **200** and new tokens.
6. Sign out: **204**; the refresh token no longer works.

Data:

7. Save and read preferences: same text back; `updated_at` changes.
8. Upload a new valid file: **201**; the `documents` row goes `processing` -> `ready`, and `chunks` has rows with its `document_id`.
9. Upload the same file again: **409**. An empty file: **422**. A file type not allowed: **415**.
10. `GET /get_documents`: only this user's documents.
11. Scorer with a job description under 50 characters: **400**; with no matching documents: **422**; with matching documents: **200** with `profile_chunks` in the `{"distance", "document", "metadata"}` shape.
12. Chat stream: `data:` lines, then `data: [DONE]`.
13. Cover letter with the scorer output: **200**.
14. Isolation: sign in as a second user. `get_documents` returns `[]`, and the scorer returns **422**.

In Swagger, a job description containing `"` must be written as `\"` inside the JSON body, or FastAPI returns 422 `json_invalid`. The frontend escapes it automatically.

Error-handling code runs rarely, so it is the least-tested code; test it on purpose.

---

## 13. Known gaps and backlog

| Priority | Item |
|---|---|
| High | Frontend does not send the token: `frontend/src/services/api.js` has no `Authorization` header, and there is no sign-in page or token storage (including refresh when the access token expires). Every protected call from the app returns 401. Blocks using the app. |
| High | `db.create_auth_user` raises `VectorStoreError` when Supabase fails for a reason other than `AuthError`. `VectorStoreError` means the vector store (`chunks`). Use `ExternalServiceError` (502), as in section 6.3. |
| High | Re-tune `THRESHOLD` and `CHAT_THRESHOLD` for Gemini Embedding 2 with real English and German queries (section 7.5). |
| High | When nothing passes the threshold (scorer raises `NoRelevantContextError`, 422), log the closest distance found, for example "best match 0.36, threshold 0.33" (metadata only, no text, section 9). This needs one extra search without the threshold (`match_count=1`, high `max_distance`). Gives real numbers for re-tuning: in testing, a CV chunk matched at 0.327, just under `THRESHOLD` 0.33. |
| High | Choose a stronger multilingual model for cover letters and CVs (section 8.1). |
| High | Confirmation emails only reach members of our Supabase organization. Before public launch, set up a custom SMTP provider and change the Site URL from localhost to the live address. |
| Medium | Chat stream rules 1, 2 and 5 (section 8.2): `process_chat_stream` is a generator function, so early failures become an `error` event inside a 200; the router sends `str(e)` of every exception and uses `print`; the router is `async def` with a blocking generator. |
| Medium | Tests: finish `test_llm.py`, then add tests for sign-in, refresh, sign-out and the token check (`get_current_user`). |
| Medium | `GET /get_cv` reads the shared local `knowledge_base/cv`, not the user's CV; it returns `/cv/<file>`, but `main.py` mounts no static folder, so that link does not load; and it raises `HTTPException` in the router. Redesign: per-user storage (for example Supabase Storage) together with the `type` column below. |
| Medium | CVs: add a `type` column (`cv` / `document`) to `documents` to replace Chroma's `type` metadata, and decide whether a new CV replaces the old one. |
| Medium | Scorer is too optimistic: in testing it gave 95 with no gaps although the job's customer-service part had no evidence in the retrieved chunks. The LLM only sees chunks that matched, which are all positive evidence. Make the prompt list the job's requirements first, then mark each as covered or missing. |
| Medium | Improve the cover-letter prompt. Length is fine (about 330 words; the usual standard is 250-400, one page), the content needs work: (1) cover every requirement area of the job, not only the technical one (in testing, the customer-service part of the job was missed); (2) prefer measurable outcomes (numbers, duration, scale) over descriptions; (3) avoid low-level jargon a recruiter will not value (for example f-string braces, embedding distance thresholds); state the outcome instead; (4) no repeated points: the `soft_skills` paragraph repeats the middle one and ends in filler; weave soft skills into the evidence; (5) open with a direct statement of fit instead of "I am eager to contribute..."; (6) add `greeting` and `signoff` fields unless the frontend adds them. Optional: a `length` option (`short` / `standard` / `detailed`), keeping `standard` as the default. |
| Medium | Sign-up still tells callers whether an email has an account (409 "An account with this email already exists"). Sign-in no longer does. Decide as a team before public launch; the usual fix is email verification, where sign-up always answers "check your inbox". |
| Low | `auth_email_exists` is no longer used: remove `db.auth_email_exists`, `UserNotFoundError` (and its `STATUS_MAP` line), and drop the SQL function in a new migration (`drop function public.auth_email_exists(text);`). Check with Rawand first, it is their function. |
| Low | `clients/llm.py:96`: `_read_stream` passes the hard-coded name `"chat_streamer"` to `_to_sumud_error` instead of its `feature` parameter, so the log names the wrong feature if another stream is added. |
| Medium | CORS in `main.py`: `origins` contains `"*"` together with `allow_credentials=True`, so any website may call the API from a browser; it also contains `None` when `VITE_BASE_URL` is not set. Before deployment, list only the real frontend origins. |
| Medium | Move the Supabase `e.code` lookup from `auth_logic` into `data_access` (section 6.3), and update `test_db_lets_auth_error_through` to match. |
| Medium | Logging: add `logging.basicConfig` at startup, log `exc.details` in the global handler, and remove the remaining `print` (`routers/chat.py`). |
| Medium | Frontend: build `ApiError` in `api.js`, show errors by status and message (handle both 422 body shapes), loading states for 60-90 second AI calls. |
| Medium | Per-feature LLM timeouts and reasoning effort. |
| Medium | The cover-letter request carries the scorer output (`profile_chunks`, matching points) from the client, so a caller can send any text. Store scorer results server-side and send an id. |
| Medium | Standard error body with a stable machine-readable `code` (for example `DUPLICATE_DOCUMENT`) so the frontend does not depend on message text. |
| Low | Chat history: each message is answered alone today. Add per-user, per-conversation history (stored, not a module-level list). |
| Low | Token check calls Supabase on every protected request (`auth.get_user`). If it becomes slow, verify the JWT locally with the project's signing keys. |
| Low | `profiles.updated_at` is set by Python. A database trigger would keep it right for every update, including ones made outside the backend. |
| Low | Two different files with the same name are both allowed (different fingerprints). Decide how to show them, or ask the user to rename. |
| Low | Cleanup: unused `router = APIRouter()` in `main.py`; `prepare_file` returns a closed `file` object nobody uses; the `store_document` comment mentions `updated_at`, which `documents` does not have; `temporary/` in `.gitignore` is no longer used; if copying the upload fails, the temp file is not deleted. |
