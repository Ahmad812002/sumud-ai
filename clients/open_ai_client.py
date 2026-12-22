from openai import OpenAI
import os
from exceptions import ExternalServiceError, ConfigurationError
from functools import lru_cache

@lru_cache(maxsize=1)
def initialize_client():
    gemini_key = os.environ.get("GEMINI_API_KEY")
    if not gemini_key:
        raise ConfigurationError("Missing GEMINI_API_KEY in .env")
    try:
        return OpenAI(
            api_key=gemini_key,
            # The SDK would quietly try three times. With a 60 s timeout that is longer than the
            # browser waits, so the user would never see our own message and its "Try again".
            max_retries=0,
            base_url = "https://generativelanguage.googleapis.com/v1beta/openai/"
        )
    except Exception as e:
        raise ExternalServiceError("The AI service could not be reached") from e
