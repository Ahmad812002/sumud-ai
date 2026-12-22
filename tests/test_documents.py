"""Upload, list and delete, through the real routes, with an in-memory stand-in for Supabase."""
import io, tempfile, uuid, zipfile
from types import SimpleNamespace
import docx
import pytest
from fastapi.testclient import TestClient
from postgrest.exceptions import APIError
import exceptions, main
from business_logic import documents_logic, embeddings_logic
from data_access import embeddings
from routers.dependencies import get_current_user

ALICE, BOB = str(uuid.uuid4()), str(uuid.uuid4())


class FakeQuery:
    """One request, built the way supabase-py builds it. Nothing happens before execute()."""
    def __init__(self, db, table):
        self.db, self.table, self.filters, self.sort = db, table, [], None

    def insert(self, rows):
        self.action, self.payload = "insert", rows if isinstance(rows, list) else [rows]
        return self

    def select(self, columns):
        self.action = "select"
        return self

    def update(self, values):
        self.action, self.payload = "update", values
        return self

    def delete(self):
        self.action = "delete"
        return self

    def eq(self, column, value):
        self.filters.append((column, value))
        return self

    def order(self, column, desc=False):
        self.sort = (column, desc)
        return self

    def execute(self):
        return SimpleNamespace(data=self.db.run(self))


class FakeSupabase:
    def __init__(self):
        self.tables = {"documents": [], "chunks": []}
        self.requests = []      # every query that ran, to check its filters and size
        self.broken = set()     # (table, action) or (table, action, status) that should fail
        self.clock = 0

    def table(self, name):
        return FakeQuery(self, name)

    def run(self, query):
        self.requests.append(query)
        payload = getattr(query, "payload", None)
        new_status = payload.get("status") if isinstance(payload, dict) else None
        if self.broken & {(query.table, query.action), (query.table, query.action, new_status)}:
            raise RuntimeError("secret sdk text")
        for column, value in query.filters:
            if column in ("id", "user_id") and not is_uuid(value):
                raise APIError({"code": "22P02", "message": "invalid input syntax for type uuid"})

        rows = self.tables[query.table]
        if query.action == "insert":
            return [dict(self.insert(query.table, row)) for row in query.payload]
        found = [row for row in rows if all(row[c] == v for c, v in query.filters)]
        if query.action == "update":
            for row in found:
                row.update(query.payload)
        if query.action == "delete":
            self.tables[query.table] = [row for row in rows if row not in found]
            if query.table == "documents":      # on delete cascade
                gone = {row["id"] for row in found}
                self.tables["chunks"] = [c for c in self.tables["chunks"] if c["document_id"] not in gone]
        if query.sort:
            found.sort(key=lambda row: row[query.sort[0]], reverse=query.sort[1])
        return [dict(row) for row in found]     # a copy: rows already returned never change by themselves

    def insert(self, table, row):
        row = {"id": str(uuid.uuid4()), **row}
        if table == "documents":
            self.clock += 1
            row["created_at"] = f"2026-12-22T10:00:{self.clock:02}+00:00"
            # unique index on (user_id, fingerprint) where status <> 'failed'
            same = [r for r in self.tables[table] if r["status"] != "failed"
                    and (r["user_id"], r["fingerprint"]) == (row["user_id"], row["fingerprint"])]
            if same and row["status"] != "failed":
                raise APIError({"code": "23505", "message": "duplicate key value violates unique constraint"})
        self.tables[table].append(row)
        return row


def is_uuid(value):
    try:
        return bool(uuid.UUID(str(value)))
    except ValueError:
        return False


@pytest.fixture
def db(monkeypatch):
    fake = FakeSupabase()
    for module in ("data_access.supabase_db", "data_access.embeddings"):
        monkeypatch.setattr(f"{module}.get_supabase", lambda: fake)
    return fake


@pytest.fixture
def temp_folder(monkeypatch, tmp_path):
    """Upload copies land here, so a test can see whether one was left behind."""
    folder = tmp_path / "temp"
    folder.mkdir()
    monkeypatch.setattr(tempfile, "tempdir", str(folder))
    return folder


@pytest.fixture
def client(monkeypatch, db, temp_folder):
    monkeypatch.setattr(embeddings_logic, "embed_texts", lambda texts, task="document", title=None: [[0.0]] * len(texts))
    test_client = TestClient(main.app, raise_server_exceptions=False)
    sign_in(monkeypatch, ALICE)
    return test_client


