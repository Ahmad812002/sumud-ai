# Sumud AI: Backend Architecture

> Audience: everyone who changes the backend (Ahmad, Omar, Rawand, and future contributors).
> Status: updated 16 Dec 2026 for `feature/backend-switch-vectorDB`: Chroma is replaced by Supabase Postgres + pgvector, and Nomic is replaced by Gemini Embedding 2. It describes this branch after `dev` is merged into it (preferences in `profiles`, by Rawand). Earlier update: 29 Nov 2026 for `feature/backend-auth-clients` and `feature/frontend-themes-chat-streaming`.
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
 clients/            outside providers (LLM, embeddings, Supabase)
```

**Calls only go downward, one layer at a time.** Routers call `business_logic`, `business_logic` calls `data_access`, and `data_access` calls `clients`. Routers never call the database, the LLM or the embedding API directly. A lower layer never imports a higher one: `data_access` never imports `business_logic`, and nothing imports `main.py`.

| Layer | Folder | Its job | It must NOT |
|---|---|---|---|
| Frontend | `frontend/src/services/api.js` | Send requests; turn error responses into one `ApiError` **(planned)** | Contain business rules |
| Router | `routers/` | Validate input shape and file basics, call ONE `business_logic` function, return the result and choose the success status (200/201) | Contain logic, call the LLM/embeddings/Supabase, catch exceptions (one exception: section 8.2) |
| Business logic | `business_logic/` | Business rules: dedupe, chunking, thresholds, building prompts, order of steps, rollback of multi-step writes | Know about HTTP (`HTTPException`, `JSONResponse`, status codes) |
| Data access | `data_access/` | Read and write storage (one write per function), reshape results into plain lists/dicts | Make business decisions (for example choosing a threshold: it only passes the value it is given to `match_chunks()`), roll back other writes, swallow errors, return HTTP objects |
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
| `POST /chat` | `chat.py` | `chat_logic.process_chat` |
| `POST /chat/stream` **(streaming branch)** | `chat.py` | `chat_logic.process_chat_stream` |
| `POST /scorer` | `scorer.py` | `scorer_logic.run_scorer` |
| `POST /cover_letter` | `cover_letter.py` | `cover_letter_logic.run_cover_letter` |
| `POST /upsert_preferences`, `GET /get_preferences` | `preferences.py` | `preferences_logic` |
| `POST /ingest_document`, `GET /get_documents`, `GET /get_cv` | `documents.py` | `documents_logic.ingest_document`, `documents_logic.get_documents` |

`POST /upload_cv` and `GET /get_records_count` were removed with Chroma. A CV is uploaded through `/ingest_document` like any other document (a `type` column to tell CVs apart is planned, section 13).

Until login exists, `user_id` arrives in the request body or query string (`chat`, `scorer`, `preferences`) or is hard-coded (`ingest_document`). It will be replaced by `Depends(get_current_user)` (section 6.2).

### `business_logic/`

The rules of the product, and the order in which steps happen.

- Current files: `auth_logic.py`, `chat_logic.py`, `cover_letter_logic.py`, `documents_logic.py`, `embeddings_logic.py`, `preferences_logic.py`, `scorer_logic.py`.
- `documents_logic.py`: the ingest flow (fingerprint, `documents` row with status, chunks, final status) and document reads/deletes.
- `embeddings_logic.py`: `chunk_text`, `process_before_store_embedding(file_path, user_id, document_id, file_name)` (read, chunk, embed, store) and `find_relevant_chunks(user_id, query_vector, n_results, threshold)`.
- Add a new `<feature>_logic.py` here for each new feature.
- Raises our exceptions. Never touches HTTP.

### `data_access/`

Reads and writes data. Reshapes raw results into plain lists and dicts, with no decisions.

- Current files:
  - `db.py`: Supabase users (`create_auth_user`, `create_profile_user`, `delete_auth_user`) and preferences in the `profiles` table (`get_profile_preferences`, `update_profile_preferences`, from `dev`). The Chroma leftovers (`get_embeddings_collection`, `get_preferences_collection`, `get_records`, `delete_old_cv_chunks`) are to be removed (section 13).
  - `supabase_db.py`: the `documents` table (`store_document`, `get_documents`, `get_document_by_id`, `update_document_status`, `delete_document`). Every query filters by `user_id`.
  - `embeddings.py`: the `chunks` table. `insert_embeddings(user_id, document_id, chunks, embeddings)` stores one row per chunk; `search_embedding(query_embedding, n_results, user_id, threshold)` calls the SQL function `match_chunks()` (section 7.2).
  - `document_reader.py`: file to text.
- Add a file here when a new kind of storage or file reading is needed.
- Wraps storage failures in our exceptions (`VectorStoreError`, `DatabaseError`, `DocumentReadError`, ...) with `raise ... from e`.

### `clients/`

One file per outside provider. This is where connections are built and provider errors are translated.

| File | Main function | Provider | Env vars |
|---|---|---|---|
| `open_ai_client.py` | `initialize_client()` | Gemini LLM through its OpenAI-compatible API. Still logs in to Nomic (to be removed, section 13) | `GEMINI_API_KEY` (and `NOMIC_API_KEY` until the Nomic login is removed) |
| `llm.py` | `_call_llm()`, `llm_scorer`, `llm_cover_letter`, `llm_chat`, `llm_chat_stream` | The LLM calls. `MODEL` is set here | none (uses `initialize_client()`) |
| `embedding_client.py` | `get_genai_client()`, `embed_texts(texts, task, title)` | Gemini Embedding 2 (`EMBEDDING_MODEL` in `config/settings.py`) through the `google-genai` SDK | `GEMINI_API_KEY` (read by `genai.Client()`) |
| `supabase_client.py` | `get_supabase()` | Supabase (Auth, Postgres and pgvector) | `SUPABASE_URL`, `SUPABASE_KEY` |

`client.py` was removed; its code now lives in `open_ai_client.py`. `chromadb_client.py` was removed with Chroma.

**`embed_texts(texts, task="document", title=None) -> list[list[float]]`** (details in section 7.3):

- Returns one vector per input text, in the same order. Even one text gives a list: `embed_texts([q], "query")[0]` is the vector itself.
- `task` is `"document"` (stored chunks, `title` = file name) or `"query"` (chat message, job description). Gemini Embedding 2 has no `task_type` setting; `_format()` writes the task into the text.
- Sends one `types.Content` per text (several parts in one `Content` would give one combined vector), in batches of `EMBEDDING_BATCH_SIZE`, with `output_dimensionality=EMBEDDING_DIMENSIONS`.
- Raises `EmbeddingServiceError` if the API fails or if the number of vectors differs from the number of texts.

**How clients are built:**

- Each builder is a function with `@lru_cache(maxsize=1)`. The first call connects; later calls return the same object. This replaces the old `global _client` pattern.
- Check the required env vars first and raise `ConfigurationError` if one is missing. Then connect, and wrap a connection failure once with `raise ExternalServiceError(...) from e`. Raise the `ConfigurationError` outside the `try`, so it is not wrapped a second time.
- Call the builder inside the function that needs it, not at module level. `_client = initialize_client()` at the top of a file runs at import time: a missing key crashes the whole app at start, and the cache gives no benefit. (`llm.py` and `routers/chat.py` still do this; see section 13.)
- In tests, clear the cache between tests with `get_supabase.cache_clear()` (see the autouse fixture in `tests/test__sign_up.py`).

### `config/`

Configuration that is not code logic.

- Current files: `prompts.py` (prompt-building functions), `settings.py` (shared constants: `THRESHOLD`, `CHAT_THRESHOLD`, `DEFAULT_N_RESULTS`, `CHUNK_SIZE`, `OVERLAP_SIZE`, `ALLOWED_EXTENSIONS`, `EMBEDDING_MODEL`, `EMBEDDING_DIMENSIONS`, `EMBEDDING_BATCH_SIZE`).
- `EMBEDDING_DIMENSIONS` (1536) must equal `vector(1536)` in the `chunks` table and in `match_chunks()`. Changing it means a database migration and re-embedding every document.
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

- The architecture itself is `ARCHITECTURE.md` in the repository root (this file). It records what we decided. `docs/architecture.md` was an older version and was merged into it.
- `design/001-user-id-contract.md`: how auth and the vector store share `user_id` (draft).
- `design/002-database-and-hosting.md`: database and hosting choice (draft, decision still open).
- New decisions start as a design doc in `docs/design/`, numbered in order. When a decision is made, its result goes here.

---

## 4. Configuration and secrets

| Variable | Read by | What it is |
|---|---|---|
| `GEMINI_API_KEY` | `clients/open_ai_client.py`, `clients/embedding_client.py` | One Gemini key for the LLM (OpenAI-compatible endpoint) and for embeddings (`google-genai`) |
| `NOMIC_API_KEY` | `clients/open_ai_client.py` | **Obsolete.** Still checked by `initialize_client()` until the Nomic login is removed (section 13) |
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
2. **Translate at the boundary.** Where code touches an outside system (the embedding API, the LLM API, Supabase, a file parser), wrap its failures once in one of our exceptions, always with `raise ... from e`.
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

- **Vector store (Supabase `chunks`)**: `insert_embeddings` and `search_embedding` wrap every failure in `VectorStoreError(...) from e`.
- **Supabase tables**: `supabase_db.py` (documents) and the preferences functions in `db.py` raise `DatabaseError`; a unique violation (`e.code == "23505"`) on `documents` becomes `DuplicateDocumentError`.
- **Embedding API**: `embed_texts` wraps failures in `EmbeddingServiceError` and also raises it when the number of vectors differs from the number of texts.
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
  - Validation (router, Pydantic): `email` must be a valid email (`EmailStr`, needs the `email-validator` package); `password` must be at least 8 characters. A failure returns FastAPI's 422.
  - Success: `201 {"user_id": "<uuid>"}`.
- **Flow**: `routers/auth.py` -> `auth_logic.sign_up_user` -> `db.create_auth_user` (email is stripped and lowercased) -> `db.create_profile_user` -> rollback with `db.delete_auth_user` if the profile insert fails (section 5.6).
- Accounts are created with the admin API and `email_confirm: True`. No confirmation email is sent, and the user can log in immediately. This means we do not yet check that the person owns the email (section 13).

### 6.2 What is not built yet

- Login, and the FastAPI dependency `get_current_user()` that validates the token and returns the `user_id` (design doc 001).
- Trusted `user_id`. Data is now stored per user (`documents.user_id`, `chunks.user_id`, `profiles.preferences`), and every query filters by `user_id`. But the `user_id` still comes from the request (or is hard-coded), so any caller can ask for any user's data. **Do not let real users in before login exists.**
- The agreed contract (design doc 001, updated for Supabase):
  - The login token's subject is the `user_id` (UUID string).
  - Every endpoint that touches user data has `user_id: str = Depends(get_current_user)`.
  - Isolation is a `user_id` filter in every query (one shared `chunks` table), not one Chroma collection per user. The backend uses the service-role key, which bypasses Row Level Security, so **the filter in our code and in `match_chunks()` is the only thing that separates users.** Never remove it.

### 6.3 Supabase error translation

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

Where it happens today: `db.create_auth_user` lets Supabase's `AuthError` pass unchanged, and any other failure should become `ExternalServiceError` (today it raises `VectorStoreError`, see section 13). `auth_logic.translate_auth_error` maps `e.code` using the table above, and the tests in `tests/test__sign_up.py` lock this split in. This is the only place where a provider error is translated above `data_access`, so `business_logic` imports the Supabase SDK. Planned: move the lookup into `data_access`, so changing the auth provider never touches `business_logic` (section 13).

### 6.4 Privacy rules for auth

- Never log passwords or emails. Log the `user_id` only.
- Never put the password or the email in `details`.
- We never store passwords ourselves. Supabase hashes them.

---

## 7. RAG conventions

### 7.1 Storage: Supabase Postgres + pgvector

pgvector is a Postgres **extension**, not a separate database. It adds the `vector(n)` column type, distance operators (`<=>` cosine, `<->` L2, `<#>` negative inner product) and the HNSW/IVFFlat indexes. Documents, chunks and profiles live in the same database, so foreign keys and `on delete cascade` work across them.

