from config.prompts import chat_prompt
from clients.embedding_client import embed_texts
from config.settings import CHAT_THRESHOLD, DEFAULT_N_RESULTS
from business_logic.embeddings_logic import find_relevant_chunks
from clients.llm import llm_chat_stream

def process_chat_stream(message, user_id):
    embedded_vector = embed_texts([message], "query")[0]
    vector_embedding_result = find_relevant_chunks(user_id, embedded_vector, DEFAULT_N_RESULTS, CHAT_THRESHOLD)

    prompt = chat_prompt(vector_embedding_result, message)
    yield from llm_chat_stream(prompt, message)
    