def sign_in(monkeypatch, user_id):
    monkeypatch.setitem(main.app.dependency_overrides, get_current_user, lambda: user_id)


def fail_embedding(monkeypatch):
    def fail(*args, **kwargs):
        raise exceptions.EmbeddingServiceError("The AI service is not answering")
    monkeypatch.setattr(embeddings_logic, "embed_texts", fail)


def upload(client, name="notes.txt", body=b"my career"):
    return client.post("/api/v1/ingest_document", files={"file": (name, body)})


def listed(client):
    response = client.get("/api/v1/get_documents")
    assert response.status_code == 200
    return response.json()


def outcome(response):
    return response.status_code, response.json()["code"]


# ---------- upload and list ----------

def test_uploaded_document_is_ready_and_listed(client, db):
    response = upload(client)
    row = response.json()["document"]

    assert response.status_code == 201
    assert set(row) == {"id", "user_id", "fingerprint", "file_name", "status", "created_at"}
    assert (row["file_name"], row["status"], row["user_id"]) == ("notes.txt", "ready", ALICE)
    assert listed(client) == [row]
    assert [(c["document_id"], c["user_id"], c["content"]) for c in db.tables["chunks"]] == [(row["id"], ALICE, "my career")]


def test_newest_document_comes_first(client):
    for name in ("first.txt", "second.txt", "third.txt"):
        upload(client, name, name.encode())

    assert [row["file_name"] for row in listed(client)] == ["third.txt", "second.txt", "first.txt"]


def test_same_content_twice_is_a_duplicate(client):
    upload(client)
    response = upload(client, "renamed.txt")

    assert outcome(response) == (409, "DUPLICATE_DOCUMENT")
    assert response.json()["detail"] == "renamed.txt is already in your documents"
    assert [row["file_name"] for row in listed(client)] == ["notes.txt"]


def test_long_document_is_stored_in_batches(client, db, monkeypatch):
    monkeypatch.setattr(embeddings, "INSERT_BATCH_SIZE", 2)
    upload(client, body=b"word " * 400)     # 2000 characters: 5 chunks

    assert [len(q.payload) for q in db.requests if q.table == "chunks"] == [2, 2, 1]
    assert [c["chunk_index"] for c in db.tables["chunks"]] == [0, 1, 2, 3, 4]


def test_nul_characters_are_removed_before_storing(client, db):
    upload(client, body=b"my\x00 career")

    assert db.tables["chunks"][0]["content"] == "my career"


@pytest.mark.parametrize("encoding", ["utf-8", "utf-8-sig", "cp1252", "utf-16"])
def test_text_files_keep_their_umlauts(client, db, encoding):
    text = "Müller: Ausbildung in Köln, größtes Projekt"

    assert upload(client, "lebenslauf.txt", text.encode(encoding)).status_code == 201
    assert db.tables["chunks"][0]["content"] == text


def test_word_file_is_read(client, db):
    document, body = docx.Document(), io.BytesIO()
    document.add_paragraph("Five years of React")
    document.save(body)

    assert upload(client, "cv.docx", body.getvalue()).status_code == 201
    assert db.tables["chunks"][0]["content"] == "Five years of React"


# ---------- refused files ----------

def test_path_in_a_file_name_is_dropped():
    # called directly: the test client and the form parser both clean the name on the way
    file = SimpleNamespace(filename="..\\..\\secret/evil.txt", size=1, file=io.BytesIO(b"x"))
    with documents_logic.saved_temporarily(file) as (path, name):
        assert name == "evil.txt"
        assert path.parent.samefile(tempfile.gettempdir())


def test_uploaded_path_is_not_stored(client):
    assert upload(client, "..\\..\\evil.txt").json()["document"]["file_name"] == "evil.txt"


@pytest.mark.parametrize("name, start", [("photo.png", "Sumud can't read .png files."), ("cv", "Sumud can't read this kind of file.")])
def test_other_file_types_are_refused(client, db, name, start):
    response = upload(client, name)

    assert outcome(response) == (415, "UNSUPPORTED_FILE_TYPE")
    assert response.json()["detail"] == f"{start} Use DOCX, MD, PDF, TXT."
    assert db.requests == []


def test_large_file_is_refused(client, db, monkeypatch):
    monkeypatch.setattr(documents_logic, "MAX_UPLOAD_MB", 0)
    response = upload(client)

    assert outcome(response) == (413, "FILE_TOO_LARGE")
    assert response.json()["detail"] == "notes.txt is larger than 0 MB"
    assert db.requests == []