| Table | Key columns | Notes |
|---|---|---|
| `documents` | `id`, `user_id`, `fingerprint`, `file_name`, `status` | `UNIQUE(user_id, fingerprint)`. `status`: `processing` -> `ready` or `failed` (`models/document_status.py`) |
| `chunks` | `id`, `user_id`, `document_id`, `chunk_index`, `content`, `embedding vector(1536)` | `document_id` references `documents(id) on delete cascade`. HNSW index with `vector_cosine_ops` |
| `profiles` | `id` (= auth user id), `preferences` | One row per user, created at sign-up |

**Ingest flow** (`documents_logic.ingest_document`):

```
fingerprint -> documents row (status processing)        UNIQUE violation -> DuplicateDocumentError (409)
            -> read -> chunk_text -> embed_texts(chunks, "document", file_name)
            -> insert_embeddings(user_id, document_id, chunks, vectors)
            -> status ready        (any failure -> status failed, error re-raised)
```

**Deleting** a document deletes its `documents` row; its chunks go with it (`on delete cascade`). No separate chunk delete is needed.

### 7.2 Search: `match_chunks()`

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
- **Changing its parameters** creates a second function next to the old one (Postgres identifies a function by its parameter types). Run `drop function` first.
- With HNSW, Postgres picks about 40 candidates (`hnsw.ef_search`) before the `where` filters, so a search can return fewer than `match_count` rows. Not a problem at our size.
- It runs as security invoker (the default). Do not change it to `security definer`.

