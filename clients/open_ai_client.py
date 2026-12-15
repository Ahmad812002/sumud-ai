from dotenv import load_dotenv
from openai import OpenAI
import os
from exceptions import ExternalServiceError, ConfigurationError
from functools import lru_cache

@lru_cache(maxsize=1)
def initialize_client():
    load_dotenv()

    gemini_key = os.environ.get("GEMINI_API_KEY")
    if not gemini_key:
        raise ConfigurationError("Missing GEMINI_API_KEY in .env")
    try:
        client = OpenAI(
            api_key=gemini_key,
            base_url = "https://generativelanguage.googleapis.com/v1beta/openai/"
        )
    except Exception as e:
        raise ExternalServiceError("Somthing went wrong! can't connect to open_ai") from e

    return client