import os
from functools import lru_cache
from typing import Literal
from exceptions import ConfigurationError, EmbeddingServiceError, LLMUnavailableError
from google import genai
from google.genai import errors, types
from config.settings import EMBEDDING_MODEL, EMBEDDING_DIMENSIONS, EMBEDDING_BATCH_SIZE

# In milliseconds, unlike the OpenAI SDK. Without it the SDK waits forever.
TIMEOUT_MS = 30_000
FAILED_MESSAGE = "Sumud could not read or search your documents right now. Please try again in a moment."


@lru_cache(maxsize=1)
def get_genai_client():
    # Passed explicitly: on its own the SDK prefers GOOGLE_API_KEY when both are set.
    gemini_key = os.environ.get("GEMINI_API_KEY")
    if not gemini_key:
        raise ConfigurationError("Missing GEMINI_API_KEY in .env")
    return genai.Client(api_key=gemini_key, http_options=types.HttpOptions(timeout=TIMEOUT_MS))


def _details(e: Exception) -> dict:
    return {"feature": "embedding", "reason": f"{type(e).__name__}: {e}"}


def _format(text, task, title):
    """task -> query: for search embeddings | document: for store documents and label them with their titles (file_name)"""
    # Gemini Embedding 2 has no task_type: the task goes in the text itself.
    if task == "query":
        return f"task: search result | query: {text}"
    # title would be the name of the document
    return f"title: {title or 'none'} | text: {text}"

# This function is to get the embedding of a given text, it will return embedded vectors.
def embed_texts(texts: list[str], task: Literal["document", "query"]="document", title: str | None = None) -> list[list[float]]:
    """One vector per text, in the same order. Vectors are already normalized."""

    vectors: list[list[float]] = []
    try:
        for start in range(0, len(texts), EMBEDDING_BATCH_SIZE):
            # batch: splits a long list into pieces of 100.
            batch = texts[start: start + EMBEDDING_BATCH_SIZE]
            
            result = get_genai_client().models.embed_content(
                model=EMBEDDING_MODEL,
                # One Content per text -> Content("...chunk1")  Content("...chunk2")  -> one vector per text
                contents=[types.Content(parts=[types.Part(text=_format(t, task, title))]) for t in batch],
                        # asks for 1536 numbers instead of the default 3072.
                config=types.EmbedContentConfig(output_dimensionality=EMBEDDING_DIMENSIONS)
            )
            #result.embeddings holds one object per text, and .values is its list of floats. extend adds this batch's vectors to the full list.
            # Why extend and not append: with batches [v1, v2] and [v3]:
            # - append → [[v1, v2], [v3]], a list of batches ❌
            # - extend → [v1, v2, v3], a flat list in input order ✅
            vectors.extend(embedding.values for embedding in result.embeddings)

    except ConfigurationError:
        raise       # our setup is wrong, not Google's service
    except Exception as e:
        if isinstance(e, errors.APIError) and e.code == 429:
            raise LLMUnavailableError("The AI service is busy, please try again shortly", details=_details(e)) from e
        raise EmbeddingServiceError(FAILED_MESSAGE, details=_details(e)) from e

    if len(vectors) != len(texts):
        raise EmbeddingServiceError(FAILED_MESSAGE, details={"expected": len(texts), "got": len(vectors)})

    # list of embedded vectors
    return vectors