### 7.3 Embeddings: Gemini Embedding 2

- **Documents and queries are embedded differently.** Gemini Embedding 2 reads the task from the text (`_format()` in `clients/embedding_client.py`):
  - document: `title: <file name or none> | text: <chunk>`
  - query: `task: search result | query: <text>`

  Chat messages and job descriptions are always `"query"`; stored chunks are always `"document"`. A typo in these prefixes changes the vectors, so treat them as fixed strings.
- **Shapes**: `embed_texts([text], "query")` returns `[[...vector...]]`. A single query vector is `...[0]`. `match_chunks()` takes one vector. Check the shape at every handoff.
- **One query vector per search.** Chat embeds the message; the scorer embeds the whole job description. Multi-query retrieval (one vector per job-description chunk, results merged) is a possible later improvement; measure it before switching.
- **Dimensions**: 1536 (`EMBEDDING_DIMENSIONS`). It is a recommended size, it fits pgvector's HNSW limit of 2000 dimensions for `vector`, and at this size Gemini returns normalized vectors (length 1).
- **Batch everything**: `embed_texts` sends `EMBEDDING_BATCH_SIZE` texts per request; chunks and vectors must have the same length (checked in `embed_texts`).
- **Multilingual**: Gemini Embedding 2 replaces `nomic-embed-text-v1.5`, which was not accurate for German. Test German documents and job descriptions when re-tuning thresholds.