def test_file_without_text_is_refused(client):
    response = upload(client, body=b"   ")

    assert outcome(response) == (422, "EMPTY_FILE")
    assert response.json()["detail"].startswith("No text was found in this file.")
    assert [row["status"] for row in listed(client)] == ["failed"]


# ---------- the temporary copy ----------

def zip_that_is_not_word():
    body = io.BytesIO()
    with zipfile.ZipFile(body, "w") as archive:
        archive.writestr("a.txt", "x")
    return body.getvalue()


@pytest.mark.parametrize("name, body, status", [
    ("notes.txt", b"my career", 201),
    ("empty.txt", b" ", 422),
    ("broken.pdf", b"not a pdf", 422),
    ("broken.docx", zip_that_is_not_word(), 422),   # used to stay open, and so undeletable, on Windows
])
def test_no_temporary_file_is_left(client, temp_folder, monkeypatch, name, body, status):
    seen = []
    original = documents_logic.generate_fingerprint
    monkeypatch.setattr(documents_logic, "generate_fingerprint", lambda path: seen.append(path) or original(path))

    assert upload(client, name, body).status_code == status
    assert [path.parent for path in seen] == [temp_folder]
    assert list(temp_folder.iterdir()) == []


def test_no_temporary_file_is_left_when_copying_fails(client, temp_folder, monkeypatch):
    def disk_full(source, target):
        assert len(list(temp_folder.iterdir())) == 1
        raise OSError("No space left on device")
    monkeypatch.setattr(documents_logic.shutil, "copyfileobj", disk_full)

    assert outcome(upload(client)) == (500, "INTERNAL_ERROR")
    assert list(temp_folder.iterdir()) == []


# ---------- failed indexing ----------

def test_failed_indexing_is_reported_and_a_retry_leaves_one_row(client, db, monkeypatch):
    with monkeypatch.context() as broken:
        fail_embedding(broken)
        for _ in range(2):
            response = upload(client)
            assert outcome(response) == (502, "AI_UNAVAILABLE")
            assert response.json()["detail"] == "The AI service is not answering"
            assert [row["status"] for row in listed(client)] == ["failed"]

    assert upload(client).status_code == 201
    assert [row["status"] for row in listed(client)] == ["ready"]


def test_retry_keeps_other_failed_uploads(client, monkeypatch):
    with monkeypatch.context() as broken:
        fail_embedding(broken)
        upload(client, "other.txt", b"another file")
        sign_in(broken, BOB)
        upload(client)
    upload(client)

    assert [(row["file_name"], row["status"]) for row in listed(client)] == [("notes.txt", "ready"), ("other.txt", "failed")]
    sign_in(monkeypatch, BOB)
    assert [row["status"] for row in listed(client)] == ["failed"]


def test_error_while_marking_failed_does_not_hide_the_first_one(client, db, monkeypatch, caplog):
    fail_embedding(monkeypatch)
    db.broken.add(("documents", "update", "failed"))

    assert outcome(upload(client)) == (502, "AI_UNAVAILABLE")
    assert "as failed" in caplog.text


def test_document_removed_while_indexing_is_not_reported_as_ready(client, db, monkeypatch):
    def remove_then_embed(texts, task="document", title=None):
        db.tables["documents"].clear()
        return [[0.0]] * len(texts)
    monkeypatch.setattr(embeddings_logic, "embed_texts", remove_then_embed)

    assert outcome(upload(client)) == (404, "DOCUMENT_NOT_FOUND")


# ---------- delete ----------

def test_deleted_document_is_gone_with_its_chunks(client, db):
    document_id = upload(client).json()["document"]["id"]
    response = client.delete(f"/api/v1/documents/{document_id}")

    assert (response.status_code, response.content) == (204, b"")
    assert listed(client) == [] and db.tables["chunks"] == []
    assert outcome(client.delete(f"/api/v1/documents/{document_id}")) == (404, "DOCUMENT_NOT_FOUND")


@pytest.mark.parametrize("bad_id", ["*", "123", "0" * 64, str(uuid.uuid4()) + "x"])
def test_malformed_id_is_404_and_never_reaches_the_database(client, db, bad_id):
    assert outcome(client.delete(f"/api/v1/documents/{bad_id}")) == (404, "DOCUMENT_NOT_FOUND")
    assert db.requests == []


# ---------- one user never reaches another ----------

