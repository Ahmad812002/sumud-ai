import os
from functools import lru_cache
from dotenv import load_dotenv
import nomic
from nomic import embed
import numpy as np
from exceptions import ConfigurationError, EmbeddingServiceError


@lru_cache(maxsize=1)
def _login():
    """Log in to Nomic once, the first time an embedding is needed."""
    load_dotenv()
    nomic_key = os.environ.get("NOMIC_API_KEY")
    if not nomic_key:
        raise ConfigurationError("Missing NOMIC_API_KEY in .env")
    nomic.login(token=nomic_key)


# This function is to get the embedding of a given text, it will return the embedding vector.
def get_embeddings(chunks, task_type="search_document"):
    try:
        _login()
        # i think we need to use another version or model
        response = embed.text(
            texts=chunks,
            model="nomic-embed-text-v1.5",
            task_type=task_type,
        )
        return np.array(response['embeddings']).tolist()
    except ConfigurationError:
        raise
    except Exception as e:
        raise EmbeddingServiceError("Sumud could not search your documents right now. Please try again in a moment.") from e