### 7.4 Distances and thresholds

- **Distance, not similarity.** Lower is closer.
- Chroma used **squared L2** (its default; we never set `hnsw:space`). We now use **cosine distance**. For normalized vectors, squared L2 = 2 x cosine distance, so the old values were converted: `THRESHOLD` 0.65 -> 0.33 (scorer), `CHAT_THRESHOLD` 0.85 -> 0.43 (chat).
- These are **starting points**: a different model spreads distances differently. Re-tune with real English and German queries: log the distances of related and unrelated texts and put the cutoff between them (section 13).

### 7.5 Other rules

- **Duplicates**: `UNIQUE(user_id, fingerprint)` on `documents` is the duplicate check, before any embedding work. The fingerprint is a SHA-256 hash of the whole file.
- **Chunks that are too short or blank** should be skipped **(planned)**.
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
def prepare_chat_stream(message: str, user_id: str) -> Iterator[str]:
    vector = embed_texts([message], "query")[0]
    chunks = find_relevant_chunks(user_id, vector, DEFAULT_N_RESULTS, CHAT_THRESHOLD)
    prompt = chat_prompt(chunks, message)
    return llm_chat_stream(prompt, message)   # opens the stream now, returns a generator

# routers/chat.py
@router.post("/chat/stream")
def chat_stream(request: ChatRequest):
    deltas = prepare_chat_stream(request.message, str(request.user_id))   # errors here -> global handler -> real status
    return StreamingResponse(to_sse(deltas), media_type="text/event-stream", headers=SSE_HEADERS)
