"""Upload, replace, list and delete, through the real routes, with a fake document store."""
import pytest
from fastapi.testclient import TestClient
import main
from business_logic import documents_logic, embeddings_logic
from config import settings
from routers.dependencies import get_current_user

PDF = "application/pdf"


class FakeStore:
    """Just enough of a Chroma collection for these tests."""
    def __init__(self):
        self.rows = {}

    def add(self, ids, documents, embeddings, metadatas):
        self.rows.update(zip(ids, metadatas))

    def get(self, where=None, limit=None, offset=0, include=None):
        rows = {i: m for i, m in self.rows.items() if not where or m["fingerprint"] == where["fingerprint"]}
        items = list(rows.items())[offset:][:limit]
        return {"ids": [i for i, _ in items], "metadatas": [m for _, m in items]}

    def delete(self, where):
        if "$and" in where:
            keep = where["$and"][1]["fingerprint"]["$ne"]
            self.rows = {i: m for i, m in self.rows.items() if m["type"] != "cv" or m["fingerprint"] == keep}
        else:
            self.rows = {i: m for i, m in self.rows.items() if m["fingerprint"] != where["fingerprint"]}

    def count(self):
        return len(self.rows)


@pytest.fixture
def client(monkeypatch, tmp_path):
    store = FakeStore()
    monkeypatch.chdir(tmp_path)         # uploads land in a throwaway folder
    for module in ("data_access.db", "data_access.embeddings", "routers.documents"):
        monkeypatch.setattr(f"{module}.get_embeddings_collection", lambda: store)
    monkeypatch.setattr(embeddings_logic, "get_embeddings", lambda chunks: [[0.0]] * len(chunks))
    monkeypatch.setattr(embeddings_logic.document_reader, "read_document", lambda path: path.read_text())
    monkeypatch.setitem(main.app.dependency_overrides, get_current_user, lambda: "user-1")
    return TestClient(main.app)


def upload(client, url, name, body, kind="text/plain"):
    return client.post(f"/api/v1/{url}", files={"file": (name, body, kind)})


def test_cv_upload_is_stored_and_can_be_read_back(client):
    response = upload(client, "upload_cv", "cv.pdf", b"my career", PDF)

    assert response.status_code == 201
    assert response.json() == {"file_name": "cv.pdf", "chunks_stored": 1}
    assert client.get("/api/v1/get_cv").json()["file_name"] == "cv.pdf"
    assert client.get("/api/v1/cv_file").content == b"my career"


def test_new_cv_replaces_the_old_one_everywhere(client):
    upload(client, "upload_cv", "old.pdf", b"old career", PDF)
    upload(client, "upload_cv", "new.pdf", b"new career", PDF)

    assert [p.name for p in documents_logic.CV_FOLDER.iterdir()] == ["new.pdf"]
    assert [d["name"] for d in client.get("/api/v1/documents").json()] == ["new.pdf"]


def test_same_cv_twice_is_a_duplicate_and_keeps_the_file(client):
    upload(client, "upload_cv", "cv.pdf", b"my career", PDF)
    response = upload(client, "upload_cv", "cv.pdf", b"my career", PDF)

    assert (response.status_code, response.json()["code"]) == (409, "DUPLICATE_DOCUMENT")
    assert client.get("/api/v1/cv_file").content == b"my career"


def test_cv_must_be_a_pdf(client):
    response = upload(client, "upload_cv", "cv.docx", b"x")

    assert (response.status_code, response.json()["code"]) == (415, "UNSUPPORTED_FILE_TYPE")


def test_path_in_a_file_name_is_dropped(client):
    upload(client, "upload_cv", "..\\..\\evil.pdf", b"x y z", PDF)

    assert client.get("/api/v1/get_cv").json()["file_name"] == "evil.pdf"


def test_document_is_listed_and_deleted(client):
    document_id = upload(client, "ingest_document", "notes.txt", b"word " * 300).json()["id"]
    listed = client.get("/api/v1/documents").json()

    assert listed == [{"id": document_id, "name": "notes.txt", "type": "document", "pieces": 4}]
    assert client.delete(f"/api/v1/documents/{document_id}").status_code == 204
    assert client.get("/api/v1/documents").json() == []
    assert list(documents_logic.KNOWLEDGE_BASE.glob(f"{document_id}*")) == []


@pytest.mark.parametrize("bad_id", ["*", "0" * 64, "..%2Fcv"])
def test_unknown_document_id_is_404(client, bad_id):
    assert client.delete(f"/api/v1/documents/{bad_id}").status_code == 404


def test_failed_upload_leaves_no_temporary_file(client, tmp_path):
    response = upload(client, "ingest_document", "empty.txt", b"   ")

    assert (response.status_code, response.json()["code"]) == (422, "EMPTY_FILE")
    assert list((tmp_path / "temporary").iterdir()) == []


def test_large_file_is_refused(client, monkeypatch):
    monkeypatch.setattr("routers.documents.MAX_UPLOAD_MB", 0)
    response = upload(client, "ingest_document", "big.txt", b"x")

    assert (response.status_code, response.json()["code"]) == (413, "FILE_TOO_LARGE")


def test_uploaded_files_are_private(client, monkeypatch):
    upload(client, "upload_cv", "cv.pdf", b"my career", PDF)
    monkeypatch.delitem(main.app.dependency_overrides, get_current_user)

    assert client.get("/api/v1/cv_file").status_code == 401
    assert client.get("/cv/cv.pdf").status_code == 404
    assert client.get("/knowledge_base/cv/cv.pdf").status_code == 404
