from typing import Iterator
from config.prompts import chat_prompt
from clients.embedding_client import get_embeddings
from config.settings import CHAT_THRESHOLD, DEFAULT_N_RESULTS, MAX_HISTORY_TURNS, MAX_TURN_CHARS
from business_logic.embeddings_logic import find_relevant_chunks
from clients.llm import llm_chat, llm_chat_stream


def _build_prompt(message: str) -> dict:
    # find the parts of the user's documents that relate to this message
    embedded_vector = get_embeddings([message])
    chunks = find_relevant_chunks(embedded_vector, DEFAULT_N_RESULTS, CHAT_THRESHOLD)
    return chat_prompt(chunks, message)


def process_chat(message: str) -> dict:
    return {"ai_answer": llm_chat(_build_prompt(message), message)}


def process_chat_stream(message: str, history: list[dict] | None = None) -> Iterator[str]:
    """Not a generator itself: search and opening the stream run now, so their errors
    are raised to the caller. Only reading the text is left for later."""
    recent = [
        {"role": turn["role"], "content": turn["content"][:MAX_TURN_CHARS]}
        for turn in (history or [])[-MAX_HISTORY_TURNS:]
        if turn["content"].strip()
    ]
    return llm_chat_stream(_build_prompt(message), message, recent)
