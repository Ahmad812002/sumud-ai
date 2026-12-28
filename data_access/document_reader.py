import codecs
import docx
from pypdf import PdfReader
import exceptions
from pathlib import Path

def _read_text_file(path: Path) -> str:
    data = path.read_bytes()
    if data.startswith((codecs.BOM_UTF16_LE, codecs.BOM_UTF16_BE)):
        return data.decode("utf-16")
    try:
        return data.decode("utf-8-sig")
    except UnicodeDecodeError:
        return data.decode("cp1252")           # what older Windows editors save, e.g. for German text

def _read_pdf(path: Path) -> str:
    reader = PdfReader(str(path))
    if reader.is_encrypted:
        raise exceptions.DocumentReadError("The PDF is password-protected")
    return "\n".join((page.extract_text() or "") for page in reader.pages)

def _read_docx(path: Path) -> str:
    with path.open("rb") as file:              # python-docx leaves a damaged file open, and Windows can't delete an open file
        doc = docx.Document(file)
    return "\n".join(p.text for p in doc.paragraphs)

READERS = {
    ".txt": _read_text_file,
    ".md": _read_text_file,
    ".pdf": _read_pdf,
    ".docx": _read_docx,
}

def read_document(document) -> str:
    path = Path(document)                      # accepts str or Path
    reader = READERS.get(path.suffix.lower())
    if reader is None:
        raise exceptions.UnsupportedFileTypeError(
            f"Unsupported file type: {path.suffix or 'none'}"
        )
    try:
        return reader(path).replace("\x00", "").strip()     # some PDFs contain NUL, which Postgres can't store
    except exceptions.SumudError:
        raise                                   # keep our own messages (e.g. password-protected)
    except Exception as e:
        raise exceptions.DocumentReadError(f"Could not read the {path.suffix} document") from e