def test_users_only_reach_their_own_documents(client, monkeypatch):
    alices = upload(client).json()["document"]["id"]
    sign_in(monkeypatch, BOB)

    assert listed(client) == []
    assert outcome(client.delete(f"/api/v1/documents/{alices}")) == (404, "DOCUMENT_NOT_FOUND")
    assert upload(client).status_code == 201        # the same file is not a duplicate for someone else

    sign_in(monkeypatch, ALICE)
    assert [row["id"] for row in listed(client)] == [alices]


def test_every_query_names_the_user(client, db):
    document_id = upload(client).json()["document"]["id"]
    listed(client)
    client.delete(f"/api/v1/documents/{document_id}")

    assert {(q.table, q.action) for q in db.requests} == {
        ("documents", "insert"), ("documents", "select"), ("documents", "update"), ("documents", "delete"), ("chunks", "insert")}
    for query in db.requests:
        if query.action == "insert":
            assert all(row["user_id"] == ALICE for row in query.payload)
        else:
            assert ("user_id", ALICE) in query.filters


@pytest.mark.parametrize("method, url", [
    ("GET", "/get_documents"), ("POST", "/ingest_document"), ("DELETE", f"/documents/{uuid.uuid4()}")])
def test_a_session_is_required(client, monkeypatch, method, url):
    monkeypatch.delitem(main.app.dependency_overrides, get_current_user)
    files = {"file": ("notes.txt", b"x")} if method == "POST" else None

    assert outcome(client.request(method, f"/api/v1{url}", files=files)) == (401, "SESSION_EXPIRED")


# ---------- our own infrastructure ----------

@pytest.mark.parametrize("broken", [
    ("documents", "delete"), ("documents", "insert"), ("chunks", "insert"), ("documents", "update", "ready")])
def test_storage_failure_during_upload_is_a_plain_503(client, db, broken):
    db.broken.add(broken)
    response = upload(client)

    assert outcome(response) == (503, "STORAGE_UNAVAILABLE")
    assert response.json()["detail"] == "The document could not be saved right now. Please try again in a moment."


def test_storage_failure_while_listing_and_deleting(client, db):
    document_id = upload(client).json()["document"]["id"]
    db.broken.add(("documents", "delete"))
    removed = client.delete(f"/api/v1/documents/{document_id}")
    db.broken.add(("documents", "select"))
    lists = client.get("/api/v1/get_documents")

    assert outcome(removed) == outcome(lists) == (503, "STORAGE_UNAVAILABLE")
    assert removed.json()["detail"] == "The document could not be removed right now. Please try again in a moment."
    assert lists.json()["detail"] == "Your documents could not be loaded right now. Please try again in a moment."


def missing_settings():
    raise exceptions.ConfigurationError("SUPABASE_URL and SUPABASE_KEY must be set in .env")


def test_missing_supabase_settings_are_not_reported_as_an_outage(client, monkeypatch):
    monkeypatch.setattr("data_access.supabase_db.get_supabase", missing_settings)
    responses = [client.get("/api/v1/get_documents"), upload(client), client.delete(f"/api/v1/documents/{uuid.uuid4()}")]

    assert [outcome(r) for r in responses] == [(500, "SERVER_MISCONFIGURED")] * 3
    assert all("SUPABASE" not in r.text for r in responses)


def test_missing_supabase_settings_while_storing_and_searching_chunks(client, monkeypatch):
    monkeypatch.setattr("data_access.embeddings.get_supabase", missing_settings)

    assert outcome(upload(client)) == (500, "SERVER_MISCONFIGURED")
    with pytest.raises(exceptions.ConfigurationError):
        embeddings.search_embedding([0.0], 8, ALICE, 0.3)


def test_search_is_limited_to_the_user_and_keeps_the_result_shape(monkeypatch):
    calls = []
    found = {"document_id": "d1", "file_name": "cv.pdf", "chunk_index": 2, "content": "React", "distance": 0.1}

    def rpc(name, params):
        calls.append((name, params))
        return SimpleNamespace(execute=lambda: SimpleNamespace(data=[found]))
    monkeypatch.setattr("data_access.embeddings.get_supabase", lambda: SimpleNamespace(rpc=rpc))
    result = embeddings_logic.find_relevant_chunks(ALICE, [0.0], n_results=5, threshold=0.3)

    assert calls == [("match_chunks", {"query_embedding": [0.0], "match_user_id": ALICE, "max_distance": 0.3, "match_count": 5})]
    assert result == [{"distance": 0.1, "document": "React",
                       "metadata": {"source": "cv.pdf", "document_id": "d1", "chunk_index": 2}}]
