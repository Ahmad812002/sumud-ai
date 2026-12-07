from enum import StrEnum


THRESHOLD = 0.65
DEFAULT_N_RESULTS = 8
CHUNK_SIZE = 500
OVERLAP_SIZE = 50
ALLOWED_EXTENSIONS = {".pdf", ".txt", ".docx", ".md"}
CHAT_THRESHOLD = 0.85

class DocumentStatus(StrEnum):
    PROCESSING = "processing"
    READY = "ready"