```

---

## 9. Logging and privacy

- Use `logging`, not `print`. Configure it once at startup (`logging.basicConfig(level=logging.INFO)`), or info-level lines will not appear. **(planned: not configured yet)**
- **Never log user content**: no document text, CV content, prompts, model replies, emails or passwords. Log metadata only (feature name, counts, lengths, token usage, ids).
- `details` may contain reasons, counts, names and ids. It must not contain secrets or user text.
- Running in Docker: set `PYTHONUNBUFFERED=1`, and read logs with `docker compose logs -f`.
- Files in `knowledge_base/` and `temporary/`, and any database dump or export, are private user data. Keep them out of git.
- Database **schema** files (table definitions, `match_chunks()`) are not secrets and may be committed. Keys, connection strings and data rows may not.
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
- [ ] Every query on `documents`, `chunks` or `profiles` filters by `user_id` (the service-role key bypasses RLS).
- [ ] Documents are embedded with `"document"`, chat messages and job descriptions with `"query"`.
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
- Provider failures. A mocked LLM failure must return **502**, and an unreachable vector store (`search_embedding` / `insert_embeddings` raising) must return **503**.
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
| High | `db.create_auth_user` raises `VectorStoreError` when Supabase fails for a reason other than `AuthError`. `VectorStoreError` means the vector store (`chunks`). Use `ExternalServiceError` (502), as in section 6.3. |
| High | `feature/backend-auth-clients`: `requirements.txt` is missing `supabase` and `email-validator`. A clean install fails when it imports `routers/auth.py`. |
| High | `feature/frontend-themes-chat-streaming` does not start from a clean clone: it uses `open_ai_client.py`, `chromadb_client.py` (under the old name `get_chroma`) and `supabase_client.py`, which are not on that branch; its `db.py` imports `main` and `business_logic` (upward imports); `_call_llm` cannot stream; history is a global list. Update the branch from `dev` after the auth branch is merged, then apply section 8.2. |
| High | Login and `get_current_user()` (design doc 001). Data is stored per user, but `user_id` still comes from the request. Blocks letting real users in. |
| High | `clients/open_ai_client.py` still imports `nomic` and requires `NOMIC_API_KEY`, but `nomic` is no longer in `requirements.txt`: a clean install crashes on import. Remove the Nomic login and key check. |
| High | `clients/embedding_client.py`, `_format()`: the query prefix is misspelled (`searach`). It must be exactly `task: search result \| query: ...`. |
| High | `routers/chat.py`: `ChatRequest.user_id: uuid` uses the module, not the type (`uuid.UUID`); Pydantic fails when the app starts. `process_chat` (non-streaming) does not take `user_id` yet and passes the vector where `find_relevant_chunks` expects `user_id`. |
| High | `search_embedding` returns the raw `match_chunks()` rows (`content`, `file_name`, ...), but consumers expect the old Chroma shape `{"distance", "document", "metadata"}`: `frontend/src/pages/JobScorer.jsx` reads `item.document`, and `chat_prompt` tells the LLM to cite the metadata. Reshape in `data_access/embeddings.py` or update every consumer. |
| High | `match_user_id` must be sent as `str(user_id)`. A `uuid.UUID` cannot be converted to JSON, so the RPC call fails (`VectorStoreError`, 503). |
| High | Save the SQL for `chunks` and `match_chunks()` in the repo (for example `supabase/migrations/`), so the database can be recreated. Also consider `revoke execute on function match_chunks from anon, authenticated`, since only the backend calls it. |
| High | Re-tune `THRESHOLD` and `CHAT_THRESHOLD` for Gemini Embedding 2 with real English and German queries (section 7.4). |
| High | Choose a stronger multilingual model for cover letters and CVs (section 8.1). |
| High | Make "nothing relevant found" an explicit, visible result in the scorer instead of an OK response with an empty value. |
| Medium | `open_ai_client.initialize_client` raises `ConfigurationError` inside its `try`, so it is re-wrapped as `ExternalServiceError` (502). Move the env var check above the `try`. |
| Medium | `insert_embeddings` sends one request per chunk. A failure halfway leaves some chunks stored (the document is marked `failed`, but the chunks stay). Insert all rows in one call, which is also all-or-nothing. |
| Medium | `data_access/db.py`: remove the Chroma leftovers (`get_embeddings_collection`, `get_preferences_collection`, `get_records`, `delete_old_cv_chunks`, the import of `chromadb_client`). `get_embeddings_collection` and `get_records` download the whole `chunks` table. |
| Medium | CVs: add a `type` column (`cv` / `document`) to `documents` to replace Chroma's `type` metadata, and decide whether a new CV replaces the old one. |
| Medium | `llm.py` and `routers/chat.py` build the LLM client at import time, and the chat router imports a client (layer violation). Remove it from the router; call `initialize_client()` inside `_call_llm`. |
| Medium | Move the Supabase `e.code` lookup from `auth_logic` into `data_access` (section 6.3), and update `test_db_lets_auth_error_through` to match. |
| Medium | Sign-up skips email verification (`email_confirm: True`). Decide before public launch. |
| Medium | Logging: add `logging.basicConfig` at startup, log `exc.details` in the global handler, and remove the remaining `print` calls (`routers/documents.py`, `routers/cover_letter.py`, and the streaming code). |
| Medium | `routers/documents.py` and `routers/initialize_router.py` still use `try/except` with `HTTPException`. `routers/scorer.py` must call `preferences_logic`, not import another router. Refactor to the router rules. |